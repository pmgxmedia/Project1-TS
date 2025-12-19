// Delivery Service - Frontend API Client for Delivery Hub
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/delivery';

class DeliveryService {
  constructor() {
    this.sseConnections = new Map(); // storeId -> EventSource
    this.listeners = new Map(); // storeId -> Set of callback functions
  }

  // ============================================
  // SSE REAL-TIME UPDATES
  // ============================================

  /**
   * Connect to SSE stream for real-time updates
   * @param {string} storeId - Store ID
   * @param {function} onUpdate - Callback for updates (eventType, data)
   */
  connectToUpdates(storeId, onUpdate) {
    // Don't create duplicate connections
    if (this.sseConnections.has(storeId)) {
      this.addListener(storeId, onUpdate);
      return;
    }

    const eventSource = new EventSource(`${API_BASE_URL}/stream/${storeId}`);

    // Handle connection
    eventSource.addEventListener('connected', (event) => {
      console.log('📡 Connected to delivery updates:', JSON.parse(event.data));
    });

    // Handle all update events
    const eventTypes = [
      'job_created', 'job_updated', 'job_assigned', 'job_cancelled', 'job_deleted',
      'job_location_update', 'contractor_created', 'contractor_updated', 
      'contractor_deleted', 'contractor_location_update', 'rating_created'
    ];

    eventTypes.forEach(eventType => {
      eventSource.addEventListener(eventType, (event) => {
        const data = JSON.parse(event.data);
        console.log(`📡 Received ${eventType}:`, data);
        
        // Notify all listeners
        const listeners = this.listeners.get(storeId);
        if (listeners) {
          listeners.forEach(callback => callback(eventType, data));
        }
      });
    });

    // Handle errors
    eventSource.onerror = (error) => {
      console.error('📡 SSE error:', error);
      // Reconnect after 5 seconds
      setTimeout(() => {
        if (this.sseConnections.get(storeId) === eventSource) {
          console.log('📡 Reconnecting SSE...');
          this.disconnectFromUpdates(storeId);
          this.connectToUpdates(storeId, onUpdate);
        }
      }, 5000);
    };

    this.sseConnections.set(storeId, eventSource);
    this.addListener(storeId, onUpdate);
  }

  /**
   * Add listener to existing connection
   */
  addListener(storeId, callback) {
    if (!this.listeners.has(storeId)) {
      this.listeners.set(storeId, new Set());
    }
    this.listeners.get(storeId).add(callback);
  }

  /**
   * Remove listener
   */
  removeListener(storeId, callback) {
    const listeners = this.listeners.get(storeId);
    if (listeners) {
      listeners.delete(callback);
      if (listeners.size === 0) {
        this.disconnectFromUpdates(storeId);
      }
    }
  }

  /**
   * Disconnect from SSE stream
   */
  disconnectFromUpdates(storeId) {
    const eventSource = this.sseConnections.get(storeId);
    if (eventSource) {
      eventSource.close();
      this.sseConnections.delete(storeId);
    }
    this.listeners.delete(storeId);
  }

  // ============================================
  // CONTRACTORS API
  // ============================================

  async getContractors(storeId, filters = {}) {
    const params = new URLSearchParams(filters);
    const response = await fetch(`${API_BASE_URL}/contractors/${storeId}?${params}`);
    if (!response.ok) throw new Error('Failed to fetch contractors');
    return response.json();
  }

  async getContractor(storeId, contractorId) {
    const response = await fetch(`${API_BASE_URL}/contractors/${storeId}/${contractorId}`);
    if (!response.ok) throw new Error('Failed to fetch contractor');
    return response.json();
  }

