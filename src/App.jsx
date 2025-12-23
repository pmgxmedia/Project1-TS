import './App.css'
import { useState, useEffect } from 'react'
import { fetchStores, createStore as apiCreateStore, updateStore as apiUpdateStore, loginStore } from './lib/api'
import GetStarted from './components/GetStarted'
import ManagementInterface from './components/ManagementInterface'
import AdminPanel from './components/AdminPanel'
import LoadingScreen from './components/LoadingScreen'
import ServiceProviderDashboard from './components/ServiceProviderDashboard'

const STORAGE_KEY = 'tradestack_stores'

function App() {
  // State declarations
  const [showGetStarted, setShowGetStarted] = useState(false)
  const [showManagement, setShowManagement] = useState(false)
  const [showAdmin, setShowAdmin] = useState(false)
  const [showAdminLogin, setShowAdminLogin] = useState(false)
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false)
  const [showDemo, setShowDemo] = useState(false)
  const [showPricing, setShowPricing] = useState(false)
  const [showFeaturesModal, setShowFeaturesModal] = useState(false)
  const [showApprovedStoresModal, setShowApprovedStoresModal] = useState(false)
  const [registeredStore, setRegisteredStore] = useState({ id: null, name: 'Acme Market', publicId: 'acme' })
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)
  const [allStores, setAllStores] = useState([])
  const [currentSlide, setCurrentSlide] = useState(0)
  const [featuredStores, setFeaturedStores] = useState([])
  const [showDialog, setShowDialog] = useState(false)
  const [dialogConfig, setDialogConfig] = useState({ type: 'info', title: '', message: '' })
  const [isLoading, setIsLoading] = useState(true)
  const [loadingMessage, setLoadingMessage] = useState('Initializing TradeStack')
  const [serviceProvider, setServiceProvider] = useState(null)
  const [showProviderDashboard, setShowProviderDashboard] = useState(false)

  // Helper for showing alerts
  const showAlert = (title, message, type = 'info') => {
    setDialogConfig({ type, title, message })
    setShowDialog(true)
  }

  // Event handlers
  const handleGetStarted = () => {
    setShowGetStarted(true)
  }

  const handleViewDemo = () => {
    setShowDemo(true)
  }

  const handleAdminAccessStore = (store) => {
    // Set selected store and open management interface
    setRegisteredStore(store)
    setShowAdmin(false)
    setShowManagement(true)
  }

  const handleAdminLogin = (username, password) => {
    const ADMIN_USERNAME = 'pmgxAdmin'
    const ADMIN_PASSWORD = '201043505@mgX'
    
    if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      setIsAdminAuthenticated(true)
      setShowAdminLogin(false)
      setShowAdmin(true)
      return true
    }
    return false
  }

  const handleLoginSuccess = async (credentials) => {
    try {
      console.log('🔐 Attempting login with:', { ...credentials, password: '***' });
      
      // Call backend login API
      const response = await loginStore(credentials);
      
      if (response.success && response.store) {
        console.log('✅ Login successful, full store data:', response.store);
        
        // Format store data consistently - PRESERVE ALL DATABASE FIELDS
        const store = {
          id: response.store.id,  // UUID from database
          name: response.store.name,
          publicId: response.store.slug || response.store.publicId,
          slug: response.store.slug,  // Keep slug separate for delivery service
          owner: response.store.owner || 'Owner',
          owner_id: response.store.owner_id,  // Keep owner_id for delivery creation
          email: response.store.email,
          created: (response.store.created_at || new Date().toISOString()).split('T')[0],
          status: response.store.status || 'Active',
          logo: response.store.logo || '',
          hero_image: response.store.hero_image || '',
          hero_title: response.store.hero_title || '',
          hero_subtitle: response.store.hero_subtitle || ''
        };
        
        console.log('📦 Formatted store object for app:', {
          id: store.id,
          slug: store.slug,
          publicId: store.publicId,
          owner_id: store.owner_id
        });
        
        // Set as current store and show management interface
        setRegisteredStore(store);
        setShowManagement(true);
        setShowGetStarted(false);
        
        // Show success message
        showAlert('Welcome Back! 🎉', `Successfully logged in to ${store.name}`, 'success');
      } else {
        throw new Error('Invalid response from server');
      }
    } catch (err) {
      console.error('❌ Login error:', err);
      showAlert('Login Failed', err.message || 'Invalid credentials. Please check your email/store ID and password.', 'error');
      throw err; // Re-throw so LoginModal can handle it
    }
  }

  const handleDeliveryProviderSuccess = (result) => {
    console.log('🚚 Delivery provider auth:', result);
    setShowGetStarted(false);
    
    if (result.type === 'login' || result.type === 'register') {
      // Set provider data and show dashboard
      setServiceProvider(result.data);
      setShowProviderDashboard(true);
      
      if (result.type === 'login') {
        showAlert('Welcome Back! 🚚', `Logged in as ${result.data.name}. You have ${result.data.total_deliveries || 0} completed deliveries.`, 'success');
      } else {
        showAlert('Registration Successful! 🎉', `Welcome ${result.data.name}! Your delivery provider account has been created.`, 'success');
      }
    }
  }

  // Fetch persisted stores from backend, merge with defaults
  useEffect(() => {
    let mounted = true
    
    const loadData = async () => {
      try {
        setLoadingMessage('Connecting to server')
        await new Promise(resolve => setTimeout(resolve, 800))
        
        setLoadingMessage('Loading stores')
        const stores = await fetchStores()
        
        if (mounted) {
          // Map backend stores to consistent format
          const backendStores = stores.map(s => ({
            id: s.id || s.slug || `store-${Math.random().toString(36).slice(2,8)}`,
            name: s.name,
            publicId: s.slug || s.publicId || s.name.toLowerCase().replace(/\s+/g,'-'),
            owner: s.owner || 'Owner',
            email: s.email || 'no-email@provided.com',
            created: (s.created_at || new Date().toISOString()).split('T')[0],
            status: s.status || 'Active',
            logo: s.logo || '',
            hero_image: s.hero_image || '',
            hero_title: s.hero_title || '',
            hero_subtitle: s.hero_subtitle || ''
          }))
        
          setLoadingMessage('Preparing workspace')
          await new Promise(resolve => setTimeout(resolve, 600))
        
          // Use only registered stores from backend
          setAllStores(backendStores)
        
          setLoadingMessage('Ready')
          await new Promise(resolve => setTimeout(resolve, 400))
        
          setIsLoading(false)
        }
      } catch (err) {
        console.warn('Backend fetch failed:', err.message)
        if (mounted) {
          setAllStores([])
          setIsLoading(false)
        }
      }
    }
    
    loadData()
    return () => { mounted = false }
  }, [])

  // Select featured stores for carousel - updates when stores change
  useEffect(() => {
    if (allStores.length > 0) {
      const activeStores = allStores.filter(s => s.status === 'Active')
      // Always update featured stores to show latest data
      const shuffled = [...activeStores].sort(() => Math.random() - 0.5)
      const newFeatured = shuffled.slice(0, Math.min(5, activeStores.length))
      
      // Only update if content has changed to prevent unnecessary re-renders
      const hasChanged = JSON.stringify(newFeatured.map(s => s.id)) !== JSON.stringify(featuredStores.map(s => s.id))
      if (hasChanged || featuredStores.length === 0) {
        setFeaturedStores(newFeatured)
        setCurrentSlide(0) // Reset to first slide on update
      }
    } else {
      setFeaturedStores([])
    }
  }, [allStores])

  // Auto-rotate carousel every 4 seconds
  useEffect(() => {
    if (featuredStores.length === 0) return
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % featuredStores.length)
    }, 4000)
    return () => clearInterval(interval)
  }, [featuredStores.length])

  // Prevent body scroll when any modal is open
  useEffect(() => {
    const isAnyModalOpen = showGetStarted || showDemo || showPricing || 
                          showFeaturesModal || showApprovedStoresModal || showAdminLogin || showDialog
    
    if (isAnyModalOpen) {
      document.body.classList.add('modal-open')
    } else {
      document.body.classList.remove('modal-open')
    }
    
    return () => {
      document.body.classList.remove('modal-open')
    }
  }, [showGetStarted, showDemo, showPricing, showFeaturesModal, showApprovedStoresModal, showAdminLogin, showDialog])

  const handleRegistrationSuccess = async (storeData) => {
    console.log('📝 Creating store:', { ...storeData, password: '***' })
    const newStorePayload = {
      name: storeData.name,
      slug: storeData.publicId,
      description: storeData.description || '',
      logo: storeData.logo || null,
      owner: `${storeData.ownerFirstName || ''} ${storeData.ownerLastName || ''}`.trim() || 'Store Owner',
      email: storeData.ownerEmail || storeData.email || '',
      password: storeData.password, // Include password for authentication
      settings: {},
      status: 'Active'
    }
    console.log('📤 Sending to backend:', { ...newStorePayload, password: '***' })
    let createdStore
    try {
      const result = await apiCreateStore(newStorePayload)
      console.log('✅ Backend response:', result)
      createdStore = {
        id: result.id || `store-${String(allStores.length + 1).padStart(3, '0')}`,
        name: result.name,
        publicId: result.slug || result.name.toLowerCase().replace(/\s+/g,'-'),
        owner: `${storeData.ownerFirstName || ''} ${storeData.ownerLastName || ''}`.trim() || 'Store Owner',
        email: storeData.ownerEmail || storeData.email || 'no-email@provided.com',
        created: (result.created_at || new Date().toISOString()).split('T')[0],
        status: 'Active'
      }
    } catch (e) {
      console.error('❌ Backend create failed:', e.message)
      console.warn('Backend create failed, using local fallback:', e.message)
      createdStore = {
        id: `store-${String(allStores.length + 1).padStart(3, '0')}`,
        name: storeData.name,
        publicId: storeData.publicId,
        owner: `${storeData.ownerFirstName || ''} ${storeData.ownerLastName || ''}`.trim() || 'Store Owner',
        email: storeData.ownerEmail || storeData.email || 'no-email@provided.com',
        created: new Date().toISOString().split('T')[0],
        status: 'Active'
      }
    }
    console.log('💾 Adding to local state:', createdStore)
    setAllStores(prev => [...prev, createdStore])
    setRegisteredStore(createdStore)
    setShowGetStarted(false)
    setShowSuccessMessage(true)
    setTimeout(() => {
      setShowSuccessMessage(false)
      setShowManagement(true)
    }, 1500)
  }

  // Show loading screen
  if (isLoading) {
    return <LoadingScreen message={loadingMessage} />
  }

  return (
    <div className="page">
      {!showManagement && !showProviderDashboard && (
        <header className="header" role="banner">
          <div className="container header-inner">
            <a href="#home" className="brand" aria-label="Home">
              <span className="brand-mark" aria-hidden>◆</span>
              <span className="brand-name">TradeStack</span>
            </a>
            <nav className="nav" aria-label="Primary">
              <a className="nav-link" href="#home" onClick={(e) => {
                e.preventDefault()
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}>Home</a>
              <a className="nav-link" href="#features" onClick={(e) => {
                e.preventDefault()
                setShowFeaturesModal(true)
              }}>Features</a>
              <a className="nav-link" href="#approved-stores" onClick={(e) => {
                e.preventDefault()
                setShowApprovedStoresModal(true)
              }}>Approved Stores</a>
              <a className="nav-link" href="#pricing" onClick={(e) => {
                e.preventDefault()
                setShowPricing(true)
              }}>Pricing</a>
              <button className="btn btn-ghost small" onClick={handleGetStarted} aria-label="Get started with TradeStack">
                Get Started
              </button>
            </nav>
          </div>
        </header>
      )}

      <main className="main" role="main">
        {!showGetStarted && !showManagement && (
        <section className="hero container">
          <div className="hero-copy">
            <h1 className="hero-title">
              Launch your store in minutes
            </h1>
            <p className="hero-subtitle">
              Register your business and personal details, get a unique store identity linked to our servers, and go live with your own public storefront ID.
            </p>
            <div className="cta-group" role="group" aria-label="Primary actions">
              <button className="btn btn-primary" onClick={handleGetStarted} aria-label="Get started with TradeStack">
                Get Started
              </button>
              <button className="btn btn-secondary" onClick={handleViewDemo} aria-label="View demo storefront">
                View Demo
              </button>
            </div>
            <div style={{ marginTop: '1rem', textAlign: 'center' }}>
              <button 
                onClick={() => setShowGetStarted(true)} 
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#10b981',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  padding: '0.5rem'
                }}
              >
                🚐 Service Provider Login
              </button>
            </div>
          </div>
          <div className="hero-visual" aria-hidden>
            <div className="card-elevation" style={{
              background: 'linear-gradient(to bottom right, #ffffff, #f8fafc)',
              borderRadius: '12px',
              padding: '1.5rem',
              boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
              border: '1px solid rgba(0, 0, 0, 0.08)'
            }}>
              <div className="mock-toolbar" style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1.25rem',
                paddingBottom: '1rem',
                borderBottom: '1px solid #e5e7eb'
              }}>
                <div style={{ display: 'flex', gap: '0.375rem' }}>
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ff5f56' }} />
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ffbd2e' }} />
                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#27c93f' }} />
                </div>
                <div style={{ flex: 1, height: '8px', background: '#f1f3f5', borderRadius: '4px', marginLeft: '1rem', maxWidth: '60%' }} />
              </div>
              <div className="store-carousel" style={{ position: 'relative', animation: 'fadeIn 1.5s ease-in-out' }}>
                {featuredStores.length > 0 ? (
                  <>
                    {featuredStores.map((store, index) => (
                      <div
                        key={store.id}
                        style={{
                          display: index === currentSlide ? 'block' : 'none',
                          animation: index === currentSlide ? 'slideIn 0.5s ease-in-out' : 'none'
                        }}
                      >
                        {/* Store Header with Logo */}
                        <div style={{
                          padding: '1.5rem',
                          borderRadius: '8px',
                          background: store.hero_image 
                            ? `linear-gradient(rgba(102, 126, 234, 0.9), rgba(118, 75, 162, 0.9)), url(${store.hero_image}) center/cover`
                            : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          color: 'white',
                          marginBottom: '1rem',
                          position: 'relative',
                          overflow: 'hidden'
                        }}>
                          <div style={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: '1rem',
                            marginBottom: '0.75rem'
                          }}>
                            {store.logo ? (
                              <img 
                                src={store.logo} 
                                alt={store.name}
                                style={{
                                  width: '48px',
                                  height: '48px',
                                  borderRadius: '8px',
                                  objectFit: 'cover',
                                  border: '2px solid rgba(255, 255, 255, 0.3)',
                                  background: 'white'
                                }}
                              />
                            ) : (
                              <div style={{
                                width: '48px',
                                height: '48px',
                                borderRadius: '8px',
                                background: 'rgba(255, 255, 255, 0.2)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1.5rem',
                                border: '2px solid rgba(255, 255, 255, 0.3)'
                              }}>
                                {store.name ? store.name.charAt(0).toUpperCase() : '🏪'}
                              </div>
                            )}
                            <div style={{ flex: 1 }}>
                              <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.5rem', fontWeight: '700' }}>
                                {store.name}
                              </h3>
                              <p style={{ margin: 0, opacity: 0.9, fontSize: '0.85rem' }}>
                                tradestack.app/{store.publicId}
                              </p>
                            </div>
                          </div>
                          
                          {/* Hero Title/Subtitle if available */}
                          {(store.hero_title || store.hero_subtitle) && (
                            <div style={{ 
                              marginTop: '0.75rem',
                              padding: '0.75rem',
                              background: 'rgba(255, 255, 255, 0.15)',
                              borderRadius: '6px',
                              backdropFilter: 'blur(10px)'
                            }}>
                              {store.hero_title && (
                                <div style={{ fontSize: '0.95rem', fontWeight: '600', marginBottom: '0.25rem' }}>
                                  {store.hero_title}
                                </div>
                              )}
                              {store.hero_subtitle && (
                                <div style={{ fontSize: '0.8rem', opacity: 0.9 }}>
                                  {store.hero_subtitle}
                                </div>
                              )}
                            </div>
                          )}
                          
                          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              background: 'rgba(255, 255, 255, 0.2)',
                              borderRadius: '999px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              backdropFilter: 'blur(10px)'
                            }}>👤 {store.owner || 'Store Owner'}</span>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              background: 'rgba(255, 255, 255, 0.2)',
                              borderRadius: '999px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              backdropFilter: 'blur(10px)'
                            }}>📅 Since {store.created || 'N/A'}</span>
                            <span style={{
                              padding: '0.25rem 0.75rem',
                              background: 'rgba(16, 185, 129, 0.3)',
                              borderRadius: '999px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              backdropFilter: 'blur(10px)'
                            }}>✓ {store.status || 'Active'}</span>
                          </div>
                        </div>
                        
                        {/* Store Stats */}
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, 1fr)',
                          gap: '0.5rem',
                          marginBottom: '1rem'
                        }}>
                          <div style={{
                            padding: '1rem',
                            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                            borderRadius: '6px',
                            textAlign: 'center',
                            color: 'white'
                          }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: '700' }}>24/7</div>
                            <div style={{ fontSize: '0.7rem', opacity: 0.9 }}>Open</div>
                          </div>
                          <div style={{
                            padding: '1rem',
                            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                            borderRadius: '6px',
                            textAlign: 'center',
                            color: 'white'
                          }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: '700' }}>
                              {store.email ? '✓' : '100+'}
                            </div>
                            <div style={{ fontSize: '0.7rem', opacity: 0.9 }}>
                              {store.email ? 'Verified' : 'Products'}
                            </div>
                          </div>
                          <div style={{
                            padding: '1rem',
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            borderRadius: '6px',
                            textAlign: 'center',
                            color: 'white'
                          }}>
                            <div style={{ fontSize: '1.5rem', fontWeight: '700' }}>⭐</div>
                            <div style={{ fontSize: '0.7rem', opacity: 0.9 }}>Featured</div>
                          </div>
                        </div>
                      </div>
                    ))}
                    <div style={{
                      display: 'flex',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      marginTop: '1rem'
                    }}>
                      {featuredStores.map((_, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentSlide(index)}
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            border: 'none',
                            background: index === currentSlide ? '#667eea' : '#d1d5db',
                            cursor: 'pointer',
                            transition: 'all 0.3s',
                            padding: 0
                          }}
                          aria-label={`Go to slide ${index + 1}`}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <div style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🏪</div>
                    <p>Loading featured stores...</p>
                  </div>
                )}
              </div>
            </div>
            <style>{`
              @keyframes fadeIn {
                from { opacity: 0; transform: translateY(10px); }
                to { opacity: 1; transform: translateY(0); }
              }
              @keyframes slideIn {
                from { opacity: 0; transform: translateX(20px); }
                to { opacity: 1; transform: translateX(0); }
              }
            `}</style>
          </div>
        </section>
        )}

        {showGetStarted && !showManagement && (
          <GetStarted
            onCancel={() => setShowGetStarted(false)}
            onRegisterSuccess={handleRegistrationSuccess}
            onLoginSuccess={handleLoginSuccess}
            onDeliveryProviderSuccess={handleDeliveryProviderSuccess}
          />
        )}
        
        {showSuccessMessage && (
          <div style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: '16px',
            padding: '32px 48px',
            boxShadow: '0 24px 48px rgba(0, 0, 0, 0.5)',
            zIndex: 3000,
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>✓</div>
            <h2 style={{ margin: '0 0 8px', color: 'var(--text-strong)' }}>Registration Successful!</h2>
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>Welcome to {registeredStore.name}</p>
            <p style={{ margin: '8px 0 0', fontSize: '14px', color: 'var(--brand)' }}>tradestack.app/{registeredStore.publicId}</p>
          </div>
        )}
        
        {showManagement && (
          <ManagementInterface 
            onExit={() => setShowManagement(false)} 
            store={registeredStore} 
            onAdminAccess={() => setShowAdmin(true)}
          />
        )}

        {/* Service Provider Dashboard */}
        {showProviderDashboard && serviceProvider && (
          <ServiceProviderDashboard 
            provider={serviceProvider}
            onLogout={() => {
              setServiceProvider(null)
              setShowProviderDashboard(false)
            }}
          />
        )}

        {/* Features Section - Now shown in modal */}
        {false && !showRegistration && !showManagement && (
          <section id="features" className="container" style={{ padding: '4rem 0', maxWidth: '1200px' }}>
            <h2 style={{ textAlign: 'center', fontSize: '2.5rem', fontWeight: '800', color: '#111827', marginBottom: '1rem' }}>Powerful Features</h2>
            <p style={{ textAlign: 'center', fontSize: '1.125rem', color: '#6b7280', marginBottom: '3rem', maxWidth: '600px', margin: '0 auto 3rem' }}>Everything you need to run your online store successfully</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
              <div style={{ padding: '2rem', background: 'var(--surface)', borderRadius: '1rem', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🛒</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}>Full E-Commerce</h3>
                <p style={{ color: '#6b7280', margin: 0 }}>Complete shopping cart with multiple payment methods including PayPal, CashSend, COD, Credit Card, and EFT</p>
              </div>
              <div style={{ padding: '2rem', background: 'var(--surface)', borderRadius: '1rem', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📦</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}>Order Management</h3>
                <p style={{ color: '#6b7280', margin: 0 }}>Track orders, manage delivery/collection, update customers, and monitor order progress in real-time</p>
              </div>
              <div style={{ padding: '2rem', background: 'var(--surface)', borderRadius: '1rem', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📊</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}>Dashboard Analytics</h3>
                <p style={{ color: '#6b7280', margin: 0 }}>Live metrics, financial projections, stock trends, and comprehensive insights to grow your business</p>
              </div>
              <div style={{ padding: '2rem', background: 'var(--surface)', borderRadius: '1rem', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🎨</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}>Customizable Design</h3>
                <p style={{ color: '#6b7280', margin: 0 }}>Brand your store with custom colors, hero images, logo upload, and social media integration</p>
              </div>
              <div style={{ padding: '2rem', background: 'var(--surface)', borderRadius: '1rem', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>👥</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}>Customer Management</h3>
                <p style={{ color: '#6b7280', margin: 0 }}>Save customer details, chat messaging, order history, and build lasting relationships with your clients</p>
              </div>
              <div style={{ padding: '2rem', background: 'var(--surface)', borderRadius: '1rem', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📱</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}>Mobile Responsive</h3>
                <p style={{ color: '#6b7280', margin: 0 }}>Beautiful storefront that works perfectly on all devices - desktop, tablet, and mobile</p>
              </div>
            </div>
          </section>
        )}
      </main>

      {!showManagement && !showProviderDashboard && (
        <footer className="footer" role="contentinfo">
          <div className="container footer-inner">
            <span>© {new Date().getFullYear()} TradeStack</span>
            <button 
              className="btn btn-primary small" 
              onDoubleClick={() => setShowAdminLogin(true)}
              style={{ background: 'linear-gradient(135deg, #6b8bff, #5a78e6)', padding: '0 20px', opacity: '0.05' }}
            >
              Admin Panel
            </button>
            <span className="muted">Unique IDs • Secure • Fast setup</span>
          </div>
        </footer>
      )}
      <AdminPanel open={showAdmin} onClose={() => { setShowAdmin(false); setIsAdminAuthenticated(false); }} stores={allStores} onStoresUpdate={setAllStores} onAccessManagement={handleAdminAccessStore} />
      
      {/* Admin Login Modal */}
      {showAdminLogin && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 5000,
          padding: '2rem'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '420px',
            width: '100%',
            padding: '2.5rem',
            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
            position: 'relative'
          }}>
            {/* Close Button */}
            <button
              onClick={() => setShowAdminLogin(false)}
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
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.2)'}
              onMouseOut={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.1)'}
            >
              ✕
            </button>

            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔐</div>
              <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.75rem', fontWeight: '700', color: '#111827' }}>Admin Access</h2>
              <p style={{ margin: 0, color: '#6b7280', fontSize: '0.95rem' }}>Enter your credentials to access the control panel</p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault()
              const formData = new FormData(e.target)
              const username = formData.get('username')
              const password = formData.get('password')
              const success = handleAdminLogin(username, password)
              
              if (!success) {
                const errorDiv = document.getElementById('admin-login-error')
                if (errorDiv) {
                  errorDiv.style.display = 'block'
                  setTimeout(() => errorDiv.style.display = 'none', 3000)
                }
              }
            }}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Username</label>
                <input 
                  type="text" 
                  name="username"
                  required
                  placeholder="Enter admin username"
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
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: '600', color: '#374151' }}>Password</label>
                <input 
                  type="password" 
                  name="password"
                  required
                  placeholder="Enter admin password"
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

              <div id="admin-login-error" style={{ display: 'none', marginBottom: '1rem', padding: '0.75rem', background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: '0.5rem', color: '#991b1b', fontSize: '0.875rem', textAlign: 'center' }}>
                ❌ Invalid username or password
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
                Access Admin Panel
              </button>
            </form>

            <p style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.75rem', color: '#9ca3af' }}>
              🔒 Secure login • Platform administrators only
            </p>
          </div>
        </div>
      )}
      
      {/* Pricing Modal */}
      {showPricing && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 4000,
          padding: '2rem',
          overflow: 'auto'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '1100px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
            position: 'relative',
            padding: '3rem 2rem'
          }}>
            {/* Close Button */}
            <button
              onClick={() => setShowPricing(false)}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                width: '2.5rem',
                height: '2.5rem',
                borderRadius: '50%',
                border: 'none',
                background: 'rgba(0, 0, 0, 0.1)',
                color: '#111827',
                fontSize: '1.25rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10,
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.2)'}
              onMouseOut={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.1)'}
            >
              ✕
            </button>

            <h2 style={{ textAlign: 'center', fontSize: '2.5rem', fontWeight: '800', color: '#111827', marginBottom: '1rem' }}>Simple Pricing</h2>
            <p style={{ textAlign: 'center', fontSize: '1.125rem', color: '#6b7280', marginBottom: '3rem', maxWidth: '600px', margin: '0 auto 3rem' }}>Choose the plan that works best for your business</p>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem' }}>
              <div style={{ padding: '2.5rem', background: '#f9fafb', borderRadius: '1rem', border: '1px solid #e5e7eb', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}>Starter</h3>
                <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>Perfect for testing</p>
                <div style={{ marginBottom: '1.5rem' }}>
                  <span style={{ fontSize: '3rem', fontWeight: '800', color: '#111827' }}>R0</span>
                  <span style={{ color: '#6b7280' }}>/month</span>
                </div>
                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem', textAlign: 'left' }}>
                  <li style={{ padding: '0.5rem 0', color: '#6b7280' }}>✓ Up to 10 products</li>
                  <li style={{ padding: '0.5rem 0', color: '#6b7280' }}>✓ Basic analytics</li>
                  <li style={{ padding: '0.5rem 0', color: '#6b7280' }}>✓ Customer management</li>
                  <li style={{ padding: '0.5rem 0', color: '#6b7280' }}>✓ Order tracking</li>
                </ul>
                <button onClick={() => { setShowPricing(false); handleCreateStore(); }} style={{ width: '100%', padding: '0.75rem', background: '#111827', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => e.target.style.background = '#1f2937'} onMouseOut={(e) => e.target.style.background = '#111827'}>Get Started</button>
              </div>
              
              <div style={{ padding: '2.5rem', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '1rem', border: 'none', textAlign: 'center', color: 'white', position: 'relative', transform: 'scale(1.05)', boxShadow: '0 10px 30px rgba(102, 126, 234, 0.3)' }}>
                <div style={{ position: 'absolute', top: '-12px', right: '20px', background: '#10b981', color: 'white', padding: '0.25rem 0.75rem', borderRadius: '999px', fontSize: '0.75rem', fontWeight: '700' }}>POPULAR</div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: '700', marginBottom: '0.5rem' }}>Professional</h3>
                <p style={{ opacity: 0.9, marginBottom: '1.5rem' }}>For growing businesses</p>
                <div style={{ marginBottom: '1.5rem' }}>
                  <span style={{ fontSize: '3rem', fontWeight: '800' }}>R299</span>
                  <span style={{ opacity: 0.9 }}>/month</span>
                </div>
                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem', textAlign: 'left' }}>
                  <li style={{ padding: '0.5rem 0', opacity: 0.95 }}>✓ Unlimited products</li>
                  <li style={{ padding: '0.5rem 0', opacity: 0.95 }}>✓ Advanced analytics</li>
                  <li style={{ padding: '0.5rem 0', opacity: 0.95 }}>✓ Custom branding</li>
                  <li style={{ padding: '0.5rem 0', opacity: 0.95 }}>✓ Priority support</li>
                  <li style={{ padding: '0.5rem 0', opacity: 0.95 }}>✓ Social media integration</li>
                </ul>
                <button onClick={() => { setShowPricing(false); handleCreateStore(); }} style={{ width: '100%', padding: '0.75rem', background: 'white', color: '#667eea', border: 'none', borderRadius: '0.5rem', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => { e.target.style.background = '#f9fafb'; e.target.style.transform = 'translateY(-2px)'; }} onMouseOut={(e) => { e.target.style.background = 'white'; e.target.style.transform = 'translateY(0)'; }}>Get Started</button>
              </div>
              
              <div style={{ padding: '2.5rem', background: '#f9fafb', borderRadius: '1rem', border: '1px solid #e5e7eb', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', marginBottom: '0.5rem' }}>Enterprise</h3>
                <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>For large operations</p>
                <div style={{ marginBottom: '1.5rem' }}>
                  <span style={{ fontSize: '3rem', fontWeight: '800', color: '#111827' }}>Custom</span>
                </div>
                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 2rem', textAlign: 'left' }}>
                  <li style={{ padding: '0.5rem 0', color: '#6b7280' }}>✓ Everything in Professional</li>
                  <li style={{ padding: '0.5rem 0', color: '#6b7280' }}>✓ Custom integrations</li>
                  <li style={{ padding: '0.5rem 0', color: '#6b7280' }}>✓ Dedicated support</li>
                  <li style={{ padding: '0.5rem 0', color: '#6b7280' }}>✓ Custom domain</li>
                  <li style={{ padding: '0.5rem 0', color: '#6b7280' }}>✓ API access</li>
                </ul>
                <button onClick={() => { setShowPricing(false); showAlert('Contact Sales', 'Get in touch with us at:\nsales@tradestack.app', 'info'); }} style={{ width: '100%', padding: '0.75rem', background: '#111827', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer', transition: 'all 0.2s' }} onMouseOver={(e) => e.target.style.background = '#1f2937'} onMouseOut={(e) => e.target.style.background = '#111827'}>Contact Sales</button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Demo Storefront Modal */}
      {showDemo && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 4000,
          padding: '2rem',
          overflow: 'auto'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '16px',
            maxWidth: '1200px',
            width: '100%',
            maxHeight: '90vh',
            overflow: 'auto',
            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)',
            position: 'relative'
          }}>
            {/* Close Button */}
            <button
              onClick={() => setShowDemo(false)}
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
                width: '2.5rem',
                height: '2.5rem',
                borderRadius: '50%',
                border: 'none',
                background: 'rgba(0, 0, 0, 0.1)',
                color: '#111827',
                fontSize: '1.25rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10,
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.2)'}
              onMouseOut={(e) => e.target.style.background = 'rgba(0, 0, 0, 0.1)'}
            >
              ✕
            </button>

            {/* Demo Storefront Header */}
            <div style={{
              background: '#ffffff',
              borderBottom: '1px solid #e5e7eb',
              padding: '1.5rem 2rem',
              position: 'sticky',
              top: 0,
              zIndex: 5
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.75rem', fontWeight: '700', color: '#111827' }}>Demo Store</h2>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <a href="https://facebook.com" target="_blank" rel="noopener" style={{ padding: '0.5rem 0.75rem', background: '#1877F2', color: 'white', borderRadius: '0.5rem', textDecoration: 'none', fontSize: '0.75rem', fontWeight: '600' }}>Facebook</a>
                  <a href="https://twitter.com" target="_blank" rel="noopener" style={{ padding: '0.5rem 0.75rem', background: '#1DA1F2', color: 'white', borderRadius: '0.5rem', textDecoration: 'none', fontSize: '0.75rem', fontWeight: '600' }}>Twitter</a>
                  <a href="https://instagram.com" target="_blank" rel="noopener" style={{ padding: '0.5rem 0.75rem', background: 'linear-gradient(45deg,#f58529,#dd2a7b,#8134af)', color: 'white', borderRadius: '0.5rem', textDecoration: 'none', fontSize: '0.75rem', fontWeight: '600' }}>Instagram</a>
                  <a href="https://wa.me" target="_blank" rel="noopener" style={{ padding: '0.5rem 0.75rem', background: '#25D366', color: 'white', borderRadius: '0.5rem', textDecoration: 'none', fontSize: '0.75rem', fontWeight: '600' }}>WhatsApp</a>
                </div>
              </div>
              <p style={{ margin: 0, color: '#6b7280', fontSize: '0.95rem' }}>Experience the power of TradeStack - Your complete e-commerce solution</p>
            </div>

            {/* Demo Hero */}
            <div style={{
              background: 'linear-gradient(to bottom, #f0f4ff, #e0e7ff)',
              padding: '3rem 2rem'
            }}>
              <div style={{ maxWidth: '1000px', margin: '0 auto', textAlign: 'center' }}>
                <h1 style={{ margin: '0 0 1rem 0', fontSize: '2.5rem', fontWeight: '800', color: '#111827' }}>Premium Products Collection</h1>
                <p style={{ margin: '0 0 2rem 0', fontSize: '1.125rem', color: '#6b7280' }}>Curated selection of quality items for your lifestyle</p>
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                  <button style={{ padding: '0.875rem 2rem', background: '#111827', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer' }}>Shop Now</button>
                  <button style={{ padding: '0.875rem 2rem', background: 'transparent', color: '#111827', border: '2px solid #e5e7eb', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer' }}>Learn More</button>
                </div>
              </div>
            </div>

            {/* Demo Products */}
            <div style={{ padding: '3rem 2rem', background: '#f9fafb' }}>
              <h2 style={{ margin: '0 0 2rem 0', fontSize: '2rem', fontWeight: '800', color: '#111827', textAlign: 'center' }}>Featured Products</h2>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '1.5rem',
                maxWidth: '1000px',
                margin: '0 auto'
              }}>
                {/* Product 1 */}
                <div style={{
                  background: 'white',
                  borderRadius: '0.75rem',
                  overflow: 'hidden',
                  border: '1px solid #e5e7eb',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}>
                  <div style={{ height: '200px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '3rem' }}>👕</div>
                  <div style={{ padding: '1rem' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.125rem', fontWeight: '600', color: '#111827' }}>Premium T-Shirt</h3>
                    <p style={{ margin: '0 0 0.75rem 0', fontSize: '1.5rem', fontWeight: '700', color: '#111827' }}>R299.99</p>
                    <button style={{ width: '100%', padding: '0.625rem', background: '#111827', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer' }}>Add to Cart</button>
                  </div>
                </div>

                {/* Product 2 */}
                <div style={{
                  background: 'white',
                  borderRadius: '0.75rem',
                  overflow: 'hidden',
                  border: '1px solid #e5e7eb'
                }}>
                  <div style={{ height: '200px', background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '3rem' }}>👟</div>
                  <div style={{ padding: '1rem' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.125rem', fontWeight: '600', color: '#111827' }}>Sport Sneakers</h3>
                    <p style={{ margin: '0 0 0.75rem 0', fontSize: '1.5rem', fontWeight: '700', color: '#111827' }}>R899.99</p>
                    <button style={{ width: '100%', padding: '0.625rem', background: '#111827', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer' }}>Add to Cart</button>
                  </div>
                </div>

                {/* Product 3 */}
                <div style={{
                  background: 'white',
                  borderRadius: '0.75rem',
                  overflow: 'hidden',
                  border: '1px solid #e5e7eb'
                }}>
                  <div style={{ height: '200px', background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '3rem' }}>⌚</div>
                  <div style={{ padding: '1rem' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.125rem', fontWeight: '600', color: '#111827' }}>Smart Watch</h3>
                    <p style={{ margin: '0 0 0.75rem 0', fontSize: '1.5rem', fontWeight: '700', color: '#111827' }}>R1,499.99</p>
                    <button style={{ width: '100%', padding: '0.625rem', background: '#111827', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer' }}>Add to Cart</button>
                  </div>
                </div>

                {/* Product 4 */}
                <div style={{
                  background: 'white',
                  borderRadius: '0.75rem',
                  overflow: 'hidden',
                  border: '1px solid #e5e7eb'
                }}>
                  <div style={{ height: '200px', background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '3rem' }}>🎒</div>
                  <div style={{ padding: '1rem' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.125rem', fontWeight: '600', color: '#111827' }}>Travel Backpack</h3>
                    <p style={{ margin: '0 0 0.75rem 0', fontSize: '1.5rem', fontWeight: '700', color: '#111827' }}>R599.99</p>
                    <button style={{ width: '100%', padding: '0.625rem', background: '#111827', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: '600', cursor: 'pointer' }}>Add to Cart</button>
                  </div>
                </div>
              </div>
            </div>

            {/* Demo Features */}
            <div style={{ padding: '3rem 2rem', background: '#ffffff' }}>
              <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
                <h2 style={{ margin: '0 0 2rem 0', fontSize: '2rem', fontWeight: '800', color: '#111827', textAlign: 'center' }}>Why Choose TradeStack?</h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem' }}>
                  <div>
                    <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🚀</div>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: '700', color: '#111827' }}>Quick Setup</h3>
                    <p style={{ margin: 0, color: '#6b7280', lineHeight: '1.6' }}>Launch your online store in minutes. No technical skills required.</p>
                  </div>
                  <div>
                    <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🛒</div>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: '700', color: '#111827' }}>Complete E-commerce</h3>
                    <p style={{ margin: 0, color: '#6b7280', lineHeight: '1.6' }}>Cart, checkout, payments, and order tracking - all built-in.</p>
                  </div>
                  <div>
                    <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>📱</div>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: '700', color: '#111827' }}>Social Integration</h3>
                    <p style={{ margin: 0, color: '#6b7280', lineHeight: '1.6' }}>Connect your social media and expand your reach instantly.</p>
                  </div>
                  <div>
                    <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>💳</div>
                    <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.25rem', fontWeight: '700', color: '#111827' }}>Multiple Payments</h3>
                    <p style={{ margin: 0, color: '#6b7280', lineHeight: '1.6' }}>Accept PayPal, cards, EFT, CashSend, and cash on delivery.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* CTA Section */}
            <div style={{ padding: '3rem 2rem', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', textAlign: 'center' }}>
              <h2 style={{ margin: '0 0 1rem 0', fontSize: '2rem', fontWeight: '800' }}>Ready to Start Selling?</h2>
              <p style={{ margin: '0 0 2rem 0', fontSize: '1.125rem', opacity: 0.9 }}>Join thousands of store owners who trust TradeStack</p>
              <button
                onClick={() => {
                  setShowDemo(false)
                  setShowGetStarted(true)
                }}
                style={{
                  padding: '1rem 3rem',
                  background: 'white',
                  color: '#667eea',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontSize: '1.125rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)'
                }}
              >
                Get Started Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modern Dialog Component */}
      {showDialog && (
        <div className="modal-backdrop" style={{ zIndex: 4000 }}>
          <div className="modal" style={{ maxWidth: '28rem', padding: 0, overflow: 'hidden' }}>
            <div style={{ 
              padding: '1.5rem', 
              background: dialogConfig.type === 'success' ? 'linear-gradient(135deg, #10b981, #059669)' : dialogConfig.type === 'error' ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'linear-gradient(135deg, #3b82f6, #2563eb)',
              color: 'white',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>
                {dialogConfig.type === 'success' ? '✅' : dialogConfig.type === 'error' ? '❌' : 'ℹ️'}
              </div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '700' }}>{dialogConfig.title}</h3>
            </div>
            <div style={{ padding: '1.5rem' }}>
              <p style={{ margin: 0, color: '#111827', fontSize: '0.95rem', lineHeight: '1.6', textAlign: 'center', whiteSpace: 'pre-line' }}>
                {dialogConfig.message}
              </p>
            </div>
            <div style={{ padding: '1rem 1.5rem', background: '#f9fafb', display: 'flex', justifyContent: 'center' }}>
              <button 
                onClick={() => setShowDialog(false)}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: dialogConfig.type === 'success' ? 'linear-gradient(135deg, #10b981, #059669)' : dialogConfig.type === 'error' ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'linear-gradient(135deg, #3b82f6, #2563eb)',
                  border: 'none',
                  borderRadius: '0.5rem',
                  color: 'white',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  minWidth: '8rem'
                }}
                onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Features Modal */}
      {showFeaturesModal && (
        <div 
          className="modal-backdrop" 
          style={{ zIndex: 4000 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowFeaturesModal(false)
          }}
        >
          <div className="modal" style={{ maxWidth: '1000px', padding: 0, overflow: 'hidden', maxHeight: '90vh' }}>
            {/* Header */}
            <div style={{ 
              padding: '2rem', 
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              position: 'relative'
            }}>
              <button
                onClick={() => setShowFeaturesModal(false)}
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  width: '2.5rem',
                  height: '2.5rem',
                  borderRadius: '50%',
                  border: 'none',
                  background: 'rgba(255, 255, 255, 0.2)',
                  color: 'white',
                  fontSize: '1.25rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                  backdropFilter: 'blur(10px)'
                }}
                onMouseOver={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.3)'}
                onMouseOut={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.2)'}
              >
                ✕
              </button>
              <h2 style={{ margin: '0 0 0.5rem', fontSize: '2.5rem', fontWeight: '800', textAlign: 'center' }}>
                Powerful Features
              </h2>
              <p style={{ margin: 0, fontSize: '1.125rem', opacity: 0.95, textAlign: 'center' }}>
                Everything you need to run your online store successfully
              </p>
            </div>

            {/* Content */}
            <div style={{ 
              padding: '2rem', 
              overflowY: 'auto', 
              maxHeight: 'calc(90vh - 150px)',
              background: '#fafbfc'
            }}>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', 
                gap: '1.5rem' 
              }}>
                {/* Feature 1 */}
                <div style={{ 
                  padding: '2rem', 
                  background: '#ffffff', 
                  borderRadius: '1rem', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.1)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.05)'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛒</div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', marginBottom: '0.75rem' }}>
                    Full E-Commerce
                  </h3>
                  <p style={{ color: '#6b7280', margin: '0 0 1rem', lineHeight: '1.6' }}>
                    Complete shopping cart with multiple payment methods including PayPal, CashSend, COD, Credit Card, and EFT
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#6b7280', lineHeight: '1.8' }}>
                    <li>Shopping cart management</li>
                    <li>Multiple payment options</li>
                    <li>Secure checkout process</li>
                    <li>Order confirmation emails</li>
                  </ul>
                </div>

                {/* Feature 2 */}
                <div style={{ 
                  padding: '2rem', 
                  background: '#ffffff', 
                  borderRadius: '1rem', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.1)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.05)'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', marginBottom: '0.75rem' }}>
                    Order Management
                  </h3>
                  <p style={{ color: '#6b7280', margin: '0 0 1rem', lineHeight: '1.6' }}>
                    Track orders, manage delivery/collection, update customers, and monitor order progress in real-time
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#6b7280', lineHeight: '1.8' }}>
                    <li>Real-time order tracking</li>
                    <li>Delivery & collection options</li>
                    <li>Status updates & notifications</li>
                    <li>Order history & analytics</li>
                  </ul>
                </div>

                {/* Feature 3 */}
                <div style={{ 
                  padding: '2rem', 
                  background: '#ffffff', 
                  borderRadius: '1rem', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.1)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.05)'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📊</div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', marginBottom: '0.75rem' }}>
                    Dashboard Analytics
                  </h3>
                  <p style={{ color: '#6b7280', margin: '0 0 1rem', lineHeight: '1.6' }}>
                    Live metrics, financial projections, stock trends, and comprehensive insights to grow your business
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#6b7280', lineHeight: '1.8' }}>
                    <li>Live sales metrics</li>
                    <li>Revenue projections</li>
                    <li>Inventory monitoring</li>
                    <li>Performance insights</li>
                  </ul>
                </div>

                {/* Feature 4 */}
                <div style={{ 
                  padding: '2rem', 
                  background: '#ffffff', 
                  borderRadius: '1rem', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.1)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.05)'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎨</div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', marginBottom: '0.75rem' }}>
                    Customizable Design
                  </h3>
                  <p style={{ color: '#6b7280', margin: '0 0 1rem', lineHeight: '1.6' }}>
                    Brand your store with custom colors, hero images, logo upload, and social media integration
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#6b7280', lineHeight: '1.8' }}>
                    <li>Custom brand colors</li>
                    <li>Logo & hero image upload</li>
                    <li>Social media links</li>
                    <li>Theme customization</li>
                  </ul>
                </div>

                {/* Feature 5 */}
                <div style={{ 
                  padding: '2rem', 
                  background: '#ffffff', 
                  borderRadius: '1rem', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.1)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.05)'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👥</div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', marginBottom: '0.75rem' }}>
                    Customer Management
                  </h3>
                  <p style={{ color: '#6b7280', margin: '0 0 1rem', lineHeight: '1.6' }}>
                    Save customer details, chat messaging, order history, and build lasting relationships with your clients
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#6b7280', lineHeight: '1.8' }}>
                    <li>Customer database</li>
                    <li>Live chat messaging</li>
                    <li>Purchase history</li>
                    <li>Customer profiles</li>
                  </ul>
                </div>

                {/* Feature 6 */}
                <div style={{ 
                  padding: '2rem', 
                  background: '#ffffff', 
                  borderRadius: '1rem', 
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.1)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.05)'
                }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📱</div>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827', marginBottom: '0.75rem' }}>
                    Mobile Responsive
                  </h3>
                  <p style={{ color: '#6b7280', margin: '0 0 1rem', lineHeight: '1.6' }}>
                    Beautiful storefront that works perfectly on all devices - desktop, tablet, and mobile
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#6b7280', lineHeight: '1.8' }}>
                    <li>Responsive design</li>
                    <li>Touch-optimized interface</li>
                    <li>Fast mobile performance</li>
                    <li>Cross-device compatibility</li>
                  </ul>
                </div>
              </div>

              {/* CTA Section */}
              <div style={{ 
                marginTop: '2rem', 
                padding: '2rem', 
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
                borderRadius: '1rem',
                textAlign: 'center',
                color: 'white'
              }}>
                <h3 style={{ margin: '0 0 1rem', fontSize: '1.75rem', fontWeight: '700' }}>
                  Ready to Start Selling?
                </h3>
                <p style={{ margin: '0 0 1.5rem', fontSize: '1.125rem', opacity: 0.95 }}>
                  Join thousands of store owners who trust TradeStack
                </p>
                <button
                  onClick={() => {
                    setShowFeaturesModal(false)
                    setShowGetStarted(true)
                  }}
                  style={{
                    padding: '1rem 2.5rem',
                    background: 'white',
                    color: '#667eea',
                    border: 'none',
                    borderRadius: '0.5rem',
                    fontSize: '1.125rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.transform = 'translateY(-2px)'
                    e.target.style.boxShadow = '0 15px 35px rgba(0, 0, 0, 0.3)'
                  }}
                  onMouseOut={(e) => {
                    e.target.style.transform = 'translateY(0)'
                    e.target.style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.2)'
                  }}
                >
                  Get Started Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Approved Stores Modal */}
      {showApprovedStoresModal && (
        <div 
          className="modal-backdrop" 
          style={{ zIndex: 4000 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowApprovedStoresModal(false)
          }}
        >
          <div className="modal" style={{ maxWidth: '900px', padding: 0, overflow: 'hidden', maxHeight: '90vh' }}>
            {/* Header */}
            <div style={{ 
              padding: '2rem', 
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: 'white',
              position: 'relative'
            }}>
              <button
                onClick={() => setShowApprovedStoresModal(false)}
                style={{
                  position: 'absolute',
                  top: '1rem',
                  right: '1rem',
                  width: '2.5rem',
                  height: '2.5rem',
                  borderRadius: '50%',
                  border: 'none',
                  background: 'rgba(255, 255, 255, 0.2)',
                  color: 'white',
                  fontSize: '1.25rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.2s',
                  backdropFilter: 'blur(10px)'
                }}
                onMouseOver={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.3)'}
                onMouseOut={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.2)'}
              >
                ✕
              </button>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
                <div style={{ fontSize: '2.5rem' }}>✓</div>
                <div>
                  <h2 style={{ margin: '0 0 0.25rem', fontSize: '2.5rem', fontWeight: '800' }}>
                    Approved Stores
                  </h2>
                  <p style={{ margin: 0, fontSize: '1.125rem', opacity: 0.95 }}>
                    {allStores.filter(s => s.status === 'Active').length} active stores on TradeStack
                  </p>
                </div>
              </div>
            </div>

            {/* Content */}
            <div style={{ 
              padding: '2rem', 
              overflowY: 'auto', 
              maxHeight: 'calc(90vh - 180px)',
              background: '#f9fafb'
            }}>
              {allStores.length === 0 ? (
                <div style={{ 
                  textAlign: 'center', 
                  padding: '3rem 1rem',
                  color: '#6b7280'
                }}>
                  <div style={{ fontSize: '4rem', marginBottom: '1rem', opacity: 0.5 }}>🏪</div>
                  <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.5rem', color: '#111827' }}>No stores yet</h3>
                  <p style={{ margin: 0 }}>Be the first to register your store on TradeStack!</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {allStores.map((store, index) => (
                    <div 
                      key={store.id || index}
                      style={{ 
                        background: 'white',
                        borderRadius: '0.75rem',
                        padding: '1.5rem',
                        border: '1px solid #e5e7eb',
                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.05)',
                        transition: 'all 0.2s',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1.25rem'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)'
                        e.currentTarget.style.boxShadow = '0 8px 16px rgba(0, 0, 0, 0.1)'
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)'
                        e.currentTarget.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.05)'
                      }}
                    >
                      {/* Store Logo/Icon */}
                      <div style={{
                        width: '60px',
                        height: '60px',
                        borderRadius: '0.75rem',
                        background: store.logo ? `url(${store.logo}) center/cover` : 'linear-gradient(135deg, #667eea, #764ba2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.75rem',
                        color: 'white',
                        fontWeight: '700',
                        flexShrink: 0,
                        border: '2px solid #e5e7eb'
                      }}>
                        {!store.logo && (store.name ? store.name.charAt(0).toUpperCase() : '🏪')}
                      </div>

                      {/* Store Info */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                          <h3 style={{ 
                            margin: 0, 
                            fontSize: '1.25rem', 
                            fontWeight: '700', 
                            color: '#111827',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {store.name}
                          </h3>
                          <span style={{
                            padding: '0.25rem 0.75rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            background: store.status === 'Active' ? '#d1fae5' : '#fee2e2',
                            color: store.status === 'Active' ? '#065f46' : '#991b1b'
                          }}>
                            {store.status || 'Active'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.875rem', color: '#6b7280', marginBottom: '0.5rem' }}>
                          <span style={{ fontWeight: '500' }}>Owner:</span> {store.owner || 'Store Owner'}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                          <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                            <span style={{ fontWeight: '500' }}>Public ID:</span>{' '}
                            <code style={{ 
                              background: '#f3f4f6', 
                              padding: '0.125rem 0.5rem', 
                              borderRadius: '0.25rem',
                              fontSize: '0.8125rem',
                              color: '#667eea'
                            }}>
                              {store.publicId}
                            </code>
                          </div>
                          <div style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                            <span style={{ fontWeight: '500' }}>Registered:</span> {store.created || 'N/A'}
                          </div>
                        </div>
                      </div>

                      {/* Visit Store Button */}
                      <button
                        onClick={() => {
                          window.open(`https://tradestack.app/${store.publicId}`, '_blank')
                        }}
                        style={{
                          padding: '0.625rem 1.25rem',
                          background: 'linear-gradient(135deg, #667eea, #764ba2)',
                          color: 'white',
                          border: 'none',
                          borderRadius: '0.5rem',
                          fontSize: '0.875rem',
                          fontWeight: '600',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          whiteSpace: 'nowrap',
                          flexShrink: 0
                        }}
                        onMouseOver={(e) => {
                          e.target.style.transform = 'translateY(-2px)'
                          e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)'
                        }}
                        onMouseOut={(e) => {
                          e.target.style.transform = 'translateY(0)'
                          e.target.style.boxShadow = 'none'
                        }}
                      >
                        Visit Store →
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Stats Footer */}
              {allStores.length > 0 && (
                <div style={{ 
                  marginTop: '2rem',
                  padding: '1.5rem',
                  background: 'white',
                  borderRadius: '0.75rem',
                  border: '1px solid #e5e7eb',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '1.5rem',
                  textAlign: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: '2rem', fontWeight: '800', color: '#667eea' }}>
                      {allStores.length}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.25rem' }}>
                      Total Stores
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '2rem', fontWeight: '800', color: '#10b981' }}>
                      {allStores.filter(s => s.status === 'Active').length}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.25rem' }}>
                      Active Stores
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '2rem', fontWeight: '800', color: '#f59e0b' }}>
                      {allStores.filter(s => s.created === new Date().toISOString().split('T')[0]).length}
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#6b7280', marginTop: '0.25rem' }}>
                      Registered Today
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer CTA */}
            <div style={{ 
              padding: '1.5rem 2rem', 
              background: 'white',
              borderTop: '1px solid #e5e7eb',
              display: 'flex',
              justifyContent: 'center',
              gap: '1rem'
            }}>
              <button
                onClick={() => {
                  setShowApprovedStoresModal(false)
                  setShowGetStarted(true)
                }}
                style={{
                  padding: '0.875rem 2rem',
                  background: 'linear-gradient(135deg, #10b981, #059669)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontSize: '1rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-2px)'
                  e.target.style.boxShadow = '0 8px 16px rgba(16, 185, 129, 0.3)'
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)'
                  e.target.style.boxShadow = 'none'
                }}
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
