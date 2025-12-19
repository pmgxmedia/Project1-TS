import { useState, useEffect, useCallback } from 'react'
import './DeliveryHub.css'
import deliveryService from '../services/deliveryServiceSimple'

const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;

export default function DeliveryHub({ store, orders = [] }) {
  const [activeTab, setActiveTab] = useState('active-jobs')
  const [jobs, setJobs] = useState([])
  const [contractors, setContractors] = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [showCreateJob, setShowCreateJob] = useState(false)
  const [selectedPricing, setSelectedPricing] = useState('platform')
  const [selectedJob, setSelectedJob] = useState(null)
  const [selectedContractor, setSelectedContractor] = useState(null)
  const [showJobDetails, setShowJobDetails] = useState(false)
  const [showContractorProfile, setShowContractorProfile] = useState(false)
  const [showAssignContractor, setShowAssignContractor] = useState(false)
  const [showLiveTracking, setShowLiveTracking] = useState(false)
  const [editingJob, setEditingJob] = useState(null)
  const [showOrderSelection, setShowOrderSelection] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [trackingHistory, setTrackingHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [notification, setNotification] = useState(null) // { type: 'error'|'success', title: '', message: '' }
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false)
  const [selectedContractorForJob, setSelectedContractorForJob] = useState(null)
  const [lastContractorUpdate, setLastContractorUpdate] = useState(new Date())
  const [newJob, setNewJob] = useState({
    customerName: '',
    customerPhone: '',
    pickupAddress: '',
    deliveryAddress: '',
    packageDescription: '',
    packageWeight: '',
    deliveryInstructions: '',
    customPrice: ''
  })

  // My Requests state
  const [requests, setRequests] = useState([])
  const [providers, setProviders] = useState([])
  const [showCreateRequestForm, setShowCreateRequestForm] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [lastProviderUpdate, setLastProviderUpdate] = useState(new Date())
  const [requestFormData, setRequestFormData] = useState({
    provider_id: '',
    customer_name: '',
    customer_phone: '',
    pickup_address: '',
    delivery_address: '',
    delivery_notes: '',
    package_description: '',
    package_weight: '',
    package_value: '',
    estimated_cost: '',
    priority: 'normal'
  })

  // Customer History state
  const [customerHistory, setCustomerHistory] = useState([])
  const [showCustomerHistory, setShowCustomerHistory] = useState(false)

  // Load data from backend
  useEffect(() => {
    const storeIdentifier = store?.id || store?.publicId || store?.slug
    if (!storeIdentifier) return

    loadJobs()
    loadContractors()
    loadAnalytics()
    loadRequests()
    loadProviders()
    loadCustomerHistory()

    // Connect to real-time updates
    deliveryService.connectToUpdates(storeIdentifier, handleRealtimeUpdate)

    // Set up polling as fallback (every 30 seconds)
    const pollingInterval = setInterval(() => {
      console.log('🔄 Polling for updates...')
      loadJobs()
      loadAnalytics()
      loadContractors() // Also refresh contractors
      loadRequests()
      loadCustomerHistory()
    }, 30000)

    // Set up more frequent contractor polling (every 15 seconds for live count)
    const contractorPollingInterval = setInterval(() => {
      console.log('👥 Refreshing contractor availability...')
      loadContractors()
      loadProviders()
    }, 15000)

    // Cleanup on unmount
    return () => {
      deliveryService.disconnectFromUpdates(storeIdentifier)
      clearInterval(pollingInterval)
      clearInterval(contractorPollingInterval)
    }
  }, [store?.id, store?.publicId, store?.slug])

  // Real-time update handler
  const handleRealtimeUpdate = useCallback((eventType, data) => {
    console.log('📡 Real-time update:', eventType, data)

    switch (eventType) {
      case 'connection_status':
        setIsRealtimeConnected(data.connected)
        if (data.connected) {
          console.log('✅ Realtime connection established')
        } else {
          console.warn('⚠️ Realtime connection failed, using polling fallback')
        }
        break
      case 'job_created':
      case 'job_updated':
      case 'job_assigned':
        loadJobs()
        loadAnalytics()
        break
      case 'job_deleted':
        setJobs(prev => prev.filter(j => j.id !== data.jobId))
        loadAnalytics()
        break
      case 'contractor_created':
      case 'contractor_updated':
        console.log('🔄 Contractor updated, reloading list...')
        loadContractors()
        loadAnalytics() // Update available contractors count
        break
      case 'contractor_deleted':
        setContractors(prev => prev.filter(c => c.id !== data.contractorId))
        loadAnalytics() // Update available contractors count
        break
      case 'job_location_update':
        // Update live tracking if modal is open
        if (showLiveTracking && selectedJob?.id === data.jobId) {
          loadTrackingHistory(data.jobId)
        }
        break
    }
  }, [showLiveTracking, selectedJob])

  // API Loaders
  const loadJobs = async () => {
    try {
      setLoading(true)
      const storeIdentifier = store?.id || store?.publicId || store?.slug
      if (!storeIdentifier) {
        console.warn('No store identifier available')
        return
      }
      const { jobs: jobsData } = await deliveryService.getJobs(storeIdentifier)
      setJobs(jobsData || [])
    } catch (err) {
      console.error('Error loading jobs:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadContractors = async () => {
    try {
      // Load all contractors to show their approval status
      const contractorsData = await deliveryService.getContractors()
      
      // Load all delivery providers
      const providersData = await deliveryService.getDeliveryProviders()
      
      // Transform contractors
      const transformedContractors = contractorsData.map(c => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        type: c.vehicle_type || 'contractor',
        contractorType: 'individual', // Mark as individual contractor
        rating: parseFloat(c.rating) || 0,
        completedJobs: c.completed_jobs || 0,
        activeJobs: c.active_jobs || 0,
        approvalStatus: c.status, // approved, pending, rejected, suspended
        onlineStatus: c.online_status || 'offline', // online, offline, busy
        status: c.status === 'approved' && (c.online_status === 'online' || c.online_status === 'available') ? 'available' : c.status === 'approved' && c.online_status === 'busy' ? 'busy' : 'offline',
        avatar: c.name.split(' ').map(n => n[0]).join('').toUpperCase(),
        createdAt: c.created_at
      }))
      
      // Transform delivery providers
      const transformedProviders = providersData.map(p => ({
        id: p.id,
        name: p.business_name || p.name,
        email: p.email,
        phone: p.phone,
        type: 'service_provider', // Mark as service provider
        contractorType: 'provider', // Mark as provider
        businessName: p.business_name,
        businessAddress: p.business_address,
        serviceArea: p.service_area,
        baseFee: parseFloat(p.base_fee) || 0,
        perKmRate: parseFloat(p.per_km_rate) || 0,
        rating: parseFloat(p.rating) || 0,
        completedJobs: p.total_deliveries || 0,
        activeJobs: 0, // Providers don't track active jobs the same way
        approvalStatus: p.status === 'active' ? 'approved' : p.status, // active, inactive, suspended
        onlineStatus: p.status === 'active' ? 'online' : 'offline',
        status: p.status === 'active' ? 'available' : 'offline',
        avatar: (p.business_name || p.name).split(' ').map(n => n[0]).join('').toUpperCase(),
        createdAt: p.created_at
      }))
      
      // Merge both lists
      setContractors([...transformedContractors, ...transformedProviders])
      setLastContractorUpdate(new Date())
    } catch (err) {
      console.error('Error loading contractors:', err)
    }
  }

  const loadAnalytics = async () => {
    try {
      const storeIdentifier = store?.id || store?.publicId || store?.slug
      if (!storeIdentifier) return
      const { analytics: analyticsData } = await deliveryService.getRealtimeAnalytics(storeIdentifier)
      setAnalytics(analyticsData)
    } catch (err) {
      console.error('Error loading analytics:', err)
    }
  }

  const loadTrackingHistory = async (jobId) => {
    try {
      const storeIdentifier = store?.id || store?.publicId || store?.slug
      if (!storeIdentifier) return
      const { events } = await deliveryService.getTrackingHistory(storeIdentifier, jobId)
      setTrackingHistory(events || [])
    } catch (err) {
      console.error('Error loading tracking history:', err)
    }
  };

  // My Requests Loaders
  const loadRequests = async () => {
    if (!store?.id) return
    try {
      const res = await fetch(`${API_BASE}/service-delivery/requests/store/${store.id}`)
      const data = await res.json()
      setRequests(data.requests || [])
    } catch (err) {
      console.error('Error loading requests:', err)
    }
  }

  const loadProviders = async () => {
    try {
      const providersData = await deliveryService.getDeliveryProviders()
      const transformedProviders = providersData.map(p => ({
        ...p,
        company_name: p.business_name || p.name,
        vehicle_type: p.vehicle_type || 'Standard',
        service_area: p.service_area ? (Array.isArray(p.service_area) ? p.service_area : [p.service_area]) : [],
        total_deliveries: p.total_deliveries || 0,
        rating: parseFloat(p.rating) || 0,
        status: p.status === 'active' ? 'available' : p.status
      }))
      setProviders(transformedProviders)
      setLastProviderUpdate(new Date())
    } catch (err) {
      console.error('Error loading providers:', err)
    }
  }

  // Customer History Loader - tracks all unique customers from jobs
  const loadCustomerHistory = async () => {
    try {
      // Extract unique customers from all jobs
      const uniqueCustomers = {}
      jobs.forEach(job => {
        const key = job.customer_phone || job.customerPhone
        if (key && !uniqueCustomers[key]) {
          uniqueCustomers[key] = {
            name: job.customer_name || job.customerName,
            phone: key,
            email: job.customer_email || job.customerEmail || '',
            firstOrderDate: job.created_at || job.createdAt,
            lastOrderDate: job.created_at || job.createdAt,
            totalOrders: 1,
            totalSpent: job.delivery_fee || job.price || 0,
            addresses: [job.delivery_address || job.deliveryAddress]
          }
        } else if (key) {
          uniqueCustomers[key].totalOrders++
          uniqueCustomers[key].totalSpent += (job.delivery_fee || job.price || 0)
          uniqueCustomers[key].lastOrderDate = job.created_at || job.createdAt
          const addr = job.delivery_address || job.deliveryAddress
          if (addr && !uniqueCustomers[key].addresses.includes(addr)) {
            uniqueCustomers[key].addresses.push(addr)
          }
        }
      })
      
      setCustomerHistory(Object.values(uniqueCustomers))
    } catch (err) {
      console.error('Error loading customer history:', err)
    }
  }

  const handleSelectOrder = (order) => {
    // Auto-fill the form with order data from checkout
    setNewJob({
      customerName: order.customer,
      customerPhone: order.phone || '+27 00 000 0000',
      pickupAddress: store?.address || '123 Store Address, City',
      deliveryAddress: order.address || '',
      packageDescription: `Order ${order.id}`,
      packageWeight: '',
      deliveryInstructions: order.deliveryInstructions || '',
      customPrice: ''
    })
    setSelectedOrder(order)
    setShowOrderSelection(false)
    setShowCreateJob(true)
  }

  const handleCreateJobClick = () => {
    // Show order selection modal if there are delivery orders available
    const deliveryOrders = orders.filter(o => o.deliveryMethod === 'Delivery')
    if (deliveryOrders.length > 0) {
      setShowOrderSelection(true)
    } else {
      setShowCreateJob(true)
    }
  }

  const handleCreateJob = async (e) => {
    e.preventDefault()
    
    if (editingJob) {
      handleUpdateJob(e)
      return
    }

    try {
      // Validate store information
      const storeIdentifier = store?.id || store?.publicId || store?.slug
      
      if (!storeIdentifier) {
        throw new Error('Store information is missing. Please ensure you are properly logged in.')
      }
      
      console.log('🏪 Creating job for store:', storeIdentifier, 'Store object:', store)
      
      const jobData = {
        order_id: selectedOrder?.id || null,
        customer_name: newJob.customerName,
        customer_phone: newJob.customerPhone,
        customer_email: selectedOrder?.email || '',
        pickup_address: newJob.pickupAddress,
        delivery_address: newJob.deliveryAddress,
        distance_km: 5, // You can calculate this later
        estimated_time: 30,
        status: selectedContractorForJob ? 'assigned' : 'pending',
        priority: 'normal',
        notes: newJob.deliveryInstructions || '',
        items: selectedOrder ? [{ description: newJob.packageDescription }] : [],
        delivery_fee: selectedPricing === 'custom' ? parseFloat(newJob.customPrice) : calculatePlatformPrice(),
        payment_status: 'pending',
        // Pass owner_id if available from store object
        _store_owner_id: store?.owner_id,
        // Pass contractor if selected
        contractor_id: selectedContractorForJob?.id || null,
        delivery_contractor_name: selectedContractorForJob?.name || null,
        delivery_contractor_phone: selectedContractorForJob?.phone || null,
        delivery_contractor_type: selectedContractorForJob?.contractorType || null
      }

      const result = await deliveryService.createJob(storeIdentifier, jobData)
      
      console.log('Job created successfully:', result)
      
      // Show success notification
      setNotification({
        type: 'success',
        title: 'Delivery Job Created!',
        message: `Job has been created successfully. Job ID: ${result.jobNumber || result.id}`
      })

      // Reset form
      setSelectedOrder(null)
      setSelectedContractorForJob(null)
      setNewJob({
        customerName: '',
        customerPhone: '',
        pickupAddress: '',
        deliveryAddress: '',
        packageDescription: '',
        packageWeight: '',
        deliveryInstructions: '',
        customPrice: ''
      })
      setShowCreateJob(false)
      setActiveTab('active-jobs')
      
      // Reload jobs to show the new one
      loadJobs()
      
      // Jobs will auto-refresh via real-time update
    } catch (err) {
      console.error('Error creating job:', err)
      console.error('Error details:', {
        message: err.message,
        code: err.code,
        details: err.details,
        hint: err.hint
      })
      setNotification({
        type: 'error',
        title: 'Failed to Create Job',
        message: err.message || 'An error occurred while creating the delivery job.'
      })
    }
  }

  const calculatePlatformPrice = () => {
    // Mock calculation based on distance
    return 45.00
  }

  const handleFindContractor = (job) => {
    setSelectedJob(job)
    setShowAssignContractor(true)
  }

  const handleAssignContractor = async (contractor, job = selectedJob) => {
    if (!job) return
    
    try {
      await deliveryService.assignJob(store.id, job.id, contractor.id)
      setShowAssignContractor(false)
      setSelectedJob(null)
      // Jobs will auto-refresh via real-time update
    } catch (err) {
      console.error('Error assigning job:', err)
      setNotification({
        type: 'error',
        title: 'Failed to Assign Job',
        message: err.message || 'Could not assign contractor to this delivery.'
      })
    }
  }

  const handleEditJob = (job) => {
    setEditingJob(job)
    setNewJob({
      customerName: job.customer_name,
      customerPhone: job.customer_phone,
      pickupAddress: job.pickup_address,
      deliveryAddress: job.delivery_address,
      packageDescription: job.items?.[0]?.description || '',
      packageWeight: '',
      deliveryInstructions: job.notes || '',
      customPrice: job.delivery_fee?.toString() || ''
    })
    setSelectedPricing('custom')
    setShowCreateJob(true)
  }

  const handleUpdateJob = async (e) => {
    e.preventDefault()
    
    try {
      const updates = {
        customer_name: newJob.customerName,
        customer_phone: newJob.customerPhone,
        pickup_address: newJob.pickupAddress,
        delivery_address: newJob.deliveryAddress,
        notes: newJob.deliveryInstructions,
        items: [{ description: newJob.packageDescription }],
        delivery_fee: selectedPricing === 'custom' ? parseFloat(newJob.customPrice) : calculatePlatformPrice()
      }

      await deliveryService.updateJob(store.id, editingJob.id, updates)

      setEditingJob(null)
      setNewJob({
        customerName: '',
        customerPhone: '',
        pickupAddress: '',
        deliveryAddress: '',
        packageDescription: '',
        packageWeight: '',
        deliveryInstructions: '',
        customPrice: ''
      })
      setShowCreateJob(false)
      // Jobs will auto-refresh via real-time update
    } catch (err) {
      console.error('Error updating job:', err)
      setNotification({
        type: 'error',
        title: 'Failed to Update Job',
        message: err.message || 'An error occurred while updating the delivery job.'
      })
    }
  }

  const handleCancelJob = async (job) => {
    if (confirm(`Are you sure you want to cancel job ${job.job_number || job.id}?`)) {
      try {
        await deliveryService.cancelJob(store.id, job.id, 'Cancelled by administrator')
        // Jobs will auto-refresh via real-time update
      } catch (err) {
        console.error('Error cancelling job:', err)
        setNotification({
          type: 'error',
          title: 'Failed to Cancel Job',
          message: err.message || 'Could not cancel the delivery job.'
        })
      }
    }
  }

  const handleViewJobDetails = async (job) => {
    setSelectedJob(job)
    setShowJobDetails(true)
    await loadTrackingHistory(job.id)
  }

  const handleTrackLive = async (job) => {
    setSelectedJob(job)
    setShowLiveTracking(true)
    await loadTrackingHistory(job.id)
  }

  const handleViewContractorProfile = (contractor) => {
    setSelectedContractor(contractor)
    setShowContractorProfile(true)
  }

  const handleMarkDelivered = async (job) => {
    if (confirm(`Mark job ${job.job_number || job.id} as delivered?`)) {
      try {
        await deliveryService.updateJob(store.id, job.id, { status: 'delivered' })
        // Jobs will auto-refresh via real-time update
        // Update customer history after delivery
        loadCustomerHistory()
      } catch (err) {
        console.error('Error marking job as delivered:', err)
        setNotification({
          type: 'error',
          title: 'Failed to Mark as Delivered',
          message: err.message || 'Could not update delivery status.'
        })
      }
    }
  }

  // My Requests Handlers
  const handleCreateRequest = async (e) => {
    e.preventDefault()
    
    try {
      const res = await fetch(`${API_BASE}/service-delivery/requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...requestFormData,
          store_id: store.id,
          package_weight: requestFormData.package_weight ? parseFloat(requestFormData.package_weight) : null,
          package_value: requestFormData.package_value ? parseFloat(requestFormData.package_value) : null,
          estimated_cost: requestFormData.estimated_cost ? parseFloat(requestFormData.estimated_cost) : null
        })
      })
      
      const data = await res.json()
      
      if (res.ok && data.success) {
        showNotification('success', 'Delivery request created successfully!')
        setShowCreateRequestForm(false)
        resetRequestForm()
        loadRequests()
      } else {
        throw new Error(data.error || 'Failed to create request')
      }
    } catch (err) {
      console.error('Error creating request:', err)
      showNotification('error', err.message)
    }
  }

  const handleCancelRequest = async (requestId) => {
    if (!confirm('Are you sure you want to cancel this delivery request?')) return
    
    try {
      const res = await fetch(`${API_BASE}/service-delivery/requests/${requestId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      
      const data = await res.json()
      
      if (res.ok && data.success) {
        showNotification('success', 'Request cancelled')
        loadRequests()
      } else {
        throw new Error(data.error || 'Failed to cancel request')
      }
    } catch (err) {
      console.error('Error cancelling request:', err)
      showNotification('error', err.message)
    }
  }

  const showNotification = (type, message) => {
    setNotification({ type, message, title: type === 'error' ? 'Error' : 'Success' })
    setTimeout(() => setNotification(null), 4000)
  }

  const resetRequestForm = () => {
    setRequestFormData({
      provider_id: '',
      customer_name: '',
      customer_phone: '',
      pickup_address: '',
      delivery_address: '',
      delivery_notes: '',
      package_description: '',
      package_weight: '',
      package_value: '',
      estimated_cost: '',
      priority: 'normal'
    })
  }

  const getStatusBadge = (status) => {
    const badges = {
      pending: { label: 'Pending', color: '#f59e0b' },
      accepted: { label: 'Accepted', color: '#10b981' },
      rejected: { label: 'Rejected', color: '#ef4444' },
      in_transit: { label: 'In Transit', color: '#3b82f6' },
      delivered: { label: 'Delivered', color: '#059669' },
      cancelled: { label: 'Cancelled', color: '#6b7280' },
      failed: { label: 'Failed', color: '#dc2626' }
    }
    
    const badge = badges[status] || badges.pending
    
    return (
      <span style={{
        padding: '0.25rem 0.75rem',
        borderRadius: '9999px',
        fontSize: '0.75rem',
        fontWeight: '600',
        background: badge.color + '20',
        color: badge.color
      }}>
        {badge.label}
      </span>
    )
  }

  const getStatusIcon = (status) => {
    const icons = {
      'pending': '⏳',
      'assigned': '👤',
      'accepted': '✋',
      'pickup_started': '🏃',
      'picked_up': '📦',
      'in_transit': '🚗',
      'in-transit': '🚗',
      'arrived': '📍',
      'delivered': '✅',
      'failed': '⚠️',
      'cancelled': '❌'
    }
    return icons[status] || '📦'
  }

  const activeJobs = jobs.filter(j => ['pending', 'assigned', 'accepted', 'pickup_started', 'picked_up', 'in_transit', 'in-transit', 'arrived'].includes(j.status))
  const completedJobs = jobs.filter(j => j.status === 'delivered')
  const onlineContractors = contractors.filter(c => c.approvalStatus === 'approved' && (c.status === 'available' || c.status === 'online' || c.status === 'busy'))

  const renderStats = () => {
    if (loading && !analytics) {
      return (
        <div className="delivery-stats">
          <div className="stat-card">Loading...</div>
        </div>
      )
    }

    return (
      <div className="delivery-stats">
        <div className="stat-card">
          <div className="stat-label">Active Jobs</div>
          <div className="stat-value">
            <span className="stat-icon">📦</span>
            {analytics?.active_jobs || activeJobs.length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Today</div>
          <div className="stat-value">
            <span className="stat-icon">✅</span>
            {analytics?.completed_today || completedJobs.length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Available Contractors</div>
          <div className="stat-value">
            <span className="stat-icon">👥</span>
            {contractors.filter(c => c.approvalStatus === 'approved' && c.status === 'available').length}
          </div>
          <div className="stat-sublabel" style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: '#6b7280' }}>
            {contractors.filter(c => c.approvalStatus === 'approved' && c.status === 'busy').length} busy
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value">
            <span className="stat-icon">💰</span>
            R{(analytics?.revenue_today || jobs.reduce((sum, j) => sum + (j.delivery_fee || j.price || 0), 0)).toFixed(2)}
          </div>
        </div>
      </div>
    )
  }

  const renderJobCard = (job) => (
    <div key={job.id} className="delivery-job-card-wide">
      <div className="job-main-info">
        <div className="job-header-inline">
          <div className="job-id-badge">{job.job_number || job.id}</div>
          <div className={`job-status-badge ${job.status}`}>
            {getStatusIcon(job.status)} {job.status.replace(/-|_/g, ' ').toUpperCase()}
          </div>
        </div>
        <div className="job-customer-name">{job.customer_name || job.customerName}</div>
        <div className="job-route">
          📍 {job.pickup_address || job.pickupAddress} → 🎯 {job.delivery_address || job.deliveryAddress}
        </div>
      </div>

      <div className="job-meta-info">
        <div className="job-meta-item">
          <span className="job-meta-icon">📞</span>
          <span className="job-meta-value">{job.customer_phone || job.customerPhone}</span>
        </div>
        <div className="job-meta-item">
          <span className="job-meta-icon">💵</span>
          <span className="job-meta-value">R{(job.delivery_fee || job.price || 0).toFixed(2)}</span>
        </div>
        {job.distance_km && (
          <div className="job-meta-item">
            <span className="job-meta-icon">📏</span>
            <span className="job-meta-value">{job.distance_km} km</span>
          </div>
        )}
        {job.contractor_id && (
          <div className="job-meta-item">
            <span className="job-meta-icon">🚴</span>
            <span className="job-meta-value">{job.contractor?.name || 'Assigned'}</span>
          </div>
        )}
      </div>

      <div className="job-actions-inline">
        {job.status === 'pending' && (
          <>
            <button 
              className="btn btn-small btn-primary"
              onClick={() => handleFindContractor(job)}
            >
              🔍 Find Contractor
            </button>
            <button 
              className="btn btn-small btn-outline"
              onClick={() => handleEditJob(job)}
            >
              ✏️ Edit
            </button>
            <button 
              className="btn btn-small btn-danger"
              onClick={() => handleCancelJob(job)}
            >
              ❌ Cancel
            </button>
          </>
        )}
        {(job.status === 'assigned' || job.status === 'accepted') && (
          <>
            <button className="btn btn-small btn-success" disabled>
              ✅ Assigned
            </button>
            <button 
              className="btn btn-small btn-outline"
              onClick={() => handleViewJobDetails(job)}
            >
              👁️ Details
            </button>
          </>
        )}
        {(job.status === 'in_transit' || job.status === 'in-transit' || job.status === 'picked_up' || job.status === 'arrived') && (
          <>
            <button 
              className="btn btn-small btn-primary"
              onClick={() => handleTrackLive(job)}
            >
              📍 Track Live
            </button>
            <button 
              className="btn btn-small btn-success"
              onClick={() => handleMarkDelivered(job)}
            >
              ✅ Mark Delivered
            </button>
          </>
        )}
        {job.status === 'delivered' && (
          <button 
            className="btn btn-small btn-outline"
            onClick={() => handleViewJobDetails(job)}
          >
            👁️ View Details
          </button>
        )}
        {job.status === 'cancelled' && (
          <button 
            className="btn btn-small btn-outline"
            onClick={() => handleViewJobDetails(job)}
          >
            👁️ View Details
          </button>
        )}
      </div>
    </div>
  )

  const renderContractorCard = (contractor) => {
    const isApproved = contractor.approvalStatus === 'approved' || contractor.approvalStatus === 'active'
    const isOnline = contractor.status === 'available' || contractor.status === 'busy'
    const canAssignJobs = isApproved && isOnline
    const isProvider = contractor.contractorType === 'provider'
    
    return (
      <div key={contractor.id} className={`contractor-card-wide ${isProvider ? 'contractor-provider' : ''}`}>
        <div className="contractor-left">
          <div className="contractor-avatar">
            {contractor.avatar || contractor.name?.substring(0, 2).toUpperCase()}
            {isProvider && <span style={{ position: 'absolute', bottom: '-2px', right: '-2px', background: '#3b82f6', borderRadius: '50%', fontSize: '0.65rem', padding: '2px' }}>🏢</span>}
          </div>
          <div className="contractor-info">
            <div className="contractor-name">
              {contractor.name}
              {isProvider && <span style={{ marginLeft: '0.5rem', fontSize: '0.7rem', padding: '0.15rem 0.4rem', background: '#3b82f6', color: 'white', borderRadius: '0.25rem', fontWeight: '600' }}>PROVIDER</span>}
              {!isApproved && (
                <span className={`approval-badge ${contractor.approvalStatus}`}>
                  {contractor.approvalStatus === 'pending' ? '⏳ Pending' : 
                   contractor.approvalStatus === 'rejected' ? '❌ Rejected' : 
                   contractor.approvalStatus === 'suspended' ? '⚠️ Suspended' : 
                   contractor.approvalStatus === 'inactive' ? '⚫ Inactive' : ''}
                </span>
              )}
            </div>
            <div className="contractor-type">
              {isProvider ? '🏢 Service Provider' : `🚴 ${contractor.type}`}
            </div>
            <div className="contractor-contact">
              <span>📞 {contractor.phone}</span>
              {isProvider && contractor.businessAddress && (
                <span style={{ marginLeft: '0.75rem' }}>📍 {contractor.businessAddress}</span>
              )}
            </div>
            {isProvider && (contractor.baseFee || contractor.perKmRate) && (
              <div className="contractor-pricing" style={{ marginTop: '0.25rem', fontSize: '0.85rem', color: '#059669', fontWeight: '600' }}>
                💰 Base: R{contractor.baseFee?.toFixed(2) || '0.00'} | Per km: R{contractor.perKmRate?.toFixed(2) || '0.00'}
              </div>
            )}
            {isProvider && contractor.serviceArea && (
              <div style={{ marginTop: '0.25rem', fontSize: '0.85rem', color: '#6b7280' }}>
                🗺️ Service Area: {contractor.serviceArea}
              </div>
            )}
            <div className="contractor-status">
              <div className={`status-dot ${contractor.status}`}></div>
              <span>
                {contractor.status === 'available' ? '✅ Available' : 
                 contractor.status === 'busy' ? '🔄 Busy' : 
                 contractor.status === 'offline' ? '⚫ Offline' : contractor.status}
              </span>
            </div>
          </div>
        </div>
        
        <div className="contractor-stats-horizontal">
          <div className="contractor-stat">
            <div className="contractor-stat-value">⭐ {(contractor.rating || 0).toFixed(1)}</div>
            <div className="contractor-stat-label">Rating</div>
          </div>
          <div className="contractor-stat">
            <div className="contractor-stat-value">{contractor.completed_jobs || contractor.completedJobs || 0}</div>
            <div className="contractor-stat-label">Completed</div>
          </div>
          <div className="contractor-stat">
            <div className="contractor-stat-value">{contractor.active_jobs || contractor.activeJobs || 0}</div>
            <div className="contractor-stat-label">Active</div>
          </div>
        </div>

        <div className="contractor-actions">
          <button 
            className="btn btn-small btn-primary" 
            disabled={!canAssignJobs}
            onClick={() => {
              setSelectedContractor(contractor)
              setShowAssignContractor(true)
            }}
            title={!isApproved ? 'Contractor not approved' : !isOnline ? 'Contractor is offline' : 'Assign a job to this contractor'}
          >
            📤 Assign Job
          </button>
          <button 
            className="btn btn-small btn-outline"
            onClick={() => handleViewContractorProfile(contractor)}
          >
            👁️ View Profile
          </button>
        </div>
      </div>
    )
  }

  const renderCreateJobForm = () => (
    <div className="create-job-form">
      <h3 style={{ marginBottom: '1.5rem', fontSize: '1.25rem' }}>
        {editingJob ? 'Edit Delivery Job' : 'Create New Delivery Job'}
      </h3>
      
      <form onSubmit={handleCreateJob}>
        <div className="form-grid">
          <div className="form-field">
            <label>Customer Name *</label>
            <input
              type="text"
              required
              value={newJob.customerName}
              onChange={(e) => setNewJob({...newJob, customerName: e.target.value})}
              placeholder="John Doe"
            />
          </div>

          <div className="form-field">
            <label>Customer Phone *</label>
            <input
              type="tel"
              required
              value={newJob.customerPhone}
              onChange={(e) => setNewJob({...newJob, customerPhone: e.target.value})}
              placeholder="+27 82 345 6789"
            />
          </div>

          <div className="form-field full-width">
            <label>Pickup Address *</label>
            <input
              type="text"
              required
              value={newJob.pickupAddress}
              onChange={(e) => setNewJob({...newJob, pickupAddress: e.target.value})}
              placeholder="123 Main Street, Cape Town"
            />
          </div>

          <div className="form-field full-width">
            <label>Delivery Address *</label>
            <input
              type="text"
              required
              value={newJob.deliveryAddress}
              onChange={(e) => setNewJob({...newJob, deliveryAddress: e.target.value})}
              placeholder="456 Oak Avenue, Woodstock"
            />
          </div>

          <div className="form-field">
            <label>Package Description *</label>
            <input
              type="text"
              required
              value={newJob.packageDescription}
              onChange={(e) => setNewJob({...newJob, packageDescription: e.target.value})}
              placeholder="Electronics, Clothing, etc."
            />
          </div>

          <div className="form-field">
            <label>Package Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              value={newJob.packageWeight}
              onChange={(e) => setNewJob({...newJob, packageWeight: e.target.value})}
              placeholder="2.5"
            />
          </div>

          <div className="form-field full-width">
            <label>Delivery Instructions</label>
            <textarea
              value={newJob.deliveryInstructions}
              onChange={(e) => setNewJob({...newJob, deliveryInstructions: e.target.value})}
              placeholder="Leave at door, call on arrival, etc."
            />
          </div>
        </div>

        <div className="form-section">
          <h3 style={{ marginBottom: '1rem' }}>Assign Contractor (Optional)</h3>
          <div className="form-field full-width">
            <label>Select Contractor</label>
            <select
              style={{ width: '100%', padding: '0.5rem', fontSize: '0.875rem' }}
              value={selectedContractorForJob?.id || ''}
              onChange={(e) => {
                const contractor = contractors.find(c => c.id === e.target.value)
                setSelectedContractorForJob(contractor || null)
              }}
            >
              <option value="">Choose later (find best match)</option>
              <optgroup label="✅ Available Contractors">
                {contractors
                  .filter(c => c.approvalStatus === 'approved' && c.status === 'available')
                  .map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} - ⭐{c.rating?.toFixed(1) || '0.0'} ({c.completedJobs || 0} jobs)
                    </option>
                  ))}
              </optgroup>
              <optgroup label="🔄 Busy Contractors">
                {contractors
                  .filter(c => c.approvalStatus === 'approved' && c.status === 'busy')
                  .map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} - Busy - ⭐{c.rating?.toFixed(1) || '0.0'}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="⚫ Offline Contractors">
                {contractors
                  .filter(c => c.approvalStatus === 'approved' && c.status === 'offline')
                  .map(c => (
                    <option key={c.id} value={c.id} disabled>
                      {c.name} - Offline
                    </option>
                  ))}
              </optgroup>
            </select>
            {selectedContractorForJob && (
              <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: '#f3f4f6', borderRadius: '4px', fontSize: '0.875rem' }}>
                <strong>📌 Selected: {selectedContractorForJob.name}</strong>
                <div style={{ marginTop: '0.25rem', color: '#6b7280' }}>
                  ⭐ {selectedContractorForJob.rating?.toFixed(1) || '0.0'} | 
                  📦 {selectedContractorForJob.completedJobs || 0} completed | 
                  🔄 {selectedContractorForJob.activeJobs || 0} active
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="form-section">
          <h3 style={{ marginBottom: '1rem' }}>Assign Contractor (Optional)</h3>
          <div className="form-field full-width">
            <label>Select Contractor</label>
            <select
              style={{ width: '100%', padding: '0.5rem', fontSize: '0.875rem' }}
              value={selectedContractorForJob?.id || ''}
              onChange={(e) => {
                const contractor = contractors.find(c => c.id === e.target.value)
                setSelectedContractorForJob(contractor || null)
              }}
            >
              <option value="">Choose later (find best match)</option>
              <optgroup label="✅ Available Contractors">
                {contractors
                  .filter(c => c.approvalStatus === 'approved' && c.status === 'available')
                  .map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} - ⭐{c.rating?.toFixed(1) || '0.0'} ({c.completedJobs || 0} jobs)
                    </option>
                  ))}
              </optgroup>
              <optgroup label="🔄 Busy Contractors">
                {contractors
                  .filter(c => c.approvalStatus === 'approved' && c.status === 'busy')
                  .map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} - Busy - ⭐{c.rating?.toFixed(1) || '0.0'}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="⚫ Offline Contractors">
                {contractors
                  .filter(c => c.approvalStatus === 'approved' && c.status === 'offline')
                  .map(c => (
                    <option key={c.id} value={c.id} disabled>
                      {c.name} - Offline
                    </option>
                  ))}
              </optgroup>
            </select>
            {selectedContractorForJob && (
              <div style={{ marginTop: '0.5rem', padding: '0.75rem', background: '#f3f4f6', borderRadius: '4px', fontSize: '0.875rem' }}>
                <strong>📌 Selected: {selectedContractorForJob.name}</strong>
                <div style={{ marginTop: '0.25rem', color: '#6b7280' }}>
                  ⭐ {selectedContractorForJob.rating?.toFixed(1) || '0.0'} | 
                  📦 {selectedContractorForJob.completedJobs || 0} completed | 
                  🔄 {selectedContractorForJob.activeJobs || 0} active
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pricing-section">
          <h3>Pricing Model</h3>
          <div className="pricing-options">
            <label className={`pricing-option ${selectedPricing === 'platform' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="pricing"
                value="platform"
                checked={selectedPricing === 'platform'}
                onChange={(e) => setSelectedPricing(e.target.value)}
              />
              <div className="pricing-details">
                <div className="pricing-label">Platform Pricing</div>
                <div className="pricing-description">Automatically calculated based on distance, weight, and delivery time</div>
              </div>
              <div className="pricing-value">Auto</div>
            </label>

            <label className={`pricing-option ${selectedPricing === 'custom' ? 'selected' : ''}`}>
              <input
                type="radio"
                name="pricing"
                value="custom"
                checked={selectedPricing === 'custom'}
                onChange={(e) => setSelectedPricing(e.target.value)}
              />
              <div className="pricing-details">
                <div className="pricing-label">Custom Store Pricing</div>
                <div className="pricing-description">Set your own delivery price for this job</div>
              </div>
              {selectedPricing === 'custom' && (
                <input
                  type="number"
                  step="0.01"
                  required
                  value={newJob.customPrice}
                  onChange={(e) => setNewJob({...newJob, customPrice: e.target.value})}
                  placeholder="0.00"
                  style={{ width: '120px', marginLeft: '1rem' }}
                  onClick={(e) => e.stopPropagation()}
                />
              )}
            </label>
          </div>
        </div>

        <div className="form-actions">
          <button 
            type="button" 
            className="btn btn-secondary" 
            onClick={() => {
              setShowCreateJob(false)
              setEditingJob(null)
              setSelectedContractorForJob(null)
              setNewJob({
                customerName: '',
                customerPhone: '',
                pickupAddress: '',
                deliveryAddress: '',
                packageDescription: '',
                packageWeight: '',
                deliveryInstructions: '',
                customPrice: ''
              })
            }}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {editingJob ? '💾 Update Job' : '📤 Create Job'}
          </button>
        </div>
      </form>
    </div>
  )

  const renderJobDetailsModal = () => {
    if (!showJobDetails || !selectedJob) return null

    return (
      <div className="modal-overlay" onClick={() => setShowJobDetails(false)}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>Job Details - {selectedJob.id}</h3>
            <button className="modal-close" onClick={() => setShowJobDetails(false)}>×</button>
          </div>
          <div className="modal-body">
            <div className="job-detail-section">
              <h4>Customer Information</h4>
              <p><strong>Name:</strong> {selectedJob.customerName}</p>
              <p><strong>Phone:</strong> {selectedJob.customerPhone}</p>
            </div>
            <div className="job-detail-section">
              <h4>Delivery Information</h4>
              <p><strong>Pickup:</strong> {selectedJob.pickupAddress}</p>
              <p><strong>Delivery:</strong> {selectedJob.deliveryAddress}</p>
              <p><strong>Distance:</strong> {selectedJob.distance}</p>
              <p><strong>Est. Time:</strong> {selectedJob.estimatedTime}</p>
            </div>
            <div className="job-detail-section">
              <h4>Package Details</h4>
              <p><strong>Description:</strong> {selectedJob.packageDescription || 'N/A'}</p>
              <p><strong>Status:</strong> <span className={`job-status-badge ${selectedJob.status}`}>
                {selectedJob.status.toUpperCase()}
              </span></p>
            </div>
            <div className="job-detail-section">
              <h4>Financial</h4>
              <p><strong>Delivery Fee:</strong> R{selectedJob.price.toFixed(2)}</p>
            </div>
            {selectedJob.contractor && (
              <div className="job-detail-section">
                <h4>Contractor</h4>
                <p><strong>Name:</strong> {selectedJob.contractor.name}</p>
                <p><strong>ID:</strong> {selectedJob.contractor.id}</p>
              </div>
            )}
            <div className="job-detail-section">
              <h4>Timeline</h4>
              <p><strong>Created:</strong> {selectedJob.createdAt}</p>
              {selectedJob.completedAt && (
                <p><strong>Completed:</strong> {selectedJob.completedAt}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderContractorProfileModal = () => {
    if (!showContractorProfile || !selectedContractor) return null

    const isProvider = selectedContractor.contractorType === 'provider'

    return (
      <div className="modal-overlay" onClick={() => setShowContractorProfile(false)}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>{isProvider ? 'Service Provider Profile' : 'Contractor Profile'}</h3>
            <button className="modal-close" onClick={() => setShowContractorProfile(false)}>×</button>
          </div>
          <div className="modal-body">
            <div className="contractor-profile-header" style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div className="contractor-avatar" style={{ 
                width: '80px', 
                height: '80px', 
                fontSize: '2rem', 
                margin: '0 auto 1rem',
                position: 'relative'
              }}>
                {selectedContractor.avatar}
                {isProvider && <span style={{ position: 'absolute', bottom: '0', right: '0', background: '#3b82f6', borderRadius: '50%', fontSize: '1.25rem', padding: '4px' }}>🏢</span>}
              </div>
              <h4>{selectedContractor.name}</h4>
              {isProvider && <p style={{ color: '#3b82f6', fontWeight: '600', fontSize: '0.9rem', marginBottom: '0.5rem' }}>🏢 Service Provider</p>}
              <p style={{ color: 'var(--text-muted)' }}>{isProvider ? 'Delivery Service Company' : selectedContractor.type}</p>
              <div className={`status-dot ${selectedContractor.status}`} style={{ 
                display: 'inline-block', 
                marginRight: '0.5rem' 
              }}></div>
              <span>{selectedContractor.status === 'available' || selectedContractor.status === 'online' ? 'Available' : 'Offline'}</span>
            </div>
            
            <div className="job-detail-section">
              <h4>Contact Information</h4>
              <p><strong>Email:</strong> {selectedContractor.email}</p>
              <p><strong>Phone:</strong> {selectedContractor.phone}</p>
              {isProvider && selectedContractor.businessAddress && (
                <p><strong>Address:</strong> {selectedContractor.businessAddress}</p>
              )}
            </div>

            {isProvider && selectedContractor.serviceArea && (
              <div className="job-detail-section">
                <h4>Service Coverage</h4>
                <p><strong>Service Area:</strong> {selectedContractor.serviceArea}</p>
              </div>
            )}

            {isProvider && (selectedContractor.baseFee || selectedContractor.perKmRate) && (
              <div className="job-detail-section">
                <h4>Pricing Information</h4>
                <p><strong>Base Fee:</strong> R{selectedContractor.baseFee?.toFixed(2) || '0.00'}</p>
                <p><strong>Per Kilometer Rate:</strong> R{selectedContractor.perKmRate?.toFixed(2) || '0.00'}</p>
              </div>
            )}
            
            <div className="job-detail-section">
              <h4>Performance Metrics</h4>
              <p><strong>Rating:</strong> ⭐ {selectedContractor.rating?.toFixed(1) || '0.0'}/5.0</p>
              <p><strong>Completed {isProvider ? 'Deliveries' : 'Jobs'}:</strong> {selectedContractor.completedJobs}</p>
              <p><strong>Active Jobs:</strong> {selectedContractor.activeJobs}</p>
            </div>
            
            {!isProvider && (
              <div className="job-detail-section">
                <h4>Vehicle Information</h4>
                <p><strong>Type:</strong> {selectedContractor.type}</p>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button 
              className="btn btn-primary"
              disabled={selectedContractor.status === 'offline'}
              onClick={() => {
                setShowContractorProfile(false)
                setShowAssignContractor(true)
              }}
            >
              📤 Assign Job
            </button>
          </div>
        </div>
      </div>
    )
  }

  const renderAssignContractorModal = () => {
    if (!showAssignContractor) return null

    const availableJobs = selectedContractor 
      ? jobs.filter(j => j.status === 'pending')
      : []
    
    const availableContractors = selectedJob
      ? contractors.filter(c => c.status === 'online')
      : []

    return (
      <div className="modal-overlay" onClick={() => setShowAssignContractor(false)}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>
              {selectedContractor ? 'Assign Job to Contractor' : 'Select Contractor'}
            </h3>
            <button className="modal-close" onClick={() => setShowAssignContractor(false)}>×</button>
          </div>
          <div className="modal-body">
            {selectedJob && (
              <>
                <div className="job-detail-section">
                  <h4>Job: {selectedJob.id}</h4>
                  <p><strong>Customer:</strong> {selectedJob.customerName}</p>
                  <p><strong>From:</strong> {selectedJob.pickupAddress}</p>
                  <p><strong>To:</strong> {selectedJob.deliveryAddress}</p>
                  <p><strong>Fee:</strong> R{selectedJob.price.toFixed(2)}</p>
                </div>
                <h4 style={{ marginTop: '1.5rem', marginBottom: '1rem' }}>Available Contractors</h4>
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {availableContractors.map(contractor => (
                    <div 
                      key={contractor.id} 
                      className="contractor-card"
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleAssignContractor(contractor)}
                    >
                      <div className="contractor-header">
                        <div className="contractor-avatar">{contractor.avatar}</div>
                        <div className="contractor-info">
                          <div className="contractor-name">{contractor.name}</div>
                          <div className="contractor-type">{contractor.type}</div>
                        </div>
                      </div>
                      <div className="contractor-stats">
                        <div className="contractor-stat">
                          <div className="contractor-stat-value">⭐ {contractor.rating}</div>
                        </div>
                        <div className="contractor-stat">
                          <div className="contractor-stat-value">{contractor.activeJobs} active</div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {availableContractors.length === 0 && (
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                      No contractors available
                    </p>
                  )}
                </div>
              </>
            )}
            
            {selectedContractor && (
              <>
                <div className="job-detail-section">
                  <h4>Contractor: {selectedContractor.name}</h4>
                  <p><strong>Type:</strong> {selectedContractor.type}</p>
                  <p><strong>Rating:</strong> ⭐ {selectedContractor.rating}</p>
                  <p><strong>Active Jobs:</strong> {selectedContractor.activeJobs}</p>
                </div>
                <h4 style={{ marginTop: '1.5rem', marginBottom: '1rem' }}>Pending Jobs</h4>
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {availableJobs.map(job => (
                    <div 
                      key={job.id}
                      className="delivery-job-card"
                      style={{ cursor: 'pointer' }}
                      onClick={() => {
                        handleAssignContractor(selectedContractor, job)
                      }}
                    >
                      <div className="job-header">
                        <div className="job-info">
                          <div className="job-id">{job.id}</div>
                          <div className="job-customer">{job.customerName}</div>
                        </div>
                        <div className="job-detail-value">R{job.price.toFixed(2)}</div>
                      </div>
                      <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                        {job.pickupAddress} → {job.deliveryAddress}
                      </p>
                    </div>
                  ))}
                  {availableJobs.length === 0 && (
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                      No pending jobs available
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  const renderLiveTrackingModal = () => {
    if (!showLiveTracking || !selectedJob) return null

    return (
      <div className="modal-overlay" onClick={() => setShowLiveTracking(false)}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>Live Tracking - {selectedJob.id}</h3>
            <button className="modal-close" onClick={() => setShowLiveTracking(false)}>×</button>
          </div>
          <div className="modal-body">
            <div style={{ 
              background: 'rgba(255, 255, 255, 0.03)', 
              padding: '3rem', 
              borderRadius: '12px',
              textAlign: 'center',
              marginBottom: '1.5rem',
              border: '1px solid rgba(255, 255, 255, 0.06)'
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🗺️</div>
              <p style={{ color: 'var(--text-muted)' }}>Live map tracking coming soon</p>
            </div>
            
            <div className="tracking-timeline">
              <div className="timeline-item completed">
                <div className="timeline-time">{selectedJob.createdAt}</div>
                <div className="timeline-description">✅ Job created</div>
              </div>
              {selectedJob.contractor && (
                <div className="timeline-item completed">
                  <div className="timeline-time">{selectedJob.createdAt}</div>
                  <div className="timeline-description">✅ Assigned to {selectedJob.contractor.name}</div>
                </div>
              )}
              {selectedJob.status === 'in-transit' && (
                <>
                  <div className="timeline-item completed">
                    <div className="timeline-time">Just now</div>
                    <div className="timeline-description">✅ Package picked up</div>
                  </div>
                  <div className="timeline-item">
                    <div className="timeline-time">Est. {selectedJob.estimatedTime}</div>
                    <div className="timeline-description">🚚 In transit to destination</div>
                  </div>
                </>
              )}
            </div>

            <div className="job-detail-section" style={{ marginTop: '1.5rem' }}>
              <h4>Current Location</h4>
              <p><strong>Contractor:</strong> {selectedJob.contractor?.name || 'N/A'}</p>
              <p><strong>Status:</strong> {selectedJob.status.replace('-', ' ').toUpperCase()}</p>
              <p><strong>Estimated Arrival:</strong> {selectedJob.estimatedTime}</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const renderOrderSelectionModal = () => {
    if (!showOrderSelection) return null

    // Filter orders that require delivery
    const deliveryOrders = orders.filter(o => o.deliveryMethod === 'Delivery')
    
    // Check if order is disabled (pending payment or cancelled)
    const isOrderDisabled = (order) => {
      return order.status === 'Pending' || order.status === 'Cancelled'
    }

    return (
      <div className="modal-overlay" onClick={() => setShowOrderSelection(false)}>
        <div className="modal-content order-selection-modal" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h3>Select Order for Delivery</h3>
            <button className="modal-close" onClick={() => setShowOrderSelection(false)}>×</button>
          </div>
          <div className="modal-body">
            {deliveryOrders.length > 0 ? (
              <>
                <p style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>
                  Select an existing order to create a delivery job, or create a manual job.
                </p>
                <div className="order-selection-list">
                  {deliveryOrders.map(order => {
                    const disabled = isOrderDisabled(order)
                    return (
                      <div 
                        key={order.id} 
                        className={`order-selection-item ${disabled ? 'disabled' : ''}`}
                        onClick={() => !disabled && handleSelectOrder(order)}
                      >
                        <div className="order-selection-header">
                          <div className="order-selection-id">{order.id}</div>
                          <div className={`order-selection-status status-${order.status.toLowerCase()}`}>
                            {order.status}
                          </div>
                        </div>
                        <div className="order-selection-customer">
                          <strong>{order.customer}</strong>
                        </div>
                        <div className="order-selection-details">
                          <div className="order-detail-item">
                            <span className="order-detail-icon">📅</span>
                            <span>{order.date}</span>
                          </div>
                          <div className="order-detail-item">
                            <span className="order-detail-icon">💰</span>
                            <span>R{order.total.toFixed(2)}</span>
                          </div>
                          <div className="order-detail-item">
                            <span className="order-detail-icon">🚚</span>
                            <span>{order.collectionStatus || 'Needs Delivery'}</span>
                          </div>
                        </div>
                        {disabled && (
                          <div className="order-disabled-reason">
                            {order.status === 'Pending' ? '⏳ Payment pending' : '❌ Order cancelled'}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
                <div className="order-selection-footer">
                  <button 
                    className="btn btn-secondary" 
                    onClick={() => {
                      setShowOrderSelection(false)
                      setShowCreateJob(true)
                    }}
                  >
                    ✏️ Create Manual Job Instead
                  </button>
                </div>
              </>
            ) : (
              <div className="empty-state">
                <p>No delivery orders available. You can create a manual delivery job.</p>
                <button 
                  className="btn btn-primary" 
                  onClick={() => {
                    setShowOrderSelection(false)
                    setShowCreateJob(true)
                  }}
                >
                  + Create Manual Job
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="delivery-hub">
      <div className="delivery-hub-header">
        <h2>🚚 Delivery Hub</h2>
        <button className="btn btn-primary" onClick={() => showCreateJob ? setShowCreateJob(false) : handleCreateJobClick()}>
          {showCreateJob ? '← Back to Jobs' : '+ Create Delivery Job'}
        </button>
      </div>

      {renderStats()}

      {showCreateJob ? (
        <div className="delivery-content">
          {renderCreateJobForm()}
        </div>
      ) : (
        <>
          <div className="delivery-tabs">
            <button
              className={`delivery-tab ${activeTab === 'active-jobs' ? 'active' : ''}`}
              onClick={() => setActiveTab('active-jobs')}
            >
              📦 Active Jobs ({activeJobs.length})
            </button>
            <button
              className={`delivery-tab ${activeTab === 'completed' ? 'active' : ''}`}
              onClick={() => setActiveTab('completed')}
            >
              ✅ Completed ({completedJobs.length})
            </button>
            <button
              className={`delivery-tab ${activeTab === 'my-requests' ? 'active' : ''}`}
              onClick={() => setActiveTab('my-requests')}
            >
              📋 My Requests ({requests.length})
            </button>
            <button
              className={`delivery-tab ${activeTab === 'contractors' ? 'active' : ''}`}
              onClick={() => setActiveTab('contractors')}
            >
              👥 Contractors ({contractors.filter(c => c.approvalStatus === 'approved' && (c.status === 'available' || c.status === 'busy')).length}/{contractors.length})
            </button>
            <button
              className={`delivery-tab ${activeTab === 'customer-history' ? 'active' : ''}`}
              onClick={() => setActiveTab('customer-history')}
            >
              👤 Customer History ({customerHistory.length})
            </button>
            <button
              className={`delivery-tab ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => setActiveTab('analytics')}
            >
              📊 Analytics
            </button>
          </div>

          <div className="delivery-content">
            {activeTab === 'active-jobs' && (
              <div className="delivery-job-list">
                {activeJobs.length > 0 ? (
                  activeJobs.map(renderJobCard)
                ) : (
                  <div className="empty-state">
                    <div className="empty-state-icon">📦</div>
                    <h3>No Active Jobs</h3>
                    <p>Create a new delivery job to get started</p>
                    <button className="btn btn-primary" onClick={() => setShowCreateJob(true)}>
                      + Create Delivery Job
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'completed' && (
              <div className="delivery-job-list">
                {completedJobs.length > 0 ? (
                  completedJobs.map(renderJobCard)
                ) : (
                  <div className="empty-state">
                    <div className="empty-state-icon">✅</div>
                    <h3>No Completed Jobs Yet</h3>
                    <p>Completed deliveries will appear here</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'my-requests' && (
              <div className="my-requests-section">
                <div className="action-bar" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button 
                    className="btn btn-primary"
                    onClick={() => setShowCreateRequestForm(true)}
                  >
                    ➕ New Delivery Request
                  </button>
                  
                  <select 
                    value={statusFilter} 
                    onChange={(e) => setStatusFilter(e.target.value)}
                    style={{ padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="accepted">Accepted</option>
                    <option value="in_transit">In Transit</option>
                    <option value="delivered">Delivered</option>
                    <option value="rejected">Rejected</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                {loading ? (
                  <div className="loading" style={{ textAlign: 'center', padding: '2rem' }}>Loading requests...</div>
                ) : (statusFilter === 'all' ? requests : requests.filter(r => r.status === statusFilter)).length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">📦</div>
                    <h3>No delivery requests yet</h3>
                    <p>Create your first delivery request to get started</p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))' }}>
                    {(statusFilter === 'all' ? requests : requests.filter(r => r.status === statusFilter)).map(request => (
                      <div key={request.id} style={{ 
                        background: 'white', 
                        padding: '1.5rem', 
                        borderRadius: '0.5rem', 
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
                          <div>
                            <h4 style={{ margin: '0 0 0.25rem 0', fontSize: '1.125rem', fontWeight: '600' }}>
                              {request.request_number}
                            </h4>
                            <p style={{ margin: 0, fontSize: '0.875rem', color: '#6b7280' }}>
                              {new Date(request.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          {getStatusBadge(request.status)}
                        </div>
                        
                        <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.875rem' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '0.5rem' }}>
                            <span style={{ fontWeight: '600', color: '#374151' }}>Customer:</span>
                            <span style={{ color: '#6b7280' }}>{request.customer_name}</span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '0.5rem' }}>
                            <span style={{ fontWeight: '600', color: '#374151' }}>Phone:</span>
                            <span style={{ color: '#6b7280' }}>{request.customer_phone}</span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '0.5rem' }}>
                            <span style={{ fontWeight: '600', color: '#374151' }}>From:</span>
                            <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>{request.pickup_address}</span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '0.5rem' }}>
                            <span style={{ fontWeight: '600', color: '#374151' }}>To:</span>
                            <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>{request.delivery_address}</span>
                          </div>
                          {request.service_providers && (
                            <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '0.5rem' }}>
                              <span style={{ fontWeight: '600', color: '#374151' }}>Provider:</span>
                              <span style={{ color: '#6b7280' }}>
                                {request.service_providers.company_name || request.service_providers.name}
                                {request.service_providers.rating > 0 && (
                                  <span style={{ marginLeft: '0.5rem', color: '#f59e0b' }}>⭐ {request.service_providers.rating.toFixed(1)}</span>
                                )}
                              </span>
                            </div>
                          )}
                          {request.estimated_cost && (
                            <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '0.5rem' }}>
                              <span style={{ fontWeight: '600', color: '#374151' }}>Cost:</span>
                              <span style={{ color: '#059669', fontWeight: '600' }}>R{request.estimated_cost.toFixed(2)}</span>
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                          <button 
                            style={{ flex: 1, padding: '0.5rem', borderRadius: '0.375rem', background: '#3b82f6', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.875rem' }}
                            onClick={() => setSelectedRequest(request)}
                          >
                            View Details
                          </button>
                          {['pending', 'accepted'].includes(request.status) && (
                            <button 
                              style={{ flex: 1, padding: '0.5rem', borderRadius: '0.375rem', background: '#ef4444', color: 'white', border: 'none', cursor: 'pointer', fontSize: '0.875rem' }}
                              onClick={() => handleCancelRequest(request.id)}
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: '2rem', padding: '1.5rem', background: '#f9fafb', borderRadius: '0.5rem', border: '1px solid #e5e7eb' }}>
                  <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.125rem', color: '#111827' }}>📊 Service Providers</h3>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>Last updated: {lastProviderUpdate.toLocaleTimeString()}</div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                      <div style={{ padding: '0.5rem 1rem', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', borderRadius: '0.375rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                          {contractors.filter(c => c.approvalStatus === 'approved' && c.status === 'available').length}
                        </div>
                        <div style={{ fontSize: '0.7rem', opacity: 0.9 }}>Available</div>
                      </div>
                      <div style={{ padding: '0.5rem 1rem', background: '#ffffff', border: '2px solid #e5e7eb', borderRadius: '0.375rem', textAlign: 'center' }}>
                        <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#3b82f6' }}>
                          {providers.filter(p => p.status === 'active' || p.status === 'available').length}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#6b7280' }}>Providers</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'customer-history' && (
              <div className="customer-history-section">
                <div style={{ marginBottom: '1.5rem' }}>
                  <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: '600' }}>
                    👤 Customer History - Permanent Records
                  </h3>
                  <p style={{ margin: 0, color: '#6b7280', fontSize: '0.875rem' }}>
                    Track all customers who have placed delivery orders through your store
                  </p>
                </div>

                {customerHistory.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">👤</div>
                    <h3>No Customer History Yet</h3>
                    <p>Customer records will appear here after the first delivery</p>
                  </div>
                ) : (
                  <div style={{ background: 'white', borderRadius: '0.5rem', border: '1px solid #e5e7eb', overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                        <tr>
                          <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Customer Name</th>
                          <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Phone</th>
                          <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Email</th>
                          <th style={{ padding: '1rem', textAlign: 'right', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Total Orders</th>
                          <th style={{ padding: '1rem', textAlign: 'right', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Total Spent</th>
                          <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>First Order</th>
                          <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Last Order</th>
                        </tr>
                      </thead>
                      <tbody>
                        {customerHistory
                          .sort((a, b) => b.totalOrders - a.totalOrders)
                          .map((customer, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#111827', fontWeight: '500' }}>{customer.name}</td>
                            <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>{customer.phone}</td>
                            <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>{customer.email || 'N/A'}</td>
                            <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#111827', textAlign: 'right', fontWeight: '600' }}>{customer.totalOrders}</td>
                            <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#059669', textAlign: 'right', fontWeight: '600' }}>R{customer.totalSpent.toFixed(2)}</td>
                            <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>{new Date(customer.firstOrderDate).toLocaleDateString()}</td>
                            <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>{new Date(customer.lastOrderDate).toLocaleDateString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div style={{ marginTop: '2rem', padding: '1.5rem', background: '#f0f9ff', borderRadius: '0.5rem', border: '1px solid #bfdbfe' }}>
                  <h4 style={{ margin: '0 0 0.5rem 0', color: '#1e40af' }}>📈 Customer Statistics</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
                    <div style={{ padding: '1rem', background: 'white', borderRadius: '0.375rem' }}>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>Total Customers</div>
                      <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#1e40af' }}>{customerHistory.length}</div>
                    </div>
                    <div style={{ padding: '1rem', background: 'white', borderRadius: '0.375rem' }}>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>Total Orders</div>
                      <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#059669' }}>
                        {customerHistory.reduce((sum, c) => sum + c.totalOrders, 0)}
                      </div>
                    </div>
                    <div style={{ padding: '1rem', background: 'white', borderRadius: '0.375rem' }}>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>Total Revenue</div>
                      <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#7c3aed' }}>
                        R{customerHistory.reduce((sum, c) => sum + c.totalSpent, 0).toFixed(2)}
                      </div>
                    </div>
                    <div style={{ padding: '1rem', background: 'white', borderRadius: '0.375rem' }}>
                      <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.25rem' }}>Avg Order Value</div>
                      <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#ea580c' }}>
                        R{customerHistory.length > 0 
                          ? (customerHistory.reduce((sum, c) => sum + c.totalSpent, 0) / customerHistory.reduce((sum, c) => sum + c.totalOrders, 0)).toFixed(2)
                          : '0.00'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'contractors' && (
              <div className="contractors-section">
                <div className="contractors-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <h3>Delivery Contractors</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: '#10b981' }}>
                      <span style={{ 
                        width: '8px', 
                        height: '8px', 
                        backgroundColor: '#10b981', 
                        borderRadius: '50%',
                        animation: 'pulse 2s infinite'
                      }}></span>
                      <span>Live</span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#6b7280', marginLeft: 'auto' }}>
                      Last updated: {lastContractorUpdate.toLocaleTimeString()}
                    </div>
                  </div>
                  <div className="contractors-stats">
                    <div className="contractor-stat-badge" style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', fontSize: '1.1rem', fontWeight: 'bold' }}>
                      <span className="stat-badge-icon">🟢</span>
                      <span className="stat-badge-value">{contractors.filter(c => c.approvalStatus === 'approved' && c.status === 'available').length}</span>
                      <span className="stat-badge-label">Available Now</span>
                    </div>
                    <div className="contractor-stat-badge">
                      <span className="stat-badge-icon">👥</span>
                      <span className="stat-badge-value">{contractors.length}</span>
                      <span className="stat-badge-label">Total</span>
                    </div>
                    <div className="contractor-stat-badge approved">
                      <span className="stat-badge-icon">✅</span>
                      <span className="stat-badge-value">{contractors.filter(c => c.approvalStatus === 'approved').length}</span>
                      <span className="stat-badge-label">Approved</span>
                    </div>
                    <div className="contractor-stat-badge online">
                      <span className="stat-badge-icon">🟢</span>
                      <span className="stat-badge-value">{contractors.filter(c => c.status === 'available' || c.status === 'busy').length}</span>
                      <span className="stat-badge-label">Online</span>
                    </div>
                    <div className="contractor-stat-badge pending">
                      <span className="stat-badge-icon">⏳</span>
                      <span className="stat-badge-value">{contractors.filter(c => c.approvalStatus === 'pending').length}</span>
                      <span className="stat-badge-label">Pending</span>
                    </div>
                  </div>
                </div>

                {contractors.length > 0 ? (
                  <>
                    {/* Available Contractors */}
                    {contractors.filter(c => c.approvalStatus === 'approved' && (c.status === 'available' || c.status === 'busy')).length > 0 && (
                      <div className="contractor-group">
                        <h4 className="contractor-group-title">✅ Available Contractors</h4>
                        <div className="contractor-list">
                          {contractors
                            .filter(c => c.approvalStatus === 'approved' && (c.status === 'available' || c.status === 'busy'))
                            .map(renderContractorCard)}
                        </div>
                      </div>
                    )}

                    {/* Offline Approved Contractors */}
                    {contractors.filter(c => c.approvalStatus === 'approved' && c.status === 'offline').length > 0 && (
                      <div className="contractor-group">
                        <h4 className="contractor-group-title">⚫ Offline (Approved)</h4>
                        <div className="contractor-list">
                          {contractors
                            .filter(c => c.approvalStatus === 'approved' && c.status === 'offline')
                            .map(renderContractorCard)}
                        </div>
                      </div>
                    )}

                    {/* Pending Approval */}
                    {contractors.filter(c => c.approvalStatus === 'pending').length > 0 && (
                      <div className="contractor-group">
                        <h4 className="contractor-group-title">⏳ Pending Approval</h4>
                        <div className="contractor-list">
                          {contractors
                            .filter(c => c.approvalStatus === 'pending')
                            .map(renderContractorCard)}
                        </div>
                      </div>
                    )}

                    {/* Other Statuses */}
                    {contractors.filter(c => c.approvalStatus === 'rejected' || c.approvalStatus === 'suspended').length > 0 && (
                      <div className="contractor-group">
                        <h4 className="contractor-group-title">⚠️ Inactive Contractors</h4>
                        <div className="contractor-list">
                          {contractors
                            .filter(c => c.approvalStatus === 'rejected' || c.approvalStatus === 'suspended')
                            .map(renderContractorCard)}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="empty-state">
                    <div className="empty-state-icon">👥</div>
                    <h3>No Contractors Registered</h3>
                    <p>Contractors will appear here once they register on the platform</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="analytics-dashboard">
                <div className="analytics-grid">
                  {/* Revenue Analytics */}
                  <div className="analytics-card">
                    <div className="analytics-card-header">
                      <h3>💰 Revenue Overview</h3>
                    </div>
                    <div className="analytics-card-body">
                      <div className="analytics-stat-large">
                        <div className="stat-label">Total Revenue Today</div>
                        <div className="stat-value">R{(analytics?.revenue_today || jobs.reduce((sum, j) => sum + (j.delivery_fee || j.price || 0), 0)).toFixed(2)}</div>
                      </div>
                      <div className="analytics-stats-row">
                        <div className="analytics-stat-small">
                          <div className="stat-label">Avg Per Job</div>
                          <div className="stat-value">
                            R{jobs.length > 0 ? (jobs.reduce((sum, j) => sum + (j.delivery_fee || j.price || 0), 0) / jobs.length).toFixed(2) : '0.00'}
                          </div>
                        </div>
                        <div className="analytics-stat-small">
                          <div className="stat-label">Total Jobs</div>
                          <div className="stat-value">{jobs.length}</div>
                        </div>
                        <div className="analytics-stat-small">
                          <div className="stat-label">Distance Today</div>
                          <div className="stat-value">{(analytics?.total_distance_today || 0).toFixed(1)} km</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Job Status Distribution */}
                  <div className="analytics-card">
                    <div className="analytics-card-header">
                      <h3>📊 Job Status</h3>
                    </div>
                    <div className="analytics-card-body">
                      <div className="status-breakdown">
                        <div className="status-item">
                          <div className="status-label">
                            <span className="status-dot pending"></span>
                            Pending
                          </div>
                          <div className="status-value">{jobs.filter(j => j.status === 'pending').length}</div>
                        </div>
                        <div className="status-item">
                          <div className="status-label">
                            <span className="status-dot assigned"></span>
                            Active
                          </div>
                          <div className="status-value">{activeJobs.length}</div>
                        </div>
                        <div className="status-item">
                          <div className="status-label">
                            <span className="status-dot in-transit"></span>
                            In Transit
                          </div>
                          <div className="status-value">{jobs.filter(j => j.status === 'in_transit' || j.status === 'in-transit').length}</div>
                        </div>
                        <div className="status-item">
                          <div className="status-label">
                            <span className="status-dot delivered"></span>
                            Delivered
                          </div>
                          <div className="status-value">{analytics?.completed_today || completedJobs.length}</div>
                        </div>
                        <div className="status-item">
                          <div className="status-label">
                            <span className="status-dot cancelled"></span>
                            Failed/Cancelled
                          </div>
                          <div className="status-value">{(analytics?.failed_today || 0) + (analytics?.cancelled_today || jobs.filter(j => j.status === 'cancelled' || j.status === 'failed').length)}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Contractor Performance */}
                  <div className="analytics-card">
                    <div className="analytics-card-header">
                      <h3>👥 Contractor Performance</h3>
                    </div>
                    <div className="analytics-card-body">
                      <div className="analytics-stats-row">
                        <div className="analytics-stat-small">
                          <div className="stat-label">Total Contractors</div>
                          <div className="stat-value">{contractors.length}</div>
                        </div>
                        <div className="analytics-stat-small">
                          <div className="stat-label">Active Now</div>
                          <div className="stat-value">{analytics?.active_contractors || contractors.filter(c => c.status === 'available' || c.status === 'busy' || c.status === 'online').length}</div>
                        </div>
                      </div>
                      <div className="contractor-performance-list">
                        {contractors.filter(c => (c.completed_jobs || c.completedJobs || 0) > 0)
                          .sort((a, b) => (b.completed_jobs || b.completedJobs || 0) - (a.completed_jobs || a.completedJobs || 0))
                          .slice(0, 5)
                          .map(contractor => (
                          <div key={contractor.id} className="performance-item">
                            <div className="performance-name">
                              <span className="contractor-avatar">{contractor.avatar || contractor.name?.substring(0, 2).toUpperCase()}</span>
                              {contractor.name}
                            </div>
                            <div className="performance-stats">
                              <span className="performance-rating">⭐ {(contractor.rating || 0).toFixed(1)}</span>
                              <span className="performance-jobs">{contractor.completed_jobs || contractor.completedJobs || 0} jobs</span>
                            </div>
                          </div>
                        ))}
                        {contractors.filter(c => (c.completed_jobs || c.completedJobs || 0) > 0).length === 0 && (
                          <div className="no-data">No contractor performance data yet</div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Delivery Efficiency */}
                  <div className="analytics-card">
                    <div className="analytics-card-header">
                      <h3>⚡ Delivery Efficiency</h3>
                    </div>
                    <div className="analytics-card-body">
                      <div className="efficiency-metrics">
                        <div className="efficiency-metric">
                          <div className="metric-icon">✅</div>
                          <div className="metric-details">
                            <div className="metric-label">Completion Rate</div>
                            <div className="metric-value">
                              {jobs.length > 0 
                                ? ((completedJobs.length / jobs.length) * 100).toFixed(1)
                                : '0.0'}%
                            </div>
                          </div>
                        </div>
                        <div className="efficiency-metric">
                          <div className="metric-icon">🚀</div>
                          <div className="metric-details">
                            <div className="metric-label">Avg Delivery Time</div>
                            <div className="metric-value">
                              {analytics?.avg_delivery_time_minutes 
                                ? `${Math.round(analytics.avg_delivery_time_minutes)} min`
                                : 'N/A'}
                            </div>
                          </div>
                        </div>
                        <div className="efficiency-metric">
                          <div className="metric-icon">❌</div>
                          <div className="metric-details">
                            <div className="metric-label">Cancellation Rate</div>
                            <div className="metric-value">
                              {jobs.length > 0 
                                ? ((jobs.filter(j => j.status === 'cancelled').length / jobs.length) * 100).toFixed(1)
                                : '0.0'}%
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modals */}
      {renderJobDetailsModal()}
      {renderContractorProfileModal()}
      {renderAssignContractorModal()}
      {renderLiveTrackingModal()}
      {renderOrderSelectionModal()}

      {/* Create Request Modal */}
      {showCreateRequestForm && (
        <div className="modal-overlay" onClick={() => setShowCreateRequestForm(false)}>
          <div className="modal-content" style={{ maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create Delivery Request</h3>
              <button className="modal-close" onClick={() => setShowCreateRequestForm(false)}>×</button>
            </div>
            
            <form onSubmit={handleCreateRequest}>
              <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>
                      Service Provider (Optional)
                    </label>
                    <select 
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.provider_id}
                      onChange={(e) => setRequestFormData({...requestFormData, provider_id: e.target.value})}
                    >
                      <option value="">Select a provider...</option>
                      {providers.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.company_name || p.name} {p.rating > 0 ? `(⭐ ${p.rating.toFixed(1)})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>Priority</label>
                    <select 
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.priority}
                      onChange={(e) => setRequestFormData({...requestFormData, priority: e.target.value})}
                    >
                      <option value="low">Low</option>
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>Customer Name *</label>
                    <input 
                      type="text"
                      required
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.customer_name}
                      onChange={(e) => setRequestFormData({...requestFormData, customer_name: e.target.value})}
                      placeholder="John Doe"
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>Customer Phone *</label>
                    <input 
                      type="tel"
                      required
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.customer_phone}
                      onChange={(e) => setRequestFormData({...requestFormData, customer_phone: e.target.value})}
                      placeholder="+27 82 345 6789"
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>Pickup Address *</label>
                    <textarea 
                      required
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.pickup_address}
                      onChange={(e) => setRequestFormData({...requestFormData, pickup_address: e.target.value})}
                      placeholder="123 Main St, City, State ZIP"
                      rows="2"
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>Delivery Address *</label>
                    <textarea 
                      required
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.delivery_address}
                      onChange={(e) => setRequestFormData({...requestFormData, delivery_address: e.target.value})}
                      placeholder="456 Oak Ave, City, State ZIP"
                      rows="2"
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>Package Description</label>
                    <input 
                      type="text"
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.package_description}
                      onChange={(e) => setRequestFormData({...requestFormData, package_description: e.target.value})}
                      placeholder="Electronics, Fragile items, etc."
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>Weight (kg)</label>
                    <input 
                      type="number"
                      step="0.01"
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.package_weight}
                      onChange={(e) => setRequestFormData({...requestFormData, package_weight: e.target.value})}
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>Value (R)</label>
                    <input 
                      type="number"
                      step="0.01"
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.package_value}
                      onChange={(e) => setRequestFormData({...requestFormData, package_value: e.target.value})}
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>Estimated Cost (R)</label>
                    <input 
                      type="number"
                      step="0.01"
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.estimated_cost}
                      onChange={(e) => setRequestFormData({...requestFormData, estimated_cost: e.target.value})}
                      placeholder="0.00"
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600' }}>Delivery Notes</label>
                    <textarea 
                      style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #d1d5db' }}
                      value={requestFormData.delivery_notes}
                      onChange={(e) => setRequestFormData({...requestFormData, delivery_notes: e.target.value})}
                      placeholder="Special instructions for the delivery..."
                      rows="3"
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer" style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', padding: '1rem', borderTop: '1px solid #e5e7eb' }}>
                <button type="button" onClick={() => setShowCreateRequestForm(false)} className="btn btn-outline">
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Request Details Modal */}
      {selectedRequest && (
        <div className="modal-overlay" onClick={() => setSelectedRequest(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Delivery Request Details</h3>
              <button className="modal-close" onClick={() => setSelectedRequest(null)}>×</button>
            </div>
            
            <div className="modal-body">
              <div className="job-detail-section">
                <h4>Request Information</h4>
                <p><strong>Request #:</strong> {selectedRequest.request_number}</p>
                <p><strong>Status:</strong> {getStatusBadge(selectedRequest.status)}</p>
                <p><strong>Priority:</strong> {selectedRequest.priority}</p>
                <p><strong>Created:</strong> {new Date(selectedRequest.created_at).toLocaleString()}</p>
              </div>

              <div className="job-detail-section">
                <h4>Customer Details</h4>
                <p><strong>Name:</strong> {selectedRequest.customer_name}</p>
                <p><strong>Phone:</strong> {selectedRequest.customer_phone}</p>
              </div>

              <div className="job-detail-section">
                <h4>Addresses</h4>
                <p><strong>Pickup:</strong> {selectedRequest.pickup_address}</p>
                <p><strong>Delivery:</strong> {selectedRequest.delivery_address}</p>
              </div>

              {selectedRequest.package_description && (
                <div className="job-detail-section">
                  <h4>Package Information</h4>
                  <p><strong>Description:</strong> {selectedRequest.package_description}</p>
                  {selectedRequest.package_weight && <p><strong>Weight:</strong> {selectedRequest.package_weight} kg</p>}
                  {selectedRequest.package_value && <p><strong>Value:</strong> R{selectedRequest.package_value}</p>}
                </div>
              )}

              {selectedRequest.service_providers && (
                <div className="job-detail-section">
                  <h4>Service Provider</h4>
                  <p><strong>Company:</strong> {selectedRequest.service_providers.company_name || selectedRequest.service_providers.name}</p>
                  <p><strong>Phone:</strong> {selectedRequest.service_providers.phone}</p>
                  {selectedRequest.service_providers.vehicle_type && (
                    <p><strong>Vehicle:</strong> {selectedRequest.service_providers.vehicle_type}</p>
                  )}
                  {selectedRequest.service_providers.rating > 0 && (
                    <p><strong>Rating:</strong> ⭐ {selectedRequest.service_providers.rating.toFixed(1)}</p>
                  )}
                </div>
              )}

              {selectedRequest.delivery_notes && (
                <div className="job-detail-section">
                  <h4>Delivery Notes</h4>
                  <p>{selectedRequest.delivery_notes}</p>
                </div>
              )}

              {selectedRequest.provider_notes && (
                <div className="job-detail-section">
                  <h4>Provider Notes</h4>
                  <p>{selectedRequest.provider_notes}</p>
                </div>
              )}

              {selectedRequest.rejection_reason && (
                <div className="job-detail-section">
                  <h4>Rejection Reason</h4>
                  <p style={{ color: '#ef4444' }}>{selectedRequest.rejection_reason}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Notification Modal */}
      {notification && (
        <div className="notification-modal" onClick={() => setNotification(null)}>
          <div className={`notification-content ${notification.type}`} onClick={(e) => e.stopPropagation()}>
            <div className={`notification-icon ${notification.type}`}>
              {notification.type === 'error' ? '⚠️' : '✅'}
            </div>
            <h3 className="notification-title">{notification.title}</h3>
            <p className="notification-message">{notification.message}</p>
            <div className="notification-actions">
              <button 
                className={notification.type === 'error' ? 'btn btn-danger' : 'btn btn-success'}
                onClick={() => setNotification(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