  async createContractor(storeId, contractorData) {
    const response = await fetch(`${API_BASE_URL}/contractors/${storeId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contractorData)
    });
    if (!response.ok) throw new Error('Failed to create contractor');
    return response.json();
  }

  async updateContractor(storeId, contractorId, updates) {
    const response = await fetch(`${API_BASE_URL}/contractors/${storeId}/${contractorId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (!response.ok) throw new Error('Failed to update contractor');
    return response.json();
  }

  async updateContractorLocation(storeId, contractorId, lat, lng) {
    const response = await fetch(`${API_BASE_URL}/contractors/${storeId}/${contractorId}/location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lat, lng })
    });
    if (!response.ok) throw new Error('Failed to update contractor location');
    return response.json();
  }

  async deleteContractor(storeId, contractorId) {
    const response = await fetch(`${API_BASE_URL}/contractors/${storeId}/${contractorId}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete contractor');
    return response.json();
  }

  // ============================================
  // JOBS API
  // ============================================

  async getJobs(storeId, filters = {}) {
    const params = new URLSearchParams(filters);
    const response = await fetch(`${API_BASE_URL}/jobs/${storeId}?${params}`);
    if (!response.ok) throw new Error('Failed to fetch jobs');
    return response.json();
  }

  async getJob(storeId, jobId) {
    const response = await fetch(`${API_BASE_URL}/jobs/${storeId}/${jobId}`);
    if (!response.ok) throw new Error('Failed to fetch job');
    return response.json();
  }

  async createJob(storeId, jobData) {
    const response = await fetch(`${API_BASE_URL}/jobs/${storeId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jobData)
    });
    if (!response.ok) throw new Error('Failed to create job');
    return response.json();
  }

  async updateJob(storeId, jobId, updates) {
    const response = await fetch(`${API_BASE_URL}/jobs/${storeId}/${jobId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (!response.ok) throw new Error('Failed to update job');
    return response.json();
  }

  async assignJob(storeId, jobId, contractorId) {
    const response = await fetch(`${API_BASE_URL}/jobs/${storeId}/${jobId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contractorId })
    });
    if (!response.ok) throw new Error('Failed to assign job');
    return response.json();
  }

  async updateJobLocation(storeId, jobId, contractorId, lat, lng) {
    const response = await fetch(`${API_BASE_URL}/jobs/${storeId}/${jobId}/location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contractorId, lat, lng })
    });
    if (!response.ok) throw new Error('Failed to update job location');
    return response.json();
  }

  async cancelJob(storeId, jobId, reason) {
    const response = await fetch(`${API_BASE_URL}/jobs/${storeId}/${jobId}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason })
    });
    if (!response.ok) throw new Error('Failed to cancel job');
    return response.json();
  }

  async deleteJob(storeId, jobId) {
    const response = await fetch(`${API_BASE_URL}/jobs/${storeId}/${jobId}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete job');
    return response.json();
  }

  // ============================================
  // TRACKING API
  // ============================================

  async getTrackingHistory(storeId, jobId) {
    const response = await fetch(`${API_BASE_URL}/tracking/${storeId}/${jobId}`);
    if (!response.ok) throw new Error('Failed to fetch tracking history');
    return response.json();
  }

  // ============================================
  // ANALYTICS API
  // ============================================

  async getRealtimeAnalytics(storeId) {
    const response = await fetch(`${API_BASE_URL}/analytics/${storeId}/realtime`);
    if (!response.ok) throw new Error('Failed to fetch realtime analytics');
    return response.json();
  }

  async getHistoricalAnalytics(storeId, days = 7) {
    const response = await fetch(`${API_BASE_URL}/analytics/${storeId}/history?days=${days}`);
    if (!response.ok) throw new Error('Failed to fetch historical analytics');
    return response.json();
  }

  async getContractorPerformance(storeId) {
    const response = await fetch(`${API_BASE_URL}/analytics/${storeId}/contractors`);
    if (!response.ok) throw new Error('Failed to fetch contractor performance');
    return response.json();
  }

  // ============================================
  // RATINGS API
  // ============================================

  async getContractorRatings(storeId, contractorId) {
    const response = await fetch(`${API_BASE_URL}/ratings/${storeId}/contractor/${contractorId}`);
    if (!response.ok) throw new Error('Failed to fetch ratings');
    return response.json();
  }

  async createRating(storeId, ratingData) {
    const response = await fetch(`${API_BASE_URL}/ratings/${storeId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ratingData)
    });
    if (!response.ok) throw new Error('Failed to create rating');
    return response.json();
  }

  // ============================================
  // ZONES API
  // ============================================

  async getZones(storeId) {
    const response = await fetch(`${API_BASE_URL}/zones/${storeId}`);
    if (!response.ok) throw new Error('Failed to fetch zones');
    return response.json();
  }

  async createZone(storeId, zoneData) {
    const response = await fetch(`${API_BASE_URL}/zones/${storeId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(zoneData)
    });
    if (!response.ok) throw new Error('Failed to create zone');
    return response.json();
  }

  async updateZone(storeId, zoneId, updates) {
    const response = await fetch(`${API_BASE_URL}/zones/${storeId}/${zoneId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    if (!response.ok) throw new Error('Failed to update zone');
    return response.json();
  }

  async deleteZone(storeId, zoneId) {
    const response = await fetch(`${API_BASE_URL}/zones/${storeId}/${zoneId}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error('Failed to delete zone');
    return response.json();
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLng = this.toRad(lng2 - lng1);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  toRad(degrees) {
    return degrees * (Math.PI / 180);
  }

  /**
   * Estimate delivery time based on distance and vehicle type
   */
  estimateDeliveryTime(distanceKm, vehicleType = 'motorcycle') {
    const speeds = {
      foot: 5,        // 5 km/h
      bike: 15,       // 15 km/h
      motorcycle: 30, // 30 km/h
      car: 40,        // 40 km/h
      van: 35,        // 35 km/h
      truck: 30       // 30 km/h
    };
    
    const speed = speeds[vehicleType] || speeds.motorcycle;
    const timeHours = distanceKm / speed;
    const timeMinutes = Math.ceil(timeHours * 60);
    
    // Add 10 minutes for pickup/delivery
    return timeMinutes + 10;
  }

  /**
   * Calculate delivery price based on distance
   */
  calculateDeliveryPrice(distanceKm, basePrice = 5, perKmPrice = 2) {
    return basePrice + (distanceKm * perKmPrice);
  }

  /**
   * Format job number
   */
  formatJobNumber(number) {
    const date = new Date().toISOString().split('T')[0].replace(/-/g, '');
    return `DJ-${date}-${String(number).padStart(4, '0')}`;
  }

  /**
   * Get status color
   */
  getStatusColor(status) {
    const colors = {
      pending: '#f59e0b',
      assigned: '#3b82f6',
      accepted: '#10b981',
      pickup_started: '#6366f1',
      picked_up: '#8b5cf6',
      in_transit: '#06b6d4',
      arrived: '#14b8a6',
      delivered: '#22c55e',
      failed: '#ef4444',
      cancelled: '#6b7280'
    };
    return colors[status] || '#6b7280';
  }

  /**
   * Get contractor status color
   */
  getContractorStatusColor(status) {
    const colors = {
      available: '#22c55e',
      busy: '#f59e0b',
      offline: '#6b7280',
      inactive: '#ef4444'
    };
    return colors[status] || '#6b7280';
  }
}

// Export singleton instance
export const deliveryService = new DeliveryService();
export default deliveryService;
