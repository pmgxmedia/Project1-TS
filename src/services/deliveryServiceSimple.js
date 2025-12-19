import { supabase } from './supabaseClient'

/**
 * Delivery Service - Works with existing orders table
 * Uses delivery_* columns added to orders table
 */

class DeliveryService {
  constructor() {
    // Track active subscriptions by storeId
    this.subscriptions = new Map()
    // Track callbacks for each store
    this.callbacks = new Map()
  }

  /**
   * Get all delivery jobs (orders with delivery tracking)
   */
  async getJobs(storeId) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('store_id', storeId)
      .not('delivery_status', 'is', null)
      .order('created_at', { ascending: false })

    if (error) throw error

    // Transform to match DeliveryHub expected format
    const jobs = (data || []).map(order => ({
      id: order.id,
      jobNumber: order.order_number,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      customerEmail: order.customer_email,
      pickupAddress: order.delivery_pickup_address || store?.address || 'Store Location',
      deliveryAddress: order.shipping_address,
      status: order.delivery_status || 'not_started',
      priority: order.total > 1000 ? 'high' : 'normal',
      distanceKm: order.delivery_distance_km,
      estimatedTime: order.delivery_estimated_time,
      deliveryFee: order.delivery_fee,
      contractorName: order.delivery_contractor_name,
      contractorPhone: order.delivery_contractor_phone,
      contractorType: order.delivery_contractor_type,
      currentLocation: order.delivery_current_location,
      createdAt: order.created_at,
      assignedAt: order.delivery_assigned_at,
      pickedUpAt: order.delivery_picked_up_at,
      deliveredAt: order.delivery_completed_at,
      notes: order.delivery_notes,
      orderTotal: order.total,
      items: [] // Could parse from order_items if needed
    }))
    
