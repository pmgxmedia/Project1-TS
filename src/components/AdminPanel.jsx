import { useState, useEffect } from 'react'
import { fetchInvitations, createInvitation, deleteInvitation as apiDeleteInvitation, updateStore as apiUpdateStore, deleteStore as apiDeleteStore, createStore as apiCreateStore } from '../lib/api'
import deliveryService from '../services/deliveryServiceSimple'
import './AdminPanel.css'

function ModernDialog({ show, type, title, message, onConfirm, onCancel }) {
  if (!show) return null
  
  const isConfirm = type === 'confirm'
  const isSuccess = type === 'success'
  
  const icons = {
    alert: '⚠️',
    confirm: '❓',
    success: '✅',
    error: '❌',
    info: 'ℹ️'
  }
  
  return (
    <div className="modal-backdrop" style={{ zIndex: 4000 }}>
      <div className="modal" style={{ maxWidth: '28rem', padding: 0, overflow: 'hidden' }}>
        <div style={{ 
          padding: '1.5rem', 
          background: isSuccess ? 'linear-gradient(135deg, #10b981, #059669)' : isConfirm ? 'linear-gradient(135deg, #3b82f6, #2563eb)' : 'linear-gradient(135deg, #f59e0b, #d97706)',
          color: 'white',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>{icons[type] || icons.info}</div>
          <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '700' }}>{title}</h3>
        </div>
        <div style={{ padding: '1.5rem' }}>
          <p style={{ margin: 0, color: 'var(--text-strong)', fontSize: '0.95rem', lineHeight: '1.6', textAlign: 'center', whiteSpace: 'pre-line' }}>{message}</p>
        </div>
        <div style={{ 
          padding: '1rem 1.5rem', 
          background: 'var(--bg)', 
          display: 'flex', 
          gap: '0.75rem',
          justifyContent: isConfirm ? 'space-between' : 'center'
        }}>
          {isConfirm && (
            <button 
              onClick={onCancel}
              style={{
                flex: 1,
                padding: '0.75rem 1.5rem',
                background: 'var(--surface)',
                border: '1px solid var(--border)',
                borderRadius: '0.5rem',
                color: 'var(--text-strong)',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => e.target.style.background = 'var(--bg)'}
              onMouseOut={(e) => e.target.style.background = 'var(--surface)'}
            >
              Cancel
            </button>
          )}
          <button 
            onClick={onConfirm}
            style={{
              flex: isConfirm ? 1 : 'initial',
              padding: '0.75rem 1.5rem',
              background: isSuccess ? 'linear-gradient(135deg, #10b981, #059669)' : isConfirm ? 'linear-gradient(135deg, #3b82f6, #2563eb)' : 'linear-gradient(135deg, #f59e0b, #d97706)',
              border: 'none',
              borderRadius: '0.5rem',
              color: 'white',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.2s',
              minWidth: isConfirm ? 'auto' : '8rem'
            }}
            onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
            onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
          >
            {isConfirm ? 'Confirm' : 'OK'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function AdminPanel({ open, onClose, stores: initialStores = [], onStoresUpdate, onAccessManagement }) {
  const [stores, setStores] = useState(initialStores)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [activeTab, setActiveTab] = useState('stores') // 'stores' or 'delivery'
  const [showAddForm, setShowAddForm] = useState(false)
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [generatedToken, setGeneratedToken] = useState(null)
  const [invitations, setInvitations] = useState([])
  const [deliveryContractors, setDeliveryContractors] = useState([])
  const [pendingProviders, setPendingProviders] = useState([])
  const [showAddContractor, setShowAddContractor] = useState(false)
  const [newContractor, setNewContractor] = useState({ 
    name: '', 
    email: '', 
    phone: '', 
    type: 'bike',
    status: 'pending' 
  })
  const [newStore, setNewStore] = useState({ name: '', publicId: '', owner: '', email: '' })
  const [showDialog, setShowDialog] = useState(false)
  const [dialogConfig, setDialogConfig] = useState({ type: 'alert', title: '', message: '', onConfirm: null, onCancel: null })

  // Helper functions for modern dialogs
  const showAlert = (title, message, type = 'info') => {
    setDialogConfig({
      type,
      title,
      message,
      onConfirm: () => setShowDialog(false),
      onCancel: null
    })
    setShowDialog(true)
  }

  const showConfirm = (title, message) => {
    return new Promise((resolve) => {
      setDialogConfig({
        type: 'confirm',
        title,
        message,
        onConfirm: () => {
          setShowDialog(false)
          resolve(true)
        },
        onCancel: () => {
          setShowDialog(false)
          resolve(false)
        }
      })
      setShowDialog(true)
    })
  }

  // Sync with parent stores prop
  useEffect(() => {
    setStores(initialStores)
  }, [initialStores])

  // Load contractors and pending providers from database
  useEffect(() => {
    if (open && activeTab === 'delivery') {
      loadContractors()
      loadPendingProviders()
    }
  }, [open, activeTab])

  const loadPendingProviders = async () => {
    try {
      const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;
      const response = await fetch(`${API_BASE}/service-delivery/admin/providers/pending`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch pending providers');
      }
      
      const data = await response.json();
      setPendingProviders(data.providers || []);
    } catch (err) {
      console.error('Error loading pending providers:', err);
      setPendingProviders([]);
    }
  }

  const loadContractors = async () => {
    try {
      // Load service providers from the new system
      const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;
      const response = await fetch(`${API_BASE}/service-delivery/admin/providers/all`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch providers');
      }
      
      const data = await response.json();
      const providers = data.providers || [];
      
      // Transform to contractor format for display
      const contractors = providers
        .map(p => ({
          id: p.id,
          name: p.name,
          email: p.email,
          phone: p.phone,
          type: p.vehicle_type || 'motorcycle',
          status: p.approval_status || 'pending', // Use approval_status for filtering
          rating: p.rating || 0,
          completedJobs: p.total_deliveries || 0,
          created: new Date(p.created_at).toLocaleDateString()
        }));
      
      setDeliveryContractors(contractors);
    } catch (err) {
      console.error('Error loading contractors:', err);
      // Fallback to old system if available
      try {
        const contractors = await deliveryService.getContractors()
        setDeliveryContractors(contractors.map(c => ({
          id: c.id,
          name: c.name,
          email: c.email,
          phone: c.phone,
          type: c.vehicle_type || 'motorcycle',
          status: c.status || 'active',
          rating: parseFloat(c.rating) || 0,
          completedJobs: c.completed_jobs || 0,
          created: new Date(c.created_at).toISOString().split('T')[0]
        })))
      } catch (fallbackErr) {
        console.error('Failed to load contractors from fallback:', fallbackErr)
        setDeliveryContractors([])
      }
    }
  }

  // Fetch invitations from backend when modal opened the first time
  useEffect(() => {
    if (showInviteModal && invitations.length === 0) {
      (async () => {
        try {
          const list = await fetchInvitations()
          setInvitations(list.map(inv => ({
            id: inv.id,
            token: inv.token,
            email: inv.email,
            name: inv.name,
            status: inv.status || 'Pending',
            createdAt: inv.created_at,
            expiresAt: inv.expires_at,
            inviteUrl: inv.invite_url
          })))
        } catch (e) {
          console.warn('Could not load invitations:', e.message)
        }
      })()
    }
  }, [showInviteModal, invitations.length])

  const generateInviteToken = () => {
    const timestamp = Date.now()
    const random = Math.random().toString(36).substring(2, 15)
    return `TS-${timestamp}-${random}`.toUpperCase()
  }

  const handleSendInvite = async (e) => {
    e.preventDefault()
    try {
      const created = await createInvitation({ email: inviteEmail, name: inviteName })
      const invitation = {
        id: created.id,
        token: created.token,
        email: created.email,
        name: created.name,
        status: created.status || 'Pending',
        createdAt: created.created_at,
        expiresAt: created.expires_at,
        inviteUrl: created.invite_url
      }
      setInvitations(prev => [invitation, ...prev])
      setGeneratedToken(invitation)
    } catch (err) {
      console.warn('Backend invitation failed, using local fallback:', err.message)
      const token = generateInviteToken()
      const invitation = {
        id: token,
        token,
        email: inviteEmail,
        name: inviteName,
        status: 'Pending',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        inviteUrl: `${window.location.origin}?invite=${token}`
      }
      setInvitations(prev => [invitation, ...prev])
      setGeneratedToken(invitation)
    }
    setInviteEmail('')
    setInviteName('')
  }

  const handleCopyInvite = (inviteUrl) => {
    navigator.clipboard.writeText(inviteUrl)
    showAlert('Link Copied! 📋', 'Invitation link copied to clipboard!', 'success')
  }

  const handleDeleteInvite = async (id) => {
    const confirmed = await showConfirm('Delete Invitation?', 'Are you sure you want to delete this invitation?')
    if (confirmed) {
      try { await apiDeleteInvitation(id) } catch (e) { console.warn('Delete failed backend, removing locally:', e.message) }
      setInvitations(prev => prev.filter(inv => inv.id !== id))
    }
  }

  const updateStores = (updatedStores) => {
    setStores(updatedStores)
    if (onStoresUpdate) {
      onStoresUpdate(updatedStores)
    }
  }

  const filtered = stores.filter(s => {
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.publicId.includes(search.toLowerCase()) || s.owner.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === 'all' || s.status.toLowerCase() === filter.toLowerCase()
    return matchSearch && matchFilter
  })

  async function handleDelete(id) {
    const confirmed = await showConfirm(
      'Delete Store?',
      `Are you sure you want to delete this store?

This action cannot be undone.`
    )
    if (confirmed) {
      try { await apiDeleteStore(id) } catch (e) { console.warn('Backend delete failed, removing locally:', e.message) }
      updateStores(stores.filter(s => s.id !== id))
    }
  }

  function handleAccessManagement(store) {
    if (onAccessManagement) {
      onAccessManagement(store)
    }
  }

  async function handleToggleStatus(id) {
    const target = stores.find(s => s.id === id)
    if (!target) return
    const nextStatus = target.status === 'Active' ? 'Suspended' : 'Active'
    try { await apiUpdateStore(id, { status: nextStatus }) } catch (e) { console.warn('Backend update failed, updating locally:', e.message) }
    updateStores(stores.map(s => s.id === id ? { ...s, status: nextStatus } : s))
  }

  async function handleAddStore(e) {
    e.preventDefault()
    console.log('📝 Admin adding store:', newStore)
    
    const newStorePayload = {
      name: newStore.name,
      slug: newStore.publicId,
      description: '',
      logo: null,
      owner: newStore.owner,
      email: newStore.email,
      settings: {},
      status: 'Active'
    }
    
    console.log('📤 Sending to backend:', newStorePayload)
    let createdStore
    try {
      const result = await apiCreateStore(newStorePayload)
      console.log('✅ Backend response:', result)
      createdStore = {
        id: result.id || `store-${String(stores.length + 1).padStart(3, '0')}`,
        name: result.name,
        publicId: result.slug || newStore.publicId,
        owner: newStore.owner,
        email: newStore.email,
        created: (result.created_at || new Date().toISOString()).split('T')[0],
        status: 'Active'
      }
    } catch (e) {
      console.error('❌ Backend create failed:', e.message)
      console.warn('Backend create failed, using local fallback:', e.message)
      createdStore = {
        id: `store-${String(stores.length + 1).padStart(3, '0')}`,
        name: newStore.name,
        publicId: newStore.publicId,
        owner: newStore.owner,
        email: newStore.email,
        created: new Date().toISOString().split('T')[0],
        status: 'Active'
      }
    }
    
    console.log('💾 Adding to local state:', createdStore)
    updateStores([...stores, createdStore])
    setNewStore({ name: '', publicId: '', owner: '', email: '' })
    setShowAddForm(false)
  }

  // Delivery Contractor Management Functions
  const handleAddContractor = async (e) => {
    e.preventDefault()
    try {
      const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;
      const response = await fetch(`${API_BASE}/service-delivery/admin/providers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newContractor.name,
          email: newContractor.email,
          phone: newContractor.phone,
          vehicle_type: newContractor.type
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to add contractor');
      }
      
      const data = await response.json();
      await loadContractors() // Reload from database
      await loadPendingProviders()
      setNewContractor({ name: '', email: '', phone: '', type: 'bike', status: 'pending' })
      setShowAddContractor(false)
      showAlert('Contractor Added', `${data.provider.name} has been added to the delivery network and is now active.`, 'success')
    } catch (err) {
      showAlert('Error', `Failed to add contractor: ${err.message}`, 'error')
    }
  }

  const handleApproveContractor = async (id) => {
    const contractor = deliveryContractors.find(c => c.id === id)
    const confirmed = await showConfirm(
      'Approve Contractor',
      `Approve ${contractor?.name} to start accepting deliveries?`
    )
    if (confirmed) {
      try {
        const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;
        const response = await fetch(`${API_BASE}/service-delivery/admin/providers/${id}/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        
        if (!response.ok) {
          throw new Error('Failed to approve contractor');
        }
        
        await loadContractors() // Reload to get updated data
        await loadPendingProviders() // Also refresh pending list
        showAlert('Contractor Approved', `${contractor?.name} has been approved and can now accept deliveries.`, 'success')
      } catch (err) {
        showAlert('Error', `Failed to approve contractor: ${err.message}`, 'error')
      }
    }
  }

  const handleRejectContractor = async (id) => {
    const contractor = deliveryContractors.find(c => c.id === id)
    const confirmed = await showConfirm(
      'Reject Contractor',
      `Are you sure you want to reject ${contractor?.name}? This action can be reversed later.`
    )
    if (confirmed) {
      try {
        const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;
        const response = await fetch(`${API_BASE}/service-delivery/admin/providers/${id}/reject`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: 'Admin review' })
        });
        
        if (!response.ok) {
          throw new Error('Failed to reject contractor');
        }
        
        await loadContractors()
        await loadPendingProviders() // Also refresh pending list
        showAlert('Contractor Rejected', `${contractor?.name} has been rejected.`, 'info')
      } catch (err) {
        showAlert('Error', `Failed to reject contractor: ${err.message}`, 'error')
      }
    }
  }

  const handleSendContractorInvite = (contractor) => {
    const inviteLink = `${window.location.origin}/delivery/join?id=${contractor.id}`
    navigator.clipboard.writeText(inviteLink)
    showAlert('Invite Link Copied', `Invitation link for ${contractor.name} has been copied to clipboard.`, 'success')
  }

  const handleSuspendContractor = async (id) => {
    const contractor = deliveryContractors.find(c => c.id === id)
    const confirmed = await showConfirm(
      'Suspend Contractor',
      `Suspend ${contractor?.name}? They will not be able to accept new deliveries.`
    )
    if (confirmed) {
      try {
        const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;
        const response = await fetch(`${API_BASE}/service-delivery/admin/providers/${id}/suspend`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        
        if (!response.ok) {
          throw new Error('Failed to suspend contractor');
        }
        
        await loadContractors()
        await loadPendingProviders()
        showAlert('Contractor Suspended', `${contractor?.name} has been suspended.`, 'info')
      } catch (err) {
        showAlert('Error', `Failed to suspend contractor: ${err.message}`, 'error')
      }
    }
  }

  const handleDeleteContractor = async (id) => {
    const contractor = deliveryContractors.find(c => c.id === id)
    const confirmed = await showConfirm(
      'Delete Contractor',
      `Permanently delete ${contractor?.name}? This action cannot be undone.`
    )
    if (confirmed) {
      try {
        const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;
        const response = await fetch(`${API_BASE}/service-delivery/admin/providers/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' }
        });
        
        if (!response.ok) {
          throw new Error('Failed to delete contractor');
        }
        
        await loadContractors()
        await loadPendingProviders()
        showAlert('Contractor Deleted', `${contractor?.name} has been removed from the system.`, 'info')
      } catch (err) {
        showAlert('Error', `Failed to delete contractor: ${err.message}`, 'error')
      }
    }
  }

  // Service Provider Approval Functions
  const handleApproveProvider = async (providerId) => {
    const provider = pendingProviders.find(p => p.id === providerId)
    const confirmed = await showConfirm(
      'Approve Provider Registration',
      `Approve ${provider?.name} to join the delivery network?`
    )
    if (confirmed) {
      try {
        const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;
        const response = await fetch(`${API_BASE}/service-delivery/admin/providers/${providerId}/approve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        
        if (!response.ok) {
          throw new Error('Failed to approve provider');
        }
        
        await loadPendingProviders()
        await loadContractors() // Also reload contractors list to show newly approved provider
        showAlert('Provider Approved', `${provider?.name} has been approved and activated.`, 'success')
      } catch (err) {
        showAlert('Error', `Failed to approve provider: ${err.message}`, 'error')
      }
    }
  }

  const handleRejectProvider = async (providerId) => {
    const provider = pendingProviders.find(p => p.id === providerId)
    const confirmed = await showConfirm(
      'Reject Provider Registration',
      `Reject ${provider?.name}'s registration? They will need to re-register.`
    )
    if (confirmed) {
      try {
        const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;
        const response = await fetch(`${API_BASE}/service-delivery/admin/providers/${providerId}/reject`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: 'Admin review' })
        });
        
        if (!response.ok) {
          throw new Error('Failed to reject provider');
        }
        
        await loadPendingProviders()
        await loadContractors() // Also reload contractors list
        showAlert('Provider Rejected', `${provider?.name}'s registration has been rejected.`, 'info')
      } catch (err) {
        showAlert('Error', `Failed to reject provider: ${err.message}`, 'error')
      }
    }
  }

  if (!open) return null

  return (
    <div className="admin-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="admin-modal">
        <div className="admin-header">
          <div>
            <h2>Platform Admin</h2>
            <p className="muted">Manage all registered stores and delivery services</p>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close admin panel">✕</button>
        </div>

        {/* Tabs */}
        <div className="admin-tabs">
          <button 
            className={`admin-tab ${activeTab === 'stores' ? 'active' : ''}`}
            onClick={() => setActiveTab('stores')}
          >
            🏪 Stores Management
          </button>
          <button 
            className={`admin-tab ${activeTab === 'delivery' ? 'active' : ''}`}
            onClick={() => setActiveTab('delivery')}
            style={{ position: 'relative' }}
          >
            🚚 Delivery Services
            {pendingProviders.length > 0 && (
              <span style={{
                position: 'absolute',
                top: '0.25rem',
                right: '0.25rem',
                background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                color: 'white',
                borderRadius: '50%',
                width: '1.5rem',
                height: '1.5rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.75rem',
                fontWeight: '700',
                boxShadow: '0 2px 8px rgba(239, 68, 68, 0.5)',
                animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
              }}>
                {pendingProviders.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'stores' && (
          <>
            <div className="admin-toolbar">
          <div className="search-box">
            <input type="text" placeholder="Search stores, IDs, or owners..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="filter-group">
            <button className={`filter-btn ${filter==='all'?'active':''}`} onClick={() => setFilter('all')}>All</button>
            <button className={`filter-btn ${filter==='active'?'active':''}`} onClick={() => setFilter('active')}>Active</button>
            <button className={`filter-btn ${filter==='suspended'?'active':''}`} onClick={() => setFilter('suspended')}>Suspended</button>
          </div>
          <button className="btn btn-primary" onClick={() => setShowInviteModal(true)} style={{ marginRight: '0.5rem' }}>📧 Send Invite</button>
          <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>+ Add Store</button>
        </div>

        {showAddForm && (
          <div className="add-form-card">
            <h3>Add New Store</h3>
            <form className="add-form" onSubmit={handleAddStore}>
              <input placeholder="Store name" value={newStore.name} onChange={e => setNewStore({...newStore, name: e.target.value})} required />
              <input placeholder="Public ID (e.g., my-store)" value={newStore.publicId} onChange={e => setNewStore({...newStore, publicId: e.target.value.toLowerCase()})} required />
              <input placeholder="Owner name" value={newStore.owner} onChange={e => setNewStore({...newStore, owner: e.target.value})} required />
              <input type="email" placeholder="Owner email" value={newStore.email} onChange={e => setNewStore({...newStore, email: e.target.value})} required />
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => { setShowAddForm(false); setNewStore({ name: '', publicId: '', owner: '', email: '' }); }}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Store</button>
              </div>
            </form>
          </div>
        )}

        <div className="admin-body">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Store Name</th>
                <th>Public ID</th>
                <th>Owner</th>
                <th>Email</th>
                <th>Created</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan="7" className="empty">No stores found</td></tr>
              )}
              {filtered.map(store => (
                <tr key={store.id}>
                  <td className="store-name">{store.name}</td>
                  <td className="store-id">tradestack.app/{store.publicId}</td>
                  <td>{store.owner}</td>
                  <td>{store.email}</td>
                  <td>{store.created}</td>
                  <td>
                    <span className={`badge ${store.status.toLowerCase()}`}>{store.status}</span>
                  </td>
                  <td className="actions">
                    <button className="btn btn-sm" onClick={() => handleAccessManagement(store)} title="Access management">🔑</button>
                    <button className="btn btn-sm" onClick={() => handleToggleStatus(store.id)} title={store.status === 'Active' ? 'Suspend' : 'Activate'}>
                      {store.status === 'Active' ? '⏸️' : '▶️'}
                    </button>
                    <button className="btn btn-sm btn-danger" onClick={() => handleDelete(store.id)} title="Delete store">🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="admin-footer">
          <span className="muted">{filtered.length} store{filtered.length !== 1 ? 's' : ''} shown</span>
        </div>
        </>
        )}

        {/* Delivery Services Tab */}
        {activeTab === 'delivery' && (
          <>
            {/* Pending Provider Registrations Section */}
            {pendingProviders.length > 0 && (
              <div style={{
                background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
                border: '2px solid #fbbf24',
                borderRadius: '12px',
                padding: '1.5rem',
                margin: '1rem 0',
                boxShadow: '0 4px 12px rgba(251, 191, 36, 0.2)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>🔔</span>
                  <div>
                    <h3 style={{ margin: 0, color: '#92400e', fontSize: '1.1rem', fontWeight: '700' }}>
                      New Provider Registrations
                    </h3>
                    <p style={{ margin: 0, color: '#78350f', fontSize: '0.875rem' }}>
                      {pendingProviders.length} provider{pendingProviders.length !== 1 ? 's' : ''} awaiting approval
                    </p>
                  </div>
                </div>
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {pendingProviders.map(provider => (
                    <div key={provider.id} style={{
                      background: 'white',
                      borderRadius: '8px',
                      padding: '1rem',
                      boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)',
                      display: 'grid',
                      gridTemplateColumns: '1fr auto',
                      gap: '1rem',
                      alignItems: 'center'
                    }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                          <strong style={{ fontSize: '1rem', color: '#111827' }}>{provider.name}</strong>
                          {provider.vehicle_type && (
                            <span style={{
                              background: '#e5e7eb',
                              padding: '0.25rem 0.5rem',
                              borderRadius: '4px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              color: '#374151'
                            }}>
                              {provider.vehicle_type === 'motorcycle' && '🏍️'}
                              {provider.vehicle_type === 'car' && '🚗'}
                              {provider.vehicle_type === 'van' && '🚐'}
                              {provider.vehicle_type === 'truck' && '🚚'}
                              {provider.vehicle_type === 'bike' && '🚲'}
                              {provider.vehicle_type === 'foot' && '🚶'}
                              {' '}{provider.vehicle_type}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                          <div>📧 {provider.email}</div>
                          <div>📱 {provider.phone}</div>
                          {provider.company_name && <div>🏢 {provider.company_name}</div>}
                          <div style={{ marginTop: '0.25rem', fontSize: '0.8rem', color: '#9ca3af' }}>
                            Registered: {new Date(provider.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => handleApproveProvider(provider.id)}
                          style={{
                            background: 'linear-gradient(135deg, #10b981, #059669)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '0.5rem 1rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            transition: 'transform 0.2s'
                          }}
                          onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                          onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                        >
                          ✓ Approve
                        </button>
                        <button
                          onClick={() => handleRejectProvider(provider.id)}
                          style={{
                            background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            padding: '0.5rem 1rem',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem',
                            transition: 'transform 0.2s'
                          }}
                          onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                          onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                        >
                          ✗ Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="admin-toolbar">
              <div className="search-box">
                <input type="text" placeholder="Search contractors..." value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <div className="filter-group">
                <button className={`filter-btn ${filter==='all'?'active':''}`} onClick={() => setFilter('all')}>All</button>
                <button className={`filter-btn ${filter==='pending'?'active':''}`} onClick={() => setFilter('pending')}>Pending</button>
                <button className={`filter-btn ${filter==='approved'?'active':''}`} onClick={() => setFilter('approved')}>Approved</button>
                <button className={`filter-btn ${filter==='suspended'?'active':''}`} onClick={() => setFilter('suspended')}>Suspended</button>
              </div>
              <button className="btn btn-primary" onClick={() => setShowAddContractor(true)}>+ Add Contractor</button>
            </div>

            {showAddContractor && (
              <div className="add-form-card">
                <h3>Add Delivery Contractor</h3>
                <form className="add-form" onSubmit={handleAddContractor}>
                  <input placeholder="Contractor name" value={newContractor.name} onChange={e => setNewContractor({...newContractor, name: e.target.value})} required />
                  <input type="email" placeholder="Email" value={newContractor.email} onChange={e => setNewContractor({...newContractor, email: e.target.value})} required />
                  <input placeholder="Phone number" value={newContractor.phone} onChange={e => setNewContractor({...newContractor, phone: e.target.value})} required />
                  <select value={newContractor.type} onChange={e => setNewContractor({...newContractor, type: e.target.value})}>
                    <option value="bike">🚴 Bike</option>
                    <option value="motorcycle">🏍️ Motorcycle</option>
                    <option value="car">🚗 Car</option>
                    <option value="van">🚐 Van</option>
                    <option value="truck">🚚 Truck</option>
                  </select>
                  <div className="form-actions">
                    <button type="button" className="btn" onClick={() => { setShowAddContractor(false); setNewContractor({ name: '', email: '', phone: '', type: 'bike', status: 'pending' }); }}>Cancel</button>
                    <button type="submit" className="btn btn-primary">Add Contractor</button>
                  </div>
                </form>
              </div>
            )}

            <div className="admin-body">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Contractor</th>
                    <th>Contact</th>
                    <th>Vehicle Type</th>
                    <th>Status</th>
                    <th>Rating</th>
                    <th>Jobs</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveryContractors
                    .filter(c => {
                      if (filter === 'all') return true
                      return c.status === filter
                    })
                    .filter(c => 
                      c.name.toLowerCase().includes(search.toLowerCase()) ||
                      c.email.toLowerCase().includes(search.toLowerCase()) ||
                      c.phone.includes(search)
                    )
                    .map(contractor => (
                      <tr key={contractor.id}>
                        <td>
                          <strong>{contractor.name}</strong>
                          <br />
                          <small className="muted">{contractor.id}</small>
                        </td>
                        <td>
                          {contractor.email}
                          <br />
                          <small className="muted">{contractor.phone}</small>
                        </td>
                        <td>
                          <span style={{ fontSize: '1.2rem' }}>
                            {contractor.type === 'bike' && '🚴'}
                            {contractor.type === 'motorcycle' && '🏍️'}
                            {contractor.type === 'car' && '🚗'}
                            {contractor.type === 'van' && '🚐'}
                            {contractor.type === 'truck' && '🚚'}
                          </span>
                          {' '}
                          {contractor.type.charAt(0).toUpperCase() + contractor.type.slice(1)}
                        </td>
                        <td>
                          <span className={`badge ${
                            contractor.status === 'approved' ? 'badge-success' :
                            contractor.status === 'pending' ? 'badge-warning' :
                            contractor.status === 'suspended' ? 'badge-danger' :
                            'badge-secondary'
                          }`}>
                            {contractor.status.charAt(0).toUpperCase() + contractor.status.slice(1)}
                          </span>
                        </td>
                        <td>
                          ⭐ {contractor.rating.toFixed(1)}
                        </td>
                        <td>{contractor.completedJobs}</td>
                        <td>{contractor.created}</td>
                        <td className="actions-cell">
                          {contractor.status === 'pending' && (
                            <>
                              <button className="btn btn-sm btn-success" onClick={() => handleApproveContractor(contractor.id)} title="Approve">✓</button>
                              <button className="btn btn-sm btn-danger" onClick={() => handleRejectContractor(contractor.id)} title="Reject">✗</button>
                            </>
                          )}
                          {contractor.status === 'approved' && (
                            <button className="btn btn-sm" onClick={() => handleSuspendContractor(contractor.id)} title="Suspend">⏸️</button>
                          )}
                          {contractor.status === 'suspended' && (
                            <button className="btn btn-sm btn-success" onClick={() => handleApproveContractor(contractor.id)} title="Reactivate">▶️</button>
                          )}
                          <button className="btn btn-sm" onClick={() => handleSendContractorInvite(contractor)} title="Send Invite">📧</button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDeleteContractor(contractor.id)} title="Delete">🗑️</button>
                        </td>
                      </tr>
                    ))}
                  {deliveryContractors.length === 0 && (
                    <tr>
                      <td colSpan="8" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                        No delivery contractors yet. Click "Add Contractor" to get started.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="admin-footer">
              <span className="muted">{deliveryContractors.filter(c => filter === 'all' || c.status === filter).length} contractor{deliveryContractors.filter(c => filter === 'all' || c.status === filter).length !== 1 ? 's' : ''} shown</span>
            </div>
          </>
        )}
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 6000
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '900px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
            position: 'relative'
          }}>
            <button
              onClick={() => { setShowInviteModal(false); setGeneratedToken(null); }}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                width: '2rem',
                height: '2rem',
                borderRadius: '50%',
                border: 'none',
                background: 'rgba(0, 0, 0, 0.1)',
                color: '#111827',
                fontSize: '1.125rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s',
                zIndex: 10
              }}
              onMouseOver={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.2)'}
              onMouseOut={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.1)'}
            >
              ✕
            </button>

            <div style={{ padding: '2rem' }}>
              <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📧</div>
                <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.75rem', fontWeight: '700', color: '#111827' }}>Send Platform Invitation</h2>
                <p style={{ margin: 0, color: '#6b7280', fontSize: '0.95rem' }}>Generate a secure token and invite potential clients to join TradeStack</p>
              </div>

              {!generatedToken ? (
                <form onSubmit={handleSendInvite} style={{ maxWidth: '500px', margin: '0 auto' }}>
                  <div style={{ marginBottom: '1.25rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Client Name</label>
                    <input 
                      type="text" 
                      value={inviteName}
                      onChange={(e) => setInviteName(e.target.value)}
                      required
                      placeholder="Enter client's full name"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #d1d5db',
                        fontSize: '0.95rem',
                        outline: 'none',
                        transition: 'all 0.2s'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#6b8bff'}
                      onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                    />
                  </div>
                  
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Client Email</label>
                    <input 
                      type="email" 
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      required
                      placeholder="client@example.com"
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #d1d5db',
                        fontSize: '0.95rem',
                        outline: 'none',
                        transition: 'all 0.2s'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#6b8bff'}
                      onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                    />
                  </div>

                  <button 
                    type="submit"
                    style={{
                      width: '100%',
                      padding: '0.875rem',
                      background: 'linear-gradient(135deg, #6b8bff, #5a78e6)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '0.5rem',
                      fontSize: '1rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                    onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                  >
                    Generate Invitation Token
                  </button>
                </form>
              ) : (
                <div style={{ maxWidth: '600px', margin: '0 auto' }}>
                  <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '0.75rem', padding: '1.5rem', marginBottom: '2rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                      <div style={{ fontSize: '1.5rem' }}>✅</div>
                      <h3 style={{ margin: 0, fontSize: '1.125rem', fontWeight: '700', color: '#166534' }}>Invitation Created Successfully!</h3>
                    </div>
                    <p style={{ margin: '0 0 1rem', color: '#15803d', fontSize: '0.875rem' }}>
                      Invitation sent to <strong>{generatedToken.name}</strong> ({generatedToken.email})
                    </p>
                    <div style={{ background: 'white', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1rem' }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', marginBottom: '0.5rem' }}>INVITATION TOKEN</label>
                      <div style={{ fontFamily: 'monospace', fontSize: '0.95rem', fontWeight: '600', color: '#111827', wordBreak: 'break-all' }}>{generatedToken.token}</div>
                    </div>
                    <div style={{ background: 'white', padding: '1rem', borderRadius: '0.5rem', marginBottom: '1rem' }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: '#6b7280', marginBottom: '0.5rem' }}>INVITATION LINK</label>
                      <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: '#3b82f6', wordBreak: 'break-all' }}>{generatedToken.inviteUrl}</div>
                    </div>
                    <button
                      onClick={() => handleCopyInvite(generatedToken.inviteUrl)}
                      style={{
                        width: '100%',
                        padding: '0.75rem',
                        background: '#16a34a',
                        color: 'white',
                        border: 'none',
                        borderRadius: '0.5rem',
                        fontSize: '0.95rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.target.style.background = '#15803d'}
                      onMouseOut={(e) => e.target.style.background = '#16a34a'}
                    >
                      📋 Copy Invitation Link
                    </button>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <button
                      onClick={() => setGeneratedToken(null)}
                      style={{
                        padding: '0.75rem 2rem',
                        background: 'transparent',
                        color: '#6b8bff',
                        border: '2px solid #6b8bff',
                        borderRadius: '0.5rem',
                        fontSize: '0.95rem',
                        fontWeight: '600',
                        cursor: 'pointer',
                        marginRight: '0.75rem'
                      }}
                    >
                      Send Another Invite
                    </button>
                    <button
                      onClick={() => { setShowInviteModal(false); setGeneratedToken(null); }}
                      style={{
                        padding: '0.75rem 2rem',
                        background: '#6b8bff',
                        color: 'white',
                        border: 'none',
                        borderRadius: '0.5rem',
                        fontSize: '0.95rem',
                        fontWeight: '600',
                        cursor: 'pointer'
                      }}
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}

              {/* Invitations List */}
              {invitations.length > 0 && (
                <div style={{ marginTop: '3rem', paddingTop: '2rem', borderTop: '1px solid #e5e7eb' }}>
                  <h3 style={{ margin: '0 0 1rem', fontSize: '1.25rem', fontWeight: '700', color: '#111827' }}>All Invitations ({invitations.length})</h3>
                  <div style={{ maxHeight: '300px', overflow: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                      <thead>
                        <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
                          <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: '#6b7280' }}>Name</th>
                          <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: '#6b7280' }}>Email</th>
                          <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: '#6b7280' }}>Token</th>
                          <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: '#6b7280' }}>Status</th>
                          <th style={{ padding: '0.75rem', textAlign: 'left', fontWeight: '600', color: '#6b7280' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invitations.map(inv => (
                          <tr key={inv.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{ padding: '0.75rem', color: '#111827', fontWeight: '500' }}>{inv.name}</td>
                            <td style={{ padding: '0.75rem', color: '#6b7280' }}>{inv.email}</td>
                            <td style={{ padding: '0.75rem', fontFamily: 'monospace', fontSize: '0.75rem', color: '#3b82f6' }}>{inv.token.substring(0, 20)}...</td>
                            <td style={{ padding: '0.75rem' }}>
                              <span style={{
                                padding: '0.25rem 0.75rem',
                                borderRadius: '999px',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                background: inv.status === 'Pending' ? '#fef3c7' : '#d1fae5',
                                color: inv.status === 'Pending' ? '#92400e' : '#065f46'
                              }}>
                                {inv.status}
                              </span>
                            </td>
                            <td style={{ padding: '0.75rem' }}>
                              <button
                                onClick={() => handleCopyInvite(inv.inviteUrl)}
                                style={{
                                  padding: '0.375rem 0.75rem',
                                  background: 'transparent',
                                  color: '#6b8bff',
                                  border: '1px solid #6b8bff',
                                  borderRadius: '0.375rem',
                                  fontSize: '0.75rem',
                                  fontWeight: '600',
                                  cursor: 'pointer',
                                  marginRight: '0.5rem'
                                }}
                              >
                                Copy
                              </button>
                              <button
                                onClick={() => handleDeleteInvite(inv.id)}
                                style={{
                                  padding: '0.375rem 0.75rem',
                                  background: 'transparent',
                                  color: '#ef4444',
                                  border: '1px solid #ef4444',
                                  borderRadius: '0.375rem',
                                  fontSize: '0.75rem',
                                  fontWeight: '600',
                                  cursor: 'pointer'
                                }}
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modern Dialog Component */}
      <ModernDialog 
        show={showDialog}
        type={dialogConfig.type}
        title={dialogConfig.title}
        message={dialogConfig.message}
        onConfirm={dialogConfig.onConfirm}
        onCancel={dialogConfig.onCancel}
      />
    </div>
  )
}
