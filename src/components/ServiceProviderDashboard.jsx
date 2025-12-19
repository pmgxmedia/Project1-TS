import { useState, useEffect } from 'react'
import './ServiceProviderDashboard.css'

const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;

export default function ServiceProviderDashboard({ provider, onLogout }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [requests, setRequests] = useState([])
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [statusFilter, setStatusFilter] = useState('pending')
  const [loading, setLoading] = useState(true)
  const [notification, setNotification] = useState(null)
  const [showStatusModal, setShowStatusModal] = useState(false)
  const [statusUpdate, setStatusUpdate] = useState({
    status: '',
    notes: '',
    location: '',
    final_cost: ''
  })

  useEffect(() => {
    if (provider?.id) {
      loadRequests()
      // Poll for updates every 30 seconds
      const interval = setInterval(loadRequests, 30000)
      return () => clearInterval(interval)
    }
  }, [provider?.id, statusFilter])

  const loadRequests = async () => {
    try {
      setLoading(true)
      const res = await fetch(`${API_BASE}/service-delivery/requests/provider/${provider.id}${statusFilter !== 'all' ? `?status=${statusFilter}` : ''}`)
      const data = await res.json()
      setRequests(data.requests || [])
    } catch (err) {
      console.error('Error loading requests:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleAccept = async (requestId) => {
    const notes = prompt('Add any notes for the store owner (optional):')
    
    try {
      const res = await fetch(`${API_BASE}/service-delivery/requests/${requestId}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider_notes: notes || '' })
      })
      
      const data = await res.json()
      
      if (res.ok && data.success) {
        showNotification('success', '✅ Request accepted!')
        loadRequests()
        if (selectedRequest?.id === requestId) {
          setSelectedRequest(data.request)
        }
      } else {
        throw new Error(data.error || 'Failed to accept request')
      }
    } catch (err) {
      console.error('Error accepting request:', err)
      showNotification('error', err.message)
    }
  }

  const handleReject = async (requestId) => {
    const reason = prompt('Please provide a reason for rejection:')
    
    if (!reason || reason.trim() === '') {
      alert('Rejection reason is required')
      return
    }
    
    try {
      const res = await fetch(`${API_BASE}/service-delivery/requests/${requestId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rejection_reason: reason })
      })
      
      const data = await res.json()
      
      if (res.ok && data.success) {
        showNotification('success', '❌ Request rejected')
        loadRequests()
        if (selectedRequest?.id === requestId) {
          setSelectedRequest(null)
        }
      } else {
        throw new Error(data.error || 'Failed to reject request')
      }
    } catch (err) {
      console.error('Error rejecting request:', err)
      showNotification('error', err.message)
    }
  }

  const handleUpdateStatus = async (e) => {
    e.preventDefault()
    
    try {
      const res = await fetch(`${API_BASE}/service-delivery/requests/${selectedRequest.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: statusUpdate.status,
          provider_notes: statusUpdate.notes,
          location: statusUpdate.location,
          final_cost: statusUpdate.final_cost ? parseFloat(statusUpdate.final_cost) : null
        })
      })
      
      const data = await res.json()
      
      if (res.ok && data.success) {
        showNotification('success', '✅ Status updated successfully!')
        setShowStatusModal(false)
        setStatusUpdate({ status: '', notes: '', location: '', final_cost: '' })
        loadRequests()
        setSelectedRequest(data.request)
      } else {
        throw new Error(data.error || 'Failed to update status')
      }
    } catch (err) {
      console.error('Error updating status:', err)
      showNotification('error', err.message)
    }
  }

  const showNotification = (type, message) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 4000)
  }

  const getStatusBadge = (status) => {
    const badges = {
      pending: { label: 'Pending', color: '#f59e0b', icon: '⏳' },
      accepted: { label: 'Accepted', color: '#10b981', icon: '✅' },
      rejected: { label: 'Rejected', color: '#ef4444', icon: '❌' },
      in_transit: { label: 'In Transit', color: '#3b82f6', icon: '🚚' },
      delivered: { label: 'Delivered', color: '#059669', icon: '📦' },
      cancelled: { label: 'Cancelled', color: '#6b7280', icon: '🚫' },
      failed: { label: 'Failed', color: '#dc2626', icon: '⚠️' }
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
        {badge.icon} {badge.label}
      </span>
    )
  }

  const getPriorityBadge = (priority) => {
    const priorities = {
      low: { label: 'Low', color: '#6b7280' },
      normal: { label: 'Normal', color: '#3b82f6' },
      high: { label: 'High', color: '#f59e0b' },
      urgent: { label: 'Urgent', color: '#ef4444' }
    }
    
    const p = priorities[priority] || priorities.normal
    
    return (
      <span style={{
        padding: '0.25rem 0.5rem',
        borderRadius: '0.25rem',
        fontSize: '0.7rem',
        fontWeight: '700',
        background: p.color,
        color: 'white',
        textTransform: 'uppercase',
        letterSpacing: '0.05em'
      }}>
        {p.label}
      </span>
    )
  }

  if (!provider) return null

  return (
    <div className="provider-dashboard">
      {/* Header - Collapsible */}
      <div 
        className={`dashboard-header ${isExpanded ? 'expanded' : 'collapsed'}`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="header-content">
          <div className="header-main">
            <h1>🚐 Service Provider Dashboard</h1>
            <span className="toggle-icon">{isExpanded ? '▼' : '▶'}</span>
          </div>
          {isExpanded && (
            <>
              <p>{provider.company_name || provider.name}</p>
              <div className="provider-stats">
                <span>⭐ {provider.rating?.toFixed(1) || '0.0'}</span>
                <span>📦 {provider.total_deliveries || 0} deliveries</span>
              </div>
            </>
          )}
        </div>
        {isExpanded && (
          <button 
            onClick={(e) => {
              e.stopPropagation()
              onLogout()
            }} 
            className="btn-logout"
          >
            Logout
          </button>
        )}
      </div>

      {/* Dashboard Content - Only show when expanded */}
      {isExpanded && (
        <>
          {/* Notification */}
          {notification && (
            <div className={`notification notification-${notification.type}`}>
              {notification.message}
            </div>
          )}

          {/* Filters */}
          <div className="dashboard-filters">
        <div className="filter-tabs">
          <button 
            className={statusFilter === 'pending' ? 'active' : ''}
            onClick={() => setStatusFilter('pending')}
          >
            ⏳ Pending
          </button>
          <button 
            className={statusFilter === 'accepted' ? 'active' : ''}
            onClick={() => setStatusFilter('accepted')}
          >
            ✅ Accepted
          </button>
          <button 
            className={statusFilter === 'in_transit' ? 'active' : ''}
            onClick={() => setStatusFilter('in_transit')}
          >
            🚚 In Transit
          </button>
          <button 
            className={statusFilter === 'delivered' ? 'active' : ''}
            onClick={() => setStatusFilter('delivered')}
          >
            📦 Delivered
          </button>
          <button 
            className={statusFilter === 'all' ? 'active' : ''}
            onClick={() => setStatusFilter('all')}
          >
            📋 All
          </button>
        </div>
      </div>

      {/* Requests List */}
      <div className="dashboard-content">
        {loading ? (
          <div className="loading">Loading requests...</div>
        ) : requests.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📦</div>
            <h3>No {statusFilter !== 'all' ? statusFilter : ''} requests</h3>
            <p>When stores assign deliveries to you, they'll appear here</p>
          </div>
        ) : (
          <div className="requests-list">
            {requests.map(request => (
              <div key={request.id} className="request-item">
                <div className="request-item-header">
                  <div>
                    <h3>{request.request_number}</h3>
                    <p className="store-name">
                      {request.stores?.name || 'Unknown Store'}
                    </p>
                  </div>
                  <div className="badges">
                    {getStatusBadge(request.status)}
                    {getPriorityBadge(request.priority)}
                  </div>
                </div>

                <div className="request-item-body">
                  <div className="request-info">
                    <div className="info-row">
                      <span className="icon">👤</span>
                      <div>
                        <strong>{request.customer_name}</strong>
                        <p>{request.customer_phone}</p>
                      </div>
                    </div>
                    
                    <div className="info-row">
                      <span className="icon">📍</span>
                      <div>
                        <strong>Pickup:</strong>
                        <p>{request.pickup_address}</p>
                      </div>
                    </div>
                    
                    <div className="info-row">
                      <span className="icon">🎯</span>
                      <div>
                        <strong>Delivery:</strong>
                        <p>{request.delivery_address}</p>
                      </div>
                    </div>

                    {request.package_description && (
                      <div className="info-row">
                        <span className="icon">📦</span>
                        <div>
                          <strong>Package:</strong>
                          <p>{request.package_description}</p>
                        </div>
                      </div>
                    )}

                    {request.estimated_cost && (
                      <div className="info-row">
                        <span className="icon">💰</span>
                        <div>
                          <strong>Estimated Cost:</strong>
                          <p className="cost">${request.estimated_cost.toFixed(2)}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="request-actions">
                    {request.status === 'pending' && (
                      <>
                        <button 
                          className="btn-accept"
                          onClick={() => handleAccept(request.id)}
                        >
                          ✅ Accept
                        </button>
                        <button 
                          className="btn-reject"
                          onClick={() => handleReject(request.id)}
                        >
                          ❌ Reject
                        </button>
                      </>
                    )}
                    
                    {['accepted', 'in_transit'].includes(request.status) && (
                      <button 
                        className="btn-update"
                        onClick={() => {
                          setSelectedRequest(request)
                          setStatusUpdate({
                            status: request.status === 'accepted' ? 'in_transit' : 'delivered',
                            notes: '',
                            location: '',
                            final_cost: request.estimated_cost || ''
                          })
                          setShowStatusModal(true)
                        }}
                      >
                        🔄 Update Status
                      </button>
                    )}
                    
                    <button 
                      className="btn-view"
                      onClick={() => setSelectedRequest(request)}
                    >
                      👁️ View Details
                    </button>
                  </div>
                </div>

                <div className="request-item-footer">
                  <span>📅 {new Date(request.created_at).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Request Details Modal */}
      {selectedRequest && !showStatusModal && (
        <div className="modal-backdrop" onClick={() => setSelectedRequest(null)}>
          <div className="modal-details" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Delivery Request Details</h3>
              <button onClick={() => setSelectedRequest(null)} className="close-btn">✕</button>
            </div>
            
            <div className="details-content">
              <div className="detail-section">
                <h4>Request Information</h4>
                <p><strong>Request #:</strong> {selectedRequest.request_number}</p>
                <p><strong>Status:</strong> {getStatusBadge(selectedRequest.status)}</p>
                <p><strong>Priority:</strong> {getPriorityBadge(selectedRequest.priority)}</p>
                <p><strong>Store:</strong> {selectedRequest.stores?.name}</p>
                <p><strong>Store Contact:</strong> {selectedRequest.stores?.phone}</p>
              </div>

              <div className="detail-section">
                <h4>Customer Details</h4>
                <p><strong>Name:</strong> {selectedRequest.customer_name}</p>
                <p><strong>Phone:</strong> {selectedRequest.customer_phone}</p>
              </div>

              <div className="detail-section">
                <h4>Addresses</h4>
                <p><strong>Pickup:</strong> {selectedRequest.pickup_address}</p>
                <p><strong>Delivery:</strong> {selectedRequest.delivery_address}</p>
              </div>

              {selectedRequest.package_description && (
                <div className="detail-section">
                  <h4>Package Information</h4>
                  <p><strong>Description:</strong> {selectedRequest.package_description}</p>
                  {selectedRequest.package_weight && <p><strong>Weight:</strong> {selectedRequest.package_weight} kg</p>}
                  {selectedRequest.package_value && <p><strong>Value:</strong> ${selectedRequest.package_value}</p>}
                </div>
              )}

              {selectedRequest.delivery_notes && (
                <div className="detail-section">
                  <h4>Delivery Notes</h4>
                  <p>{selectedRequest.delivery_notes}</p>
                </div>
              )}

              {selectedRequest.provider_notes && (
                <div className="detail-section">
                  <h4>Your Notes</h4>
                  <p>{selectedRequest.provider_notes}</p>
                </div>
              )}

              <div className="detail-section">
                <h4>Timestamps</h4>
                <p><strong>Created:</strong> {new Date(selectedRequest.created_at).toLocaleString()}</p>
                {selectedRequest.accepted_at && <p><strong>Accepted:</strong> {new Date(selectedRequest.accepted_at).toLocaleString()}</p>}
                {selectedRequest.picked_up_at && <p><strong>Picked up:</strong> {new Date(selectedRequest.picked_up_at).toLocaleString()}</p>}
                {selectedRequest.delivered_at && <p><strong>Delivered:</strong> {new Date(selectedRequest.delivered_at).toLocaleString()}</p>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Update Modal */}
      {showStatusModal && selectedRequest && (
        <div className="modal-backdrop" onClick={() => setShowStatusModal(false)}>
          <div className="modal-form" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Update Delivery Status</h3>
              <button onClick={() => setShowStatusModal(false)} className="close-btn">✕</button>
            </div>
            
            <form onSubmit={handleUpdateStatus}>
              <div className="form-content">
                <div className="form-group">
                  <label>New Status *</label>
                  <select 
                    required
                    value={statusUpdate.status}
                    onChange={(e) => setStatusUpdate({...statusUpdate, status: e.target.value})}
                  >
                    <option value="">Select status...</option>
                    <option value="in_transit">🚚 In Transit (Picked up)</option>
                    <option value="delivered">📦 Delivered</option>
                    <option value="failed">⚠️ Failed</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Current Location</label>
                  <input 
                    type="text"
                    value={statusUpdate.location}
                    onChange={(e) => setStatusUpdate({...statusUpdate, location: e.target.value})}
                    placeholder="e.g., Near Main St intersection"
                  />
                </div>

                {statusUpdate.status === 'delivered' && (
                  <div className="form-group">
                    <label>Final Cost ($)</label>
                    <input 
                      type="number"
                      step="0.01"
                      value={statusUpdate.final_cost}
                      onChange={(e) => setStatusUpdate({...statusUpdate, final_cost: e.target.value})}
                      placeholder="0.00"
                    />
                  </div>
                )}

                <div className="form-group">
                  <label>Notes</label>
                  <textarea 
                    value={statusUpdate.notes}
                    onChange={(e) => setStatusUpdate({...statusUpdate, notes: e.target.value})}
                    placeholder="Add any notes about this update..."
                    rows="4"
                  />
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" onClick={() => setShowStatusModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Update Status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  )
}