    return { jobs }
  }

  /**
   * Get active delivery jobs
   */
  async getActiveJobs(storeId) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('store_id', storeId)
      .in('delivery_status', ['assigned', 'picked_up', 'in_transit', 'arrived'])
      .order('created_at', { ascending: false })

    if (error) throw error
    return this._transformOrders(data)
  }

  /**
   * Get delivery analytics
   */
  async getAnalytics(storeId) {
    const today = new Date().toISOString().split('T')[0]

    const { data: todayOrders, error } = await supabase
      .from('orders')
      .select('*')
      .eq('store_id', storeId)
      .gte('created_at', today)
      .not('delivery_status', 'is', null)

    if (error) throw error

    const completed = todayOrders.filter(o => o.delivery_status === 'delivered').length
    const active = todayOrders.filter(o => ['assigned', 'picked_up', 'in_transit', 'arrived'].includes(o.delivery_status)).length
    const failed = todayOrders.filter(o => o.delivery_status === 'failed').length

    const analytics = {
      completedToday: completed,
      activeJobs: active,
      failedToday: failed,
      revenueToday: todayOrders
        .filter(o => o.delivery_status === 'delivered')
        .reduce((sum, o) => sum + parseFloat(o.delivery_fee || 0), 0),
      avgDeliveryTime: 35, // Could calculate from timestamps
      totalDistanceToday: todayOrders.reduce((sum, o) => sum + parseFloat(o.delivery_distance_km || 0), 0)
    }
    
    return { analytics }
  }
  
  /**
   * Get realtime analytics (alias for getAnalytics with same return format)
   */
  async getRealtimeAnalytics(storeId) {
    return this.getAnalytics(storeId)
  }
  
  /**
   * Get tracking history for a job
   */
  async getTrackingHistory(storeId, jobId) {
    // For now, return basic tracking events based on job status
    const { data: order, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', jobId)
      .eq('store_id', storeId)
      .single()
    
    if (error) throw error
    
    const events = []
    
    if (order.created_at) {
      events.push({
        timestamp: order.created_at,
        status: 'pending',
        description: 'Delivery job created'
      })
    }
    
    if (order.delivery_assigned_at) {
      events.push({
        timestamp: order.delivery_assigned_at,
        status: 'assigned',
        description: `Assigned to ${order.delivery_contractor_name}`
      })
    }
    
    if (order.delivery_picked_up_at) {
      events.push({
        timestamp: order.delivery_picked_up_at,
        status: 'picked_up',
        description: 'Package picked up'
      })
    }
    
    if (order.delivery_completed_at) {
      events.push({
        timestamp: order.delivery_completed_at,
        status: 'delivered',
        description: 'Delivery completed'
      })
    }
    
    return { events }
  }
  
  /**
   * Connect to real-time updates
   */
  connectToUpdates(storeId, callback) {
    console.log('🔌 Connecting to realtime updates for store:', storeId)
    
    // Store callback
    if (!this.callbacks.has(storeId)) {
      this.callbacks.set(storeId, new Set())
    }
    this.callbacks.get(storeId).add(callback)
    
    // If already subscribed, just add the callback
    if (this.subscriptions.has(storeId)) {
      console.log('📡 Already subscribed, adding callback')
      // Notify that connection is active
      callback('connection_status', { connected: true })
      return
    }
    
    // Subscribe to delivery updates via Supabase realtime
    this.subscribeToDeliveryUpdates(storeId)
  }
  
  /**
   * Disconnect from updates
   */
  disconnectFromUpdates(storeId) {
    console.log('🔌 Disconnecting from realtime updates for store:', storeId)
    
    const subscription = this.subscriptions.get(storeId)
    if (subscription) {
      supabase.removeChannel(subscription)
      this.subscriptions.delete(storeId)
    }
    
    // Clear callbacks
    this.callbacks.delete(storeId)
  }

  /**
   * Create delivery job from existing order
   */
  async createJobFromOrder(orderId, deliveryData) {
    const { data, error } = await supabase
      .from('orders')
      .update({
        delivery_status: 'not_started',
        delivery_pickup_address: deliveryData.pickupAddress,
        delivery_distance_km: deliveryData.distanceKm,
        delivery_estimated_time: deliveryData.estimatedTime,
        delivery_fee: deliveryData.deliveryFee,
        delivery_notes: deliveryData.notes,
        updated_at: new Date().toISOString()
      })
      .eq('id', orderId)
      .select()
      .single()

    if (error) throw error
    return this._transformOrder(data)
  }

  /**
   * Create new delivery job (creates new order with delivery tracking)
   */
  async createJob(storeId, jobData) {
    try {
      console.log('🚀 Creating delivery job with storeId:', storeId)
      
      // Validate storeId
      if (!storeId) {
        throw new Error('Store ID is required to create a delivery job.')
      }
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      console.log('👤 Current user:', user?.id)
      
      // Try to get store data with proper ID/slug handling
      let storeData = null
      let actualStoreId = storeId
      
      // First try to get store by ID
      const { data: storeById, error: idError } = await supabase
        .from('stores')
        .select('id, owner_id, slug')
        .eq('id', storeId)
        .maybeSingle()
      
      if (storeById) {
        storeData = storeById
        actualStoreId = storeById.id
      } else {
        // If not found by ID, try by slug (publicId)
        const { data: storeBySlug, error: slugError } = await supabase
          .from('stores')
          .select('id, owner_id, slug')
          .eq('slug', storeId)
          .maybeSingle()
        
        if (storeBySlug) {
          storeData = storeBySlug
          actualStoreId = storeBySlug.id
        }
      }
      
      console.log('🏪 Store data found:', storeData)
      
      // Determine owner ID with multiple fallbacks
      // Priority: jobData._store_owner_id > storeData.owner_id > user.id
      let ownerId = jobData._store_owner_id || storeData?.owner_id || user?.id
      
      if (!ownerId) {
        console.error('❌ Cannot determine owner ID. Store data:', storeData, 'User:', user, 'JobData owner:', jobData._store_owner_id)
        throw new Error('Cannot determine owner ID. Store not found or you are not logged in. Please log in to your store account.')
      }
      
      console.log('✅ Using owner ID:', ownerId, 'and store ID:', actualStoreId)

      const insertData = {
        owner_id: ownerId,
        store_id: actualStoreId,
        total: parseFloat(jobData.delivery_fee) || 0,
        currency: 'ZAR',
        status: 'pending',
        items: jobData.items || [],
        metadata: {
          customer_name: jobData.customer_name,
          customer_phone: jobData.customer_phone,
          customer_email: jobData.customer_email || '',
          shipping_address: jobData.delivery_address
        }
      }
      
      console.log('📦 Inserting order data:', { ...insertData, owner_id: '***' })

      // Only add delivery fields if they exist in the schema
      const checkColumns = await supabase
        .from('orders')
        .select('delivery_status')
        .limit(1)

      if (!checkColumns.error) {
        // Delivery columns exist, add them
        insertData.delivery_status = 'pending'
        insertData.delivery_pickup_address = jobData.pickup_address
        insertData.delivery_distance_km = parseFloat(jobData.distance_km) || 0
        insertData.delivery_estimated_time = parseInt(jobData.estimated_time) || 30
        insertData.delivery_fee = parseFloat(jobData.delivery_fee) || 0
        insertData.delivery_notes = jobData.notes || ''
      }

      const { data, error } = await supabase
        .from('orders')
        .insert(insertData)
        .select()
        .single()

      if (error) {
        console.error('Supabase error:', error)
        throw error
      }

      return this._transformOrder(data)
    } catch (err) {
      console.error('Create job error:', err)
      throw new Error(err.message || 'Failed to create delivery job')
    }
  }

  /**
   * Update delivery job
   */
  async updateJob(storeId, jobId, updates) {
    const updateData = {
      delivery_pickup_address: updates.pickup_address,
      delivery_notes: updates.notes,
      delivery_fee: updates.delivery_fee,
      updated_at: new Date().toISOString()
    }

    // Update metadata with customer info
    const { data: existingOrder } = await supabase
      .from('orders')
      .select('metadata')
      .eq('id', jobId)
      .single()

    const metadata = existingOrder?.metadata || {}
    updateData.metadata = {
      ...metadata,
      customer_name: updates.customer_name,
      customer_phone: updates.customer_phone,
      shipping_address: updates.delivery_address
    }

    const { data, error } = await supabase
      .from('orders')
      .update(updateData)
      .eq('id', jobId)
      .eq('store_id', storeId)
      .select()
      .single()

    if (error) throw error
    return this._transformOrder(data)
  }

  /**
   * Cancel delivery job
   */
  async cancelJob(storeId, jobId, reason) {
    const { data, error } = await supabase
      .from('orders')
      .update({
        delivery_status: 'cancelled',
        status: 'cancelled',
        delivery_notes: reason || 'Cancelled',
        updated_at: new Date().toISOString()
      })
      .eq('id', jobId)
      .eq('store_id', storeId)
      .select()
      .single()

    if (error) throw error
    return this._transformOrder(data)
  }

  /**
   * Assign job to contractor
   */
  async assignJob(storeId, jobId, contractorId) {
    // For simplified version, we just update the contractor info
    // In full version, this would link to contractor table
    return this.assignContractor(jobId, {
      name: 'Contractor',
      phone: '+27 00 000 0000',
      type: 'bike'
    })
  }

  /**
   * Get tracking history (stub for compatibility)
   */
  async getTrackingHistory(storeId, jobId) {
    return { events: [] }
  }

  /**
   * Get realtime analytics (compatibility wrapper)
   */
  async getRealtimeAnalytics(storeId) {
    const analytics = await this.getAnalytics(storeId)
    return { analytics }
  }

  /**
   * Connect to realtime updates (compatibility wrapper)
   */
  connectToUpdates(storeId, callback) {
    return this.subscribeToDeliveryUpdates(storeId, callback)
  }

  /**
   * Disconnect from updates (compatibility wrapper)
   */
  disconnectFromUpdates(storeId) {
    // Will be handled by subscription cleanup
  }

  /**
   * CONTRACTOR MANAGEMENT
   */

  /**
   * Get all contractors
   */
  async getContractors() {
    const { data, error } = await supabase
      .from('delivery_contractors')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  }

  /**
   * Get all delivery providers
   */
  async getDeliveryProviders() {
    const { data, error } = await supabase
      .from('delivery_providers')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  }

  /**
   * Get approved contractors only (for job assignment)
   */
  async getApprovedContractors() {
    const { data, error } = await supabase
      .from('delivery_contractors')
      .select('*')
      .eq('status', 'approved')
      .order('name', { ascending: true })

    if (error) throw error
    return data || []
  }

  /**
   * Create new contractor
   */
  async createContractor(contractorData) {
    const { data, error } = await supabase
      .from('delivery_contractors')
      .insert({
        name: contractorData.name,
        email: contractorData.email,
        phone: contractorData.phone,
        vehicle_type: contractorData.type,
        status: contractorData.status || 'pending',
        rating: 0,
        completed_jobs: 0,
        active_jobs: 0
      })
      .select()
      .single()

    if (error) throw error
    return data
  }

  /**
   * Update contractor
   */
  async updateContractor(contractorId, updates) {
    const { data, error } = await supabase
      .from('delivery_contractors')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', contractorId)
      .select()
      .single()

    if (error) throw error
    return data
  }

  /**
   * Approve contractor
   */
  async approveContractor(contractorId) {
    return this.updateContractor(contractorId, { status: 'approved' })
  }

  /**
   * Reject contractor
   */
  async rejectContractor(contractorId) {
    return this.updateContractor(contractorId, { status: 'rejected' })
  }

  /**
   * Suspend contractor
   */
  async suspendContractor(contractorId) {
    return this.updateContractor(contractorId, { status: 'suspended' })
  }

  /**
   * Delete contractor
   */
  async deleteContractor(contractorId) {
    const { error } = await supabase
      .from('delivery_contractors')
      .delete()
      .eq('id', contractorId)

    if (error) throw error
    return true
  }

  /**
   * Assign contractor to delivery
   */
  async assignContractor(jobId, contractorData) {
    const { data, error } = await supabase
      .from('orders')
      .update({
        delivery_status: 'assigned',
        delivery_contractor_name: contractorData.name,
        delivery_contractor_phone: contractorData.phone,
        delivery_contractor_type: contractorData.type,
        delivery_assigned_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', jobId)
      .select()
      .single()

    if (error) throw error
    return this._transformOrder(data)
  }

  /**
   * Update delivery status
   */
  async updateStatus(jobId, status, location = null) {
    const updates = {
      delivery_status: status,
      updated_at: new Date().toISOString()
    }

    if (status === 'picked_up') {
      updates.delivery_picked_up_at = new Date().toISOString()
    } else if (status === 'delivered') {
      updates.delivery_completed_at = new Date().toISOString()
      updates.delivered_at = new Date().toISOString() // Also update main order delivered_at
    }

    if (location) {
      updates.delivery_current_location = location
    }

    const { data, error } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', jobId)
      .select()
      .single()

    if (error) throw error
    return this._transformOrder(data)
  }

  /**
   * Update contractor location
   */
  async updateLocation(jobId, location) {
    const { data, error } = await supabase
      .from('orders')
      .update({
        delivery_current_location: location,
        updated_at: new Date().toISOString()
      })
      .eq('id', jobId)
      .select()
      .single()

    if (error) throw error
    return this._transformOrder(data)
  }

  /**
   * Calculate delivery pricing
   */
  calculatePrice(distanceKm, deliveryType = 'standard') {
    const baseFee = 25
    const perKmRate = 8.50

    let price = baseFee + (distanceKm * perKmRate)

    if (deliveryType === 'express') {
      price *= 1.5
    } else if (deliveryType === 'same-day') {
      price *= 1.3
    }

    return Math.round(price * 100) / 100
  }

  /**
   * Calculate distance between two points (simple approximation)
   */
  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371 // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
    return R * c
  }

  /**
   * Real-time updates using Supabase Realtime
   */
  subscribeToDeliveryUpdates(storeId) {
    console.log('📡 Setting up Supabase realtime subscription for store:', storeId)
    
    const channel = supabase.channel(`delivery-updates-${storeId}`)
    
    // Subscribe to orders table changes
    channel
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
          filter: `store_id=eq.${storeId}`
        },
        (payload) => {
          console.log('📡 INSERT event received:', payload)
          if (payload.new?.delivery_status) {
            this._notifyCallbacks(storeId, 'job_created', payload.new)
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `store_id=eq.${storeId}`
        },
        (payload) => {
          console.log('📡 UPDATE event received:', payload)
          if (payload.new?.delivery_status) {
            // Determine specific event type based on status changes
            const oldStatus = payload.old?.delivery_status
            const newStatus = payload.new?.delivery_status
            
            let eventType = 'job_updated'
            if (oldStatus === 'pending' && newStatus === 'assigned') {
              eventType = 'job_assigned'
            } else if (newStatus === 'cancelled') {
              eventType = 'job_cancelled'
            } else if (payload.new.delivery_current_location !== payload.old?.delivery_current_location) {
              eventType = 'job_location_update'
            }
            
            this._notifyCallbacks(storeId, eventType, payload.new)
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'orders',
          filter: `store_id=eq.${storeId}`
        },
        (payload) => {
          console.log('📡 DELETE event received:', payload)
          this._notifyCallbacks(storeId, 'job_deleted', { jobId: payload.old.id })
        }
      )
      .subscribe((status) => {
        console.log('📡 Subscription status:', status)
        if (status === 'SUBSCRIBED') {
          console.log('✅ Successfully subscribed to delivery updates')
          // Notify callbacks about successful connection
          this._notifyCallbacks(storeId, 'connection_status', { connected: true })
        } else if (status === 'CHANNEL_ERROR') {
          console.error('❌ Error subscribing to delivery updates')
          this._notifyCallbacks(storeId, 'connection_status', { connected: false, error: true })
        } else if (status === 'TIMED_OUT') {
          console.error('⏱️ Subscription timed out')
          this._notifyCallbacks(storeId, 'connection_status', { connected: false, timeout: true })
        }
      })
    
    // Store the subscription
    this.subscriptions.set(storeId, channel)
    
    return channel
  }
  
  /**
   * Notify all callbacks for a store
   */
  _notifyCallbacks(storeId, eventType, data) {
    const callbacks = this.callbacks.get(storeId)
    if (callbacks && callbacks.size > 0) {
      const transformedData = this._transformOrder(data)
      callbacks.forEach(callback => {
        try {
          // Call with (eventType, data) signature that DeliveryHub expects
          callback(eventType, transformedData || data)
        } catch (err) {
          console.error('Error in realtime callback:', err)
        }
      })
    }
  }

  /**
   * Unsubscribe from updates
   */
  unsubscribe(subscription) {
    if (subscription) {
      supabase.removeChannel(subscription)
    }
  }

  /**
   * Helper: Transform order to delivery job format
   */
  _transformOrder(order) {
    if (!order) return null

    const metadata = order.metadata || {}
    
    return {
      id: order.id,
      jobNumber: order.order_number,
      customerName: metadata.customer_name || 'N/A',
      customerPhone: metadata.customer_phone || 'N/A',
      customerEmail: metadata.customer_email || '',
      pickupAddress: order.delivery_pickup_address || 'Store Location',
      deliveryAddress: metadata.shipping_address || order.shipping_address || 'N/A',
      status: order.delivery_status || 'not_started',
      priority: order.total > 1000 ? 'high' : 'normal',
      distanceKm: order.delivery_distance_km,
      estimatedTime: order.delivery_estimated_time,
      deliveryFee: order.delivery_fee,
      contractorName: order.delivery_contractor_name,
      contractorPhone: order.delivery_contractor_phone,
      contractorType: order.delivery_contractor_type,
      currentLocation: order.delivery_current_location,
      createdAt: order.created_at,
      assignedAt: order.delivery_assigned_at,
      pickedUpAt: order.delivery_picked_up_at,
      deliveredAt: order.delivery_completed_at,
      notes: order.delivery_notes,
      orderTotal: order.total,
      items: order.items || []
    }
  }

  _transformOrders(orders) {
    return orders.map(order => this._transformOrder(order))
  }
}

export default new DeliveryService()
