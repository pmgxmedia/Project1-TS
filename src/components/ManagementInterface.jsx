import { useMemo, useState, useEffect } from 'react'
import { updateStore as apiUpdateStore, fetchProducts, createProduct as apiCreateProduct, updateProduct as apiUpdateProduct, deleteProduct as apiDeleteProduct, fetchOrders, fetchCustomers } from '../lib/api'
import DeliveryHub from './DeliveryHub'
import './ManagementInterface.css'

const sections = [
  { key: 'dashboard', label: 'Dashboard', icon: '📊' },
  { key: 'inventory', label: 'Inventory', icon: '📦' },
  { key: 'orders', label: 'Orders', icon: '🧾' },
  { key: 'customers', label: 'Customers', icon: '👥' },
  { key: 'delivery', label: 'Delivery Hub', icon: '🚚' },
  { key: 'settings', label: 'Store Settings', icon: '⚙️' },
  { key: 'share', label: 'Share Store', icon: '🔗' },
  { key: 'preview', label: 'Preview', icon: '🪟' },
]

function Sparkline({ points = [5,8,6,9,7,11,10,9,12], color = '#6b8bff' }) {
  const path = useMemo(() => {
    if (!points.length) return ''
    const w = 120, h = 36
    const max = Math.max(...points), min = Math.min(...points)
    const scaleX = (i) => (i/(points.length-1))*w
    const scaleY = (v) => h - ((v-min)/(max-min || 1))*h
    return points.map((v,i) => `${i===0?'M':'L'} ${scaleX(i).toFixed(1)} ${scaleY(v).toFixed(1)}`).join(' ')
  }, [points])
  return (
    <svg width="120" height="36" viewBox="0 0 120 36" className="spark">
      <path d={path} fill="none" stroke={color} strokeWidth="2" />
    </svg>
  )
}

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

export default function ManagementInterface({ onExit, store, onAdminAccess }) {
  const [active, setActive] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [showAddProductModal, setShowAddProductModal] = useState(false)
  const [showEditProductModal, setShowEditProductModal] = useState(false)
  const [showProductViewModal, setShowProductViewModal] = useState(false)
  const [viewingProduct, setViewingProduct] = useState(null)
  const [productComment, setProductComment] = useState('')
  const [productLikes, setProductLikes] = useState({})
  const [productFeedback, setProductFeedback] = useState({})
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [isVideoPlaying, setIsVideoPlaying] = useState(false)
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [newProduct, setNewProduct] = useState({ name: '', sku: '', stock: 0, price: '', status: 'Active', category: '', image: null, images: [], video: null, hidden: false })
  const [editingProduct, setEditingProduct] = useState(null)
  const [editingOrder, setEditingOrder] = useState(null)
  const [showEditOrderModal, setShowEditOrderModal] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  const [exportingOrder, setExportingOrder] = useState(null)
  const [showChatModal, setShowChatModal] = useState(false)
  const [activeChatCustomer, setActiveChatCustomer] = useState(null)
  const [chatMessage, setChatMessage] = useState('')
  const [customerChats, setCustomerChats] = useState({})
  const [themeColor, setThemeColor] = useState('#3b82f6')
  const [liveStockTrend, setLiveStockTrend] = useState([])
  const [financialProjection, setFinancialProjection] = useState({ daily: 0, weekly: 0, monthly: 0, avgOrderValue: 0, trend: 'stable' })
  const [currentPage, setCurrentPage] = useState(1)
  const [productsPerPage] = useState(6)
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(`cart_${store?.id || 'guest'}`)
      if (saved) {
        const parsed = JSON.parse(saved)
        // Validate data isn't corrupted
        if (Array.isArray(parsed)) {
          return parsed
        }
      }
    } catch (err) {
      console.error('Failed to load cart from localStorage:', err)
      // Clear corrupted data
      try {
        localStorage.removeItem(`cart_${store?.id || 'guest'}`)
      } catch (e) {
        // Ignore cleanup errors
      }
    }
    return []
  })
  const [showCartModal, setShowCartModal] = useState(false)
  const [checkoutStep, setCheckoutStep] = useState('cart') // 'cart', 'details', 'payment'
  const [paymentMethod, setPaymentMethod] = useState('')
  const [deliveryMethod, setDeliveryMethod] = useState('') // 'delivery' or 'collection'
  const [customerDetails, setCustomerDetails] = useState(() => {
    const saved = localStorage.getItem(`customerDetails_${store?.id || 'guest'}`)
    return saved ? JSON.parse(saved) : { name: '', email: '', phone: '', address: '' }
  })
  const [savedCustomerDetails, setSavedCustomerDetails] = useState(null)
  const [saveDetailsForFuture, setSaveDetailsForFuture] = useState(false)
  const [showTrackOrderModal, setShowTrackOrderModal] = useState(false)
  const [trackingOrderId, setTrackingOrderId] = useState('')
  const [trackedOrder, setTrackedOrder] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [showInfoModal, setShowInfoModal] = useState(false)
  const [infoModalContent, setInfoModalContent] = useState({ title: '', content: '' })
  const [socialLinks, setSocialLinks] = useState({
    facebook: '',
    twitter: '',
    instagram: '',
    tiktok: '',
    youtube: '',
    whatsapp: ''
  })
  const [invites, setInvites] = useState([])
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteMessage, setInviteMessage] = useState('')
  const [sendingInvite, setSendingInvite] = useState(false)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })
  const [heroSettings, setHeroSettings] = useState({
    title: store?.hero_title || 'Discover Quality Products',
    subtitle: store?.hero_subtitle || 'Curated collection of premium items for your lifestyle',
    image: store?.hero_image || ''
  })
  const [storeLogo, setStoreLogo] = useState(store?.logo || '')
  const [storeId, setStoreId] = useState(store?.id || null)
  const [adminDetails, setAdminDetails] = useState({
    ownerName: store?.owner || '',
    email: store?.email || '',
    phone: store?.phone || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [savingAdminDetails, setSavingAdminDetails] = useState(false)
  const [isInitialLoad, setIsInitialLoad] = useState(true)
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

  // Update state when store prop changes (e.g., after fetching from backend)
  useEffect(() => {
    if (store) {
      if (store.logo !== undefined) setStoreLogo(store.logo)
      if (store.id !== undefined) setStoreId(store.id)
      if (store.hero_title !== undefined || store.hero_subtitle !== undefined || store.hero_image !== undefined) {
        setHeroSettings({
          title: store.hero_title || 'Discover Quality Products',
          subtitle: store.hero_subtitle || 'Curated collection of premium items for your lifestyle',
          image: store.hero_image || ''
        })
      }
      setIsInitialLoad(false)
    }
  }, [store])

  // Check localStorage health on mount
  useEffect(() => {
    const checkLocalStorageHealth = () => {
      try {
        // Test if we can write to localStorage
        const testKey = '__test__'
        localStorage.setItem(testKey, 'test')
        localStorage.removeItem(testKey)
      } catch (err) {
        console.error('localStorage health check failed:', err)
        if (err.name === 'QuotaExceededError') {
          // Storage is full, let's clean up old data
          console.warn('localStorage quota exceeded, clearing old store data...')
          try {
            // Clear only this store's data, not everything
            const storeId = store?.id || 'guest'
            localStorage.removeItem(`cart_${storeId}`)
            localStorage.removeItem(`orders_${storeId}`)
            localStorage.removeItem(`customers_${storeId}`)
            localStorage.removeItem(`customerDetails_${storeId}`)
            setToast({ 
              show: true, 
              message: '⚠️ Storage cleared to free up space', 
              type: 'error' 
            })
            setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000)
          } catch (e) {
            console.error('Failed to clear localStorage:', e)
          }
        }
      }
    }
    checkLocalStorageHealth()
  }, [store?.id])

  // Persist hero settings to backend when they change (debounced)
  useEffect(() => {
    if (!storeId || isInitialLoad) return
    const timer = setTimeout(() => {
      console.log('💾 Saving hero settings to backend:', heroSettings)
      apiUpdateStore(storeId, { 
        hero_title: heroSettings.title,
        hero_subtitle: heroSettings.subtitle,
        hero_image: heroSettings.image
      }).catch(err => {
        console.warn('Failed to save hero settings:', err.message)
      })
    }, 1000) // Debounce for 1 second
    return () => clearTimeout(timer)
  }, [heroSettings, storeId, isInitialLoad])

  // Load products from backend - filtered by store ID
  useEffect(() => {
    if (!storeId) {
      setInventory([])
      return
    }
    
    console.log('📦 Loading inventory for store:', storeId)
    fetchProducts(storeId).then(products => {
      console.log('📦 Loaded products from backend:', products)
      if (products && products.length > 0) {
        const mapped = products.map(p => ({
          id: p.sku || p.id,
          sku: p.sku,
          name: p.title,
          stock: p.metadata?.stock || 0,
          price: parseFloat(p.price) || 0,
          status: p.metadata?.status || 'Active',
          category: p.metadata?.category || 'Uncategorized',
          image: p.images?.[0] || null,
          images: p.images || [],
          video: p.metadata?.video || null,
          hidden: p.metadata?.hidden || false,
          views: p.metadata?.views || 0,
          description: p.description || '',
          productId: p.id // Keep the database ID for updates
        }));
        
        // Check for any duplicate IDs and log warning
        const ids = mapped.map(p => p.id);
        const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
        if (duplicates.length > 0) {
          console.warn('⚠️ Duplicate product IDs detected:', duplicates);
          // Use productId as fallback for duplicates to ensure uniqueness
          const uniqueMapped = mapped.map((p, idx) => {
            if (duplicates.includes(p.id)) {
              return { ...p, id: p.productId };
            }
            return p;
          });
          setInventory(uniqueMapped);
        } else {
          setInventory(mapped);
        }
      } else {
        setInventory([])
      }
    }).catch(err => {
      console.warn('Failed to load products:', err.message);
      setInventory([])
    });
  }, [storeId]);
  
  // Load orders from backend for the specific store
  useEffect(() => {
    if (!storeId) {
      setOrdersLoading(false)
      return
    }
    
    setOrdersLoading(true)
    fetchOrders(storeId)
      .then(backendOrders => {
        console.log('🧾 Loaded orders from backend:', backendOrders)
        if (backendOrders && backendOrders.length > 0) {
          const transformed = backendOrders.map(o => {
            const metadata = o.metadata || {}
            const deliveryMethod = o.delivery_status ? 'Delivery' : (metadata.delivery_method || 'Collection')
            const collectionStatus = o.delivery_status || metadata.collection_status || 'Pending'
            
            let progress = 0
            if (o.status === 'fulfilled' || collectionStatus === 'Delivered') progress = 100
            else if (o.status === 'paid' || collectionStatus === 'Out for Delivery' || collectionStatus === 'Ready to Collect') progress = 75
            else if (o.status === 'pending') progress = 50
            
            return {
              id: o.order_number || `ORD-${o.id}`,
              customer: metadata.customer_name || 'Customer',
              total: parseFloat(o.total) || 0,
              status: o.status?.charAt(0).toUpperCase() + o.status?.slice(1) || 'Pending',
              date: new Date(o.created_at).toISOString().split('T')[0],
              deliveryMethod,
              collectionStatus,
              progress,
              orderId: o.id
            }
          })
          setOrders(transformed)
        } else {
          setOrders([])
        }
      })
      .catch(err => {
        console.warn('Failed to load orders from backend:', err.message)
        setOrders([])
      })
      .finally(() => {
        setOrdersLoading(false)
      })
  }, [storeId])

  // Load customers from backend for the specific store - MUST PERSIST
  useEffect(() => {
    if (!storeId) {
      console.warn('⚠️ Cannot load customers: storeId is missing')
      return
    }
    
    console.log('📥 Loading customers for store:', storeId)
    
    fetchCustomers(storeId)
      .then(backendCustomers => {
        console.log('👥 Loaded customers from backend:', backendCustomers)
        
        if (backendCustomers && backendCustomers.length > 0) {
          const transformed = backendCustomers.map(c => {
            const metadata = c.metadata || {}
            return {
              id: `CUS-${c.id.substring(0, 8)}`,
              dbId: c.id, // CRITICAL: Keep database ID for updates
              name: c.name || 'Customer',
              email: c.email || '',
              phone: metadata.phone || '',
              orders: metadata.orders || 0,
              value: parseFloat(metadata.value) || 0,
              satisfaction: metadata.satisfaction || '',
              comments: metadata.comments || ''
            }
          })
          setCustomers(transformed)
          console.log(`✅ Successfully loaded ${transformed.length} customers`)
        } else {
          console.log('ℹ️ No customers found for this store yet')
          setCustomers([]) // Clear any old data
        }
      })
      .catch(err => {
        console.error('❌ Failed to load customers from backend:', err.message)
        // Don't clear customers on error - keep what we have
      })
  }, [storeId]) // Re-run whenever storeId changes

  // Load saved customer details from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('tradestack_customer_details')
      if (saved) {
        const parsedDetails = JSON.parse(saved)
        setSavedCustomerDetails(parsedDetails)
      }
    } catch (error) {
      console.error('Failed to load saved customer details:', error)
    }
  }, [])

  // Initialize inventory as empty - will be loaded from database per store
  const [inventory, setInventory] = useState([])

  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)

  // Initialize customers state as empty - will be loaded from database
  const [customers, setCustomers] = useState([])

  // Dynamic categories from inventory
  const productCategories = useMemo(() => {
    const categoryMap = {}
    inventory.filter(i => !i.hidden && i.status === 'Active').forEach(product => {
      const cat = product.category || 'Uncategorized'
      if (!categoryMap[cat]) {
        categoryMap[cat] = { name: cat, count: 0, icon: getCategoryIcon(cat) }
      }
      categoryMap[cat].count++
    })
    return Object.values(categoryMap)
  }, [inventory])

  // Filtered and paginated products
  const filteredProducts = useMemo(() => {
    let active = inventory.filter(i => !i.hidden && i.status === 'Active')
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      active = active.filter(product => 
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query) ||
        (product.description && product.description.toLowerCase().includes(query))
      )
    }
    
    // Apply category filter
    if (selectedCategory === 'All') return active
    return active.filter(p => p.category === selectedCategory)
  }, [inventory, selectedCategory, searchQuery])

  const paginatedProducts = useMemo(() => {
    const indexOfLastProduct = currentPage * productsPerPage
    const indexOfFirstProduct = indexOfLastProduct - productsPerPage
    return filteredProducts.slice(indexOfFirstProduct, indexOfLastProduct)
  }, [filteredProducts, currentPage, productsPerPage])

  const totalPages = Math.ceil(filteredProducts.length / productsPerPage)

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber)
    // Scroll to products section
    const productsSection = document.querySelector('.storefront-products-grid')
    if (productsSection) {
      productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleCategoryFilter = (category) => {
    setSelectedCategory(category)
    setCurrentPage(1) // Reset to first page when filter changes
  }

  // Persist cart to localStorage whenever it changes
  useEffect(() => {
    if (store?.id) {
      try {
        const cartData = JSON.stringify(cart)
        // Check if data size is reasonable (< 4MB to be safe with 5MB limit)
        if (cartData.length > 4 * 1024 * 1024) {
          console.warn('Cart data too large, skipping localStorage')
          return
        }
        localStorage.setItem(`cart_${store.id}`, cartData)
      } catch (err) {
        console.error('Failed to save cart to localStorage:', err.message)
        // If quota exceeded, try to clear old data
        if (err.name === 'QuotaExceededError') {
          try {
            // Keep only essential cart data (remove images if present)
            const lightCart = cart.map(item => ({
              id: item.id,
              name: item.name,
              price: item.price,
              quantity: item.quantity,
              stock: item.stock
            }))
            localStorage.setItem(`cart_${store.id}`, JSON.stringify(lightCart))
          } catch (e) {
            console.error('Failed to save lightweight cart:', e.message)
          }
        }
      }
    }
  }, [cart, store?.id])

  // Persist orders to localStorage whenever they change
  useEffect(() => {
    if (store?.id) {
      try {
        const ordersData = JSON.stringify(orders)
        if (ordersData.length > 4 * 1024 * 1024) {
          console.warn('Orders data too large, keeping only recent orders')
          // Keep only last 50 orders
          const recentOrders = orders.slice(-50)
          localStorage.setItem(`orders_${store.id}`, JSON.stringify(recentOrders))
          return
        }
        localStorage.setItem(`orders_${store.id}`, ordersData)
      } catch (err) {
        console.error('Failed to save orders to localStorage:', err.message)
      }
    }
  }, [orders, store?.id])

  // Persist customer details when they change
  useEffect(() => {
    if (saveDetailsForFuture && store?.id) {
      localStorage.setItem(`customerDetails_${store.id}`, JSON.stringify(customerDetails))
    }
  }, [customerDetails, saveDetailsForFuture, store?.id])

  // Note: Customers are now stored in database only, not localStorage
  // This ensures each store only sees their own customers from the database

  // Cart functions
  const addToCart = (product) => {
    try {
      setCart(prev => {
        const existingItem = prev.find(item => item.id === product.id)
        if (existingItem) {
          return prev.map(item => 
            item.id === product.id 
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        }
        return [...prev, { ...product, quantity: 1 }]
      })
      // Show success toast
      setToast({ show: true, message: `✓ ${product.name} added to cart`, type: 'success' })
      setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000)
    } catch (err) {
      console.error('Failed to add to cart:', err)
      setToast({ show: true, message: '✗ Failed to add item to cart', type: 'error' })
      setTimeout(() => setToast({ show: false, message: '', type: 'error' }), 3000)
    }
  }

  const removeFromCart = (productId) => {
    setCart(prev => prev.filter(item => item.id !== productId))
  }

  const handleHeroImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        const newImage = reader.result
        setHeroSettings({...heroSettings, image: newImage})
        // Persist to backend
        if (storeId) {
          apiUpdateStore(storeId, { hero_image: newImage }).catch(err => {
            console.warn('Failed to save hero image:', err.message)
          })
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        const newLogo = reader.result
        setStoreLogo(newLogo)
        // Persist to backend
        if (storeId) {
          apiUpdateStore(storeId, { logo: newLogo }).catch(err => {
            console.warn('Failed to save logo:', err.message)
          })
        }
      }
      reader.readAsDataURL(file)
    }
  }

  const updateQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId)
      return
    }
    setCart(prev => prev.map(item => 
      item.id === productId ? { ...item, quantity: newQuantity } : item
    ))
  }

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  // Load saved customer details when component mounts
  useEffect(() => {
    try {
      const saved = localStorage.getItem('tradestack_customer_details')
      if (saved) {
        const details = JSON.parse(saved)
        setSavedCustomerDetails(details)
      }
    } catch (error) {
      console.error('Failed to load saved customer details:', error)
    }
  }, [])

  // Function to clear cart
  const clearCart = () => {
    setCart([])
    if (store?.id) {
      localStorage.removeItem(`cart_${store.id}`)
    }
  }

  // Function to update cart item quantity
  const updateCartQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(productId)
    } else {
      setCart(prev => prev.map(item => 
        item.id === productId 
          ? { ...item, quantity: newQuantity }
          : item
      ))
    }
  }

  const handleCheckout = async () => {
    if (checkoutStep === 'cart') {
      setCheckoutStep('details')
    } else if (checkoutStep === 'details' && deliveryMethod) {
      // Validate address only if delivery is selected
      if (deliveryMethod === 'delivery' && !customerDetails.address) {
        showAlert('Address Required', 'Please enter your delivery address to continue.', 'alert')
        return
      }
      setCheckoutStep('payment')
    } else if (checkoutStep === 'payment' && paymentMethod) {
      // Create new order
      const newOrderId = `ORD-${1000 + orders.length + 1}`
      const currentDate = new Date().toISOString().split('T')[0]
      
      const newOrder = {
        id: newOrderId,
        customer: customerDetails.name,
        email: customerDetails.email,
        phone: customerDetails.phone,
        address: customerDetails.address || 'In-Store Collection',
        total: cartTotal,
        status: paymentMethod === 'Cash on Delivery' ? 'Pending' : 'Paid',
        date: currentDate,
        deliveryMethod: deliveryMethod === 'delivery' ? 'Delivery' : 'Collection',
        collectionStatus: deliveryMethod === 'delivery' ? 'Processing' : 'Awaiting Collection',
        progress: 10,
        paymentMethod: paymentMethod,
        items: cart.map(item => ({
          id: item.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price
        }))
      }
      
      // Add order to orders list
      setOrders(prev => [newOrder, ...prev])
      
      // Update or add customer - ALWAYS SAVE TO DATABASE
      const existingCustomer = customers.find(c => c.email === customerDetails.email)
      
      console.log('👥 Processing customer:', {
        email: customerDetails.email,
        exists: !!existingCustomer,
        storeId: storeId
      })
      
      if (existingCustomer) {
        const updatedCustomer = {
          ...existingCustomer,
          name: customerDetails.name, // Update name in case it changed
          phone: customerDetails.phone, // Update phone
          orders: existingCustomer.orders + 1, 
          value: existingCustomer.value + cartTotal
        }
        
        // Update in local state immediately
        setCustomers(prev => prev.map(c => 
          c.email === customerDetails.email ? updatedCustomer : c
        ))
        
        // Update in database - CRITICAL: Don't skip this
        if (storeId && existingCustomer.dbId) {
          try {
            console.log('🔄 Updating existing customer in database:', existingCustomer.dbId)
            const response = await fetch(`http://localhost:4000/api/customers/${existingCustomer.dbId}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: customerDetails.name,
                email: customerDetails.email,
                metadata: {
                  phone: customerDetails.phone,
                  orders: updatedCustomer.orders,
                  value: updatedCustomer.value,
                  satisfaction: existingCustomer.satisfaction || '',
                  comments: existingCustomer.comments || ''
                }
              })
            })
            
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`)
            }
            
            console.log('✅ Customer updated in database successfully')
          } catch (err) {
            console.error('❌ Failed to update customer in database:', err.message)
            showAlert('Warning', 'Customer updated locally but failed to sync to database. Changes may not persist.', 'alert')
          }
        } else {
          console.warn('⚠️ Cannot update customer in database - missing storeId or dbId')
        }
      } else {
        // NEW CUSTOMER - MUST BE SAVED TO DATABASE
        const newCustomerId = `CUS-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`
        const newCustomer = {
          id: newCustomerId,
          name: customerDetails.name,
          email: customerDetails.email,
          phone: customerDetails.phone,
          orders: 1,
          value: cartTotal,
          satisfaction: '',
          comments: ''
        }
        
        console.log('➕ Creating new customer:', {
          localId: newCustomerId,
          email: customerDetails.email,
          storeId: storeId
        })
        
        // Add to local state immediately for UI responsiveness
        setCustomers(prev => [...prev, newCustomer])
        
        // Save to database - CRITICAL: This ensures persistence
        if (storeId) {
          try {
            console.log('💾 Saving new customer to database...')
            const response = await fetch('http://localhost:4000/api/customers', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                store_id: storeId,
                name: customerDetails.name,
                email: customerDetails.email,
                metadata: {
                  phone: customerDetails.phone,
                  orders: 1,
                  value: cartTotal,
                  satisfaction: '',
                  comments: ''
                }
              })
            })
            
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`)
            }
            
            const data = await response.json()
            if (data.customer) {
              // Update local customer with database ID for future updates
              setCustomers(prev => prev.map(c => 
                c.id === newCustomerId ? { ...c, dbId: data.customer.id } : c
              ))
              console.log('✅ Customer saved to database successfully with ID:', data.customer.id)
            }
          } catch (err) {
            console.error('❌ CRITICAL: Failed to save customer to database:', err.message)
            // Show error to user so they know the data might not persist
            showAlert('Warning', 'Customer added locally but failed to save to database. Data may be lost on refresh.', 'alert')
          }
        } else {
          console.error('❌ CRITICAL: Cannot save customer - storeId is missing!')
          showAlert('Error', 'Cannot save customer: Store ID is missing. Please try logging in again.', 'error')
        }
      }
      
      // Save customer details for future orders if checkbox is checked
      if (saveDetailsForFuture) {
        try {
          localStorage.setItem('tradestack_customer_details', JSON.stringify({
            name: customerDetails.name,
            email: customerDetails.email,
            phone: customerDetails.phone,
            address: customerDetails.address
          }))
          setSavedCustomerDetails(customerDetails)
        } catch (error) {
          console.error('Failed to save customer details:', error)
        }
      }
      
      // Update inventory stock
      cart.forEach(cartItem => {
        setInventory(prev => prev.map(product => 
          product.id === cartItem.id 
            ? { ...product, stock: product.stock - cartItem.quantity }
            : product
        ))
      })
      
      // Show confirmation
      const deliveryInfo = deliveryMethod === 'delivery' ? `Delivery Address: ${customerDetails.address}` : 'Collection: In-Store Pickup'
      showAlert(
        'Order Placed Successfully! 🎉',
        `Order ID: ${newOrderId}\nDelivery Method: ${deliveryMethod === 'delivery' ? 'Delivery' : 'Collection'}\nPayment Method: ${paymentMethod}\nTotal: R${cartTotal.toFixed(2)}\n${deliveryInfo}\n\nYour order will be processed shortly.`,
        'success'
      )
      
      // Reset cart and form
      setCart([])
      setShowCartModal(false)
      setCheckoutStep('cart')
      setPaymentMethod('')
      setDeliveryMethod('')
      setCustomerDetails({ name: '', email: '', phone: '', address: '' })
      setSaveDetailsForFuture(false)
    }
  }

  const handleTrackOrder = () => {
    if (!trackingOrderId.trim()) {
      showAlert('Order ID Required', 'Please enter an order ID to track your order.', 'alert')
      return
    }
    
    const order = orders.find(o => o.id.toLowerCase() === trackingOrderId.trim().toLowerCase())
    if (order) {
      setTrackedOrder(order)
    } else {
      setTrackedOrder(null)
      showAlert('Order Not Found', 'Please check your Order ID and try again.', 'error')
    }
  }

  const openInfoModal = (title, content) => {
    setInfoModalContent({ title, content })
    setShowInfoModal(true)
  }

  // Calculate contrast color for text visibility
  const getContrastColor = (hexColor) => {
    // Convert hex to RGB
    const hex = hexColor.replace('#', '')
    const r = parseInt(hex.substr(0, 2), 16)
    const g = parseInt(hex.substr(2, 2), 16)
    const b = parseInt(hex.substr(4, 2), 16)
    
    // Calculate luminance
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    
    // Return black or white based on luminance
    return luminance > 0.5 ? '#000000' : '#ffffff'
  }

  // Apply theme color to CSS variables
  useEffect(() => {
    const root = document.documentElement
    const textColor = getContrastColor(themeColor)
    
    // Parse RGB values from theme color
    const hex = themeColor.replace('#', '')
    const r = parseInt(hex.substr(0, 2), 16)
    const g = parseInt(hex.substr(2, 2), 16)
    const b = parseInt(hex.substr(4, 2), 16)
    
    // Create lighter and darker shades
    const lighten = (amount) => {
      const nr = Math.min(255, r + amount)
      const ng = Math.min(255, g + amount)
      const nb = Math.min(255, b + amount)
      return `#${((1 << 24) + (nr << 16) + (ng << 8) + nb).toString(16).slice(1)}`
    }
    
    const darken = (amount) => {
      const nr = Math.max(0, r - amount)
      const ng = Math.max(0, g - amount)
      const nb = Math.max(0, b - amount)
      return `#${((1 << 24) + (nr << 16) + (ng << 8) + nb).toString(16).slice(1)}`
    }
    
    root.style.setProperty('--primary', themeColor)
    root.style.setProperty('--primary-hover', darken(20))
    root.style.setProperty('--primary-text', textColor)
    root.style.setProperty('--primary-light', lighten(40))
  }, [themeColor])

  // Live stock monitoring and financial projections
  useEffect(() => {
    const updateLiveMetrics = () => {
      // Calculate stock level trend (last 7 data points)
      const totalStock = inventory.reduce((sum, item) => sum + item.stock, 0)
      const outOfStockCount = inventory.filter(i => i.stock === 0).length
      const lowStockCount = inventory.filter(i => i.stock > 0 && i.stock <= 5).length
      
      setLiveStockTrend(prev => {
        const newTrend = [...prev, totalStock].slice(-7)
        return newTrend
      })

      // Calculate financial projections
      const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0)
      const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0
      const recentOrders = orders.filter(o => {
        const orderDate = new Date(o.date)
        const daysDiff = (new Date() - orderDate) / (1000 * 60 * 60 * 24)
        return daysDiff <= 7
      })
      const weeklyRevenue = recentOrders.reduce((sum, order) => sum + order.total, 0)
      const dailyAvg = weeklyRevenue / 7

      setFinancialProjection({
        daily: dailyAvg,
        weekly: dailyAvg * 7,
        monthly: dailyAvg * 30,
        trend: recentOrders.length > 0 ? 'up' : 'stable',
        avgOrderValue: avgOrderValue
      })
    }

    // Initial calculation
    updateLiveMetrics()

    // Update every 5 seconds for live monitoring
    const interval = setInterval(updateLiveMetrics, 5000)
    return () => clearInterval(interval)
  }, [inventory, orders])

  // Send Store Invite
  const sendStoreInvite = async () => {
    if (!inviteEmail || !inviteEmail.includes('@')) {
      setToast({ show: true, message: '✗ Please enter a valid email address', type: 'error' })
      setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000)
      return
    }

    setSendingInvite(true)
    try {
      const storeUrl = `https://tradestack.app/${store.publicId}`
      const message = inviteMessage || `You've been invited to check out ${store.name}!`
      
      // Create invite record
      const newInvite = {
        id: Date.now(),
        email: inviteEmail,
        message: message,
        sentAt: new Date().toISOString(),
        status: 'sent',
        opened: false,
        clicked: false
      }
      
      // In a real app, send email via backend API
      // await fetch('/api/send-invite', { method: 'POST', body: JSON.stringify({ email: inviteEmail, message, storeUrl }) })
      
      // Add to invites list
      setInvites(prev => [newInvite, ...prev])
      
      setToast({ show: true, message: `✓ Invite sent to ${inviteEmail}`, type: 'success' })
      setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000)
      
      // Clear form
      setInviteEmail('')
      setInviteMessage('')
    } catch (err) {
      console.error('Failed to send invite:', err)
      setToast({ show: true, message: '✗ Failed to send invite', type: 'error' })
      setTimeout(() => setToast({ show: false, message: '', type: 'error' }), 3000)
    } finally {
      setSendingInvite(false)
    }
  }

  // Simulate live updates for invite status (in real app, use WebSocket or polling)
  useEffect(() => {
    if (invites.length === 0) return
    
    const updateInviteStatus = () => {
      setInvites(prev => prev.map(invite => {
        // Simulate random status updates for demo
        if (invite.status === 'sent' && !invite.opened && Math.random() > 0.7) {
          return { ...invite, opened: true, openedAt: new Date().toISOString() }
        }
        if (invite.opened && !invite.clicked && Math.random() > 0.8) {
          return { ...invite, clicked: true, clickedAt: new Date().toISOString() }
        }
        return invite
      }))
    }
    
    const interval = setInterval(updateInviteStatus, 5000)
    return () => clearInterval(interval)
  }, [invites])

  const deleteInvite = (inviteId) => {
    setInvites(prev => prev.filter(inv => inv.id !== inviteId))
    setToast({ show: true, message: '✓ Invite deleted', type: 'success' })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000)
  }

  // Save admin/personal details
  const handleSaveAdminDetails = async () => {
    // Validation
    if (!adminDetails.ownerName || !adminDetails.email) {
      setToast({ show: true, message: '✗ Name and email are required', type: 'error' })
      setTimeout(() => setToast({ show: false, message: '', type: 'error' }), 3000)
      return
    }

    // Email validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminDetails.email)) {
      setToast({ show: true, message: '✗ Invalid email format', type: 'error' })
      setTimeout(() => setToast({ show: false, message: '', type: 'error' }), 3000)
      return
    }

    // Password validation if changing password
    if (adminDetails.newPassword) {
      if (!adminDetails.currentPassword) {
        setToast({ show: true, message: '✗ Current password required to set new password', type: 'error' })
        setTimeout(() => setToast({ show: false, message: '', type: 'error' }), 3000)
        return
      }
      if (adminDetails.newPassword.length < 8) {
        setToast({ show: true, message: '✗ New password must be at least 8 characters', type: 'error' })
        setTimeout(() => setToast({ show: false, message: '', type: 'error' }), 3000)
        return
      }
      if (adminDetails.newPassword !== adminDetails.confirmPassword) {
        setToast({ show: true, message: '✗ Passwords do not match', type: 'error' })
        setTimeout(() => setToast({ show: false, message: '', type: 'error' }), 3000)
        return
      }
    }

    setSavingAdminDetails(true)
    try {
      const updates = {
        owner: adminDetails.ownerName,
        email: adminDetails.email,
        phone: adminDetails.phone || null
      }

      // Include password update if provided
      if (adminDetails.newPassword) {
        updates.password = adminDetails.newPassword
        updates.currentPassword = adminDetails.currentPassword
      }

      // Save to backend
      if (storeId) {
        await apiUpdateStore(storeId, updates)
        console.log('✅ Admin details updated')
      }

      setToast({ show: true, message: '✓ Admin details updated successfully', type: 'success' })
      setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 3000)

      // Clear password fields
      setAdminDetails(prev => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      }))
    } catch (err) {
      console.error('Failed to update admin details:', err)
      const errorMessage = err.message || 'Failed to update admin details'
      setToast({ show: true, message: `✗ ${errorMessage}`, type: 'error' })
      setTimeout(() => setToast({ show: false, message: '', type: 'error' }), 3000)
    } finally {
      setSavingAdminDetails(false)
    }
  }

  function getCategoryIcon(category) {
    const iconMap = {
      'Apparel': '👕',
      'Electronics': '📱',
      'Home & Living': '🏠',
      'Accessories': '✨',
      'Beauty': '💄',
      'Sports': '⚽',
      'Books': '📚',
      'Toys': '🧸',
      'Food': '🍔',
      'Health': '💊',
    }
    return iconMap[category] || '📦'
  }

  const handleViewProduct = (product) => {
    // Increment view counter
    setInventory(prev => prev.map(p => 
      p.id === product.id ? { ...p, views: (p.views || 0) + 1 } : p
    ))
    setViewingProduct({ ...product, views: (product.views || 0) + 1 })
    setSelectedImageIndex(0)
    setIsVideoPlaying(false)
    setShowProductViewModal(true)
  }

  const handleToggleLike = () => {
    if (!viewingProduct) return
    setProductLikes(prev => ({
      ...prev,
      [viewingProduct.id]: !(prev[viewingProduct.id] || false)
    }))
  }

  const handleSubmitComment = (e) => {
    e.preventDefault()
    if (!productComment.trim()) return
    
    const newFeedback = {
      id: Date.now(),
      text: productComment,
      author: 'Customer',
      timestamp: new Date().toLocaleString()
    }
    
    setProductFeedback(prev => ({
      ...prev,
      [viewingProduct.id]: [...(prev[viewingProduct.id] || []), newFeedback]
    }))
    
    setProductComment('')
  }

  const handleBuyProduct = () => {
    console.log('Purchase initiated for:', viewingProduct.name)
    showAlert('Added to Cart! 🛒', `${viewingProduct.name} has been added to your cart.`, 'success')
    setShowProductViewModal(false)
  }

  async function adjustStock(sku, delta) {
    const product = inventory.find(i => i.id === sku)
    if (!product) return
    
    const newStock = Math.max(0, product.stock + delta)
    setInventory(list => list.map(i => i.id===sku ? { ...i, stock: newStock} : i))
    
    // Persist to backend if product has database ID
    if (product.productId && storeId) {
      try {
        await apiUpdateProduct(product.productId, {
          metadata: {
            ...product.metadata,
            stock: newStock,
            status: product.status,
            category: product.category,
            video: product.video,
            hidden: product.hidden || false,
            views: product.views || 0
          }
        })
      } catch (err) {
        console.warn('Failed to update stock in backend:', err.message)
      }
    }
  }

  async function toggleProductVisibility(id) {
    const product = inventory.find(i => i.id === id)
    if (!product) return
    
    const newHidden = !product.hidden
    setInventory(list => list.map(i => i.id === id ? { ...i, hidden: newHidden } : i))
    
    // Persist to backend if product has database ID
    if (product.productId && storeId) {
      try {
        await apiUpdateProduct(product.productId, {
          metadata: {
            stock: product.stock,
            status: product.status,
            category: product.category,
            video: product.video,
            hidden: newHidden,
            views: product.views || 0
          }
        })
      } catch (err) {
        console.warn('Failed to update visibility in backend:', err.message)
      }
    }
  }

  async function handleDeleteProduct(id) {
    const product = inventory.find(i => i.id === id)
    if (!product) return
    
    const confirmed = await showConfirm(
      'Delete Product?',
      `Are you sure you want to delete "${product.name}"?\n\nThis action cannot be undone.`
    )
    if (!confirmed) {
      return
    }
    
    // Delete from backend if product has database ID
    if (product.productId && storeId) {
      try {
        await apiDeleteProduct(product.productId)
        console.log('✅ Product deleted from backend')
      } catch (err) {
        console.warn('Failed to delete product from backend:', err.message)
      }
    }
    
    // Remove from local state
    setInventory(list => list.filter(i => i.id !== id))
  }

  function updateOrderStatus(id, next) {
    setOrders(list => list.map(o => o.id===id ? { ...o, status: next } : o))
  }

  function handleEditOrder(order) {
    setEditingOrder({
      id: order.id,
      customer: order.customer,
      total: order.total,
      status: order.status,
      deliveryMethod: order.deliveryMethod,
      collectionStatus: order.collectionStatus,
      progress: order.progress,
      date: order.date
    })
    setShowEditOrderModal(true)
  }

  function handleUpdateOrder(e) {
    e.preventDefault()
    setOrders(prev => prev.map(o => 
      o.id === editingOrder.id 
        ? { 
            ...o, 
            status: editingOrder.status,
            deliveryMethod: editingOrder.deliveryMethod,
            collectionStatus: editingOrder.collectionStatus,
            progress: parseInt(editingOrder.progress)
          }
        : o
    ))
    setEditingOrder(null)
    setShowEditOrderModal(false)
  }

  function handleExportOrder(order) {
    // Find customer details
    const customer = customers.find(c => c.name === order.customer)
    setExportingOrder({ ...order, customerEmail: customer?.email || '', customerPhone: customer?.phone || '' })
    setShowExportModal(true)
  }

  function exportToWhatsApp() {
    if (!exportingOrder) return
    const message = `Hello ${exportingOrder.customer},\n\nYour order update from ${storeName}:\n\nOrder ID: ${exportingOrder.id}\nStatus: ${exportingOrder.status}\nDelivery Method: ${exportingOrder.deliveryMethod}\nCollection Status: ${exportingOrder.collectionStatus}\nProgress: ${exportingOrder.progress}%\nTotal: R${exportingOrder.total.toFixed(2)}\n\nThank you for your order!`
    const phone = exportingOrder.customerPhone || ''
    const url = `https://wa.me/${phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`
    window.open(url, '_blank')
    setShowExportModal(false)
  }

  function exportToEmail() {
    if (!exportingOrder) return
    const subject = `Order Update - ${exportingOrder.id}`
    const body = `Hello ${exportingOrder.customer},\n\nYour order update from ${storeName}:\n\nOrder ID: ${exportingOrder.id}\nStatus: ${exportingOrder.status}\nDelivery Method: ${exportingOrder.deliveryMethod}\nCollection Status: ${exportingOrder.collectionStatus}\nProgress: ${exportingOrder.progress}%\nTotal: R${exportingOrder.total.toFixed(2)}\nOrder Date: ${exportingOrder.date}\n\nThank you for your order!\n\nBest regards,\n${storeName}`
    const mailtoUrl = `mailto:${exportingOrder.customerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    window.location.href = mailtoUrl
    setShowExportModal(false)
  }

  function handleOpenChat(customer) {
    setActiveChatCustomer(customer)
    // Initialize chat history if not exists
    if (!customerChats[customer.id]) {
      setCustomerChats(prev => ({
        ...prev,
        [customer.id]: [
          { id: 1, sender: 'customer', text: `Hello! I have a question about my order.`, timestamp: new Date().toISOString() }
        ]
      }))
    }
    setShowChatModal(true)
  }

  function handleSendMessage(e) {
    e.preventDefault()
    if (!chatMessage.trim() || !activeChatCustomer) return
    
    const newMsg = {
      id: Date.now(),
      sender: 'admin',
      text: chatMessage,
      timestamp: new Date().toISOString()
    }
    
    setCustomerChats(prev => ({
      ...prev,
      [activeChatCustomer.id]: [...(prev[activeChatCustomer.id] || []), newMsg]
    }))
    setChatMessage('')
  }

  function sendQuickReply(message) {
    if (!activeChatCustomer) return
    const newMsg = {
      id: Date.now(),
      sender: 'admin',
      text: message,
      timestamp: new Date().toISOString()
    }
    setCustomerChats(prev => ({
      ...prev,
      [activeChatCustomer.id]: [...(prev[activeChatCustomer.id] || []), newMsg]
    }))
  }

  // Image compression utility for better performance
  const compressImage = async (file, maxWidth = 1200, quality = 0.8) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = (event) => {
        const img = new Image()
        img.src = event.target.result
        img.onload = () => {
          const canvas = document.createElement('canvas')
          let width = img.width
          let height = img.height

          // Calculate new dimensions while maintaining aspect ratio
          if (width > maxWidth) {
            height = (height * maxWidth) / width
            width = maxWidth
          }

          canvas.width = width
          canvas.height = height

          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, width, height)

          // Convert to blob and then to base64
          canvas.toBlob(
            (blob) => {
              const compressedReader = new FileReader()
              compressedReader.readAsDataURL(blob)
              compressedReader.onloadend = () => {
                resolve(compressedReader.result)
              }
            },
            'image/jpeg',
            quality
          )
        }
        img.onerror = reject
      }
      reader.onerror = reject
    })
  }

  async function handleAddProduct(e) {
    e.preventDefault()
    
    // Validation
    if (!newProduct.name?.trim()) {
      showAlert('Validation Error', 'Product name is required', 'error')
      return
    }
    
    if (!newProduct.price || parseFloat(newProduct.price) < 0) {
      showAlert('Validation Error', 'Please enter a valid price', 'error')
      return
    }
    
    setIsAddingProduct(true)
    
    try {
      const sku = newProduct.sku?.trim() || `SKU-${Date.now()}-${String(inventory.length + 1).padStart(3, '0')}`
      
      // Check for duplicate SKU - compare against both the local id and any product with the same sku
      if (inventory.some(p => p.id === sku || (p.sku && p.sku === sku))) {
        showAlert('Duplicate SKU', 'A product with this SKU already exists. Please use a different SKU.', 'error')
        setIsAddingProduct(false)
        return
      }
      
      const product = {
        id: sku,
        sku: sku,
        name: newProduct.name.trim(),
        stock: Math.max(0, parseInt(newProduct.stock) || 0),
        price: parseFloat(newProduct.price) || 0,
        status: newProduct.status,
        category: newProduct.category?.trim() || 'Uncategorized',
        image: newProduct.image,
        images: newProduct.images || [],
        video: newProduct.video,
        hidden: false,
        views: 0,
        description: '',
      }
      
      // Save to backend first for data integrity
      if (storeId) {
        try {
          const backendProduct = {
            store_id: storeId,
            sku: sku,
            title: newProduct.name.trim(),
            description: '',
            price: parseFloat(newProduct.price) || 0,
            currency: 'ZAR',
            images: newProduct.images || [],
            metadata: {
              stock: Math.max(0, parseInt(newProduct.stock) || 0),
              status: newProduct.status,
              category: newProduct.category?.trim() || 'Uncategorized',
              video: newProduct.video,
              hidden: false,
              views: 0
            }
          }
          
          const created = await apiCreateProduct(backendProduct)
          product.productId = created.id // Store the database ID
          console.log('✅ Product saved to backend:', created)
          
          // Update local state after successful backend save
          setInventory(prev => [...prev, product])
          
          // Reset form
          setNewProduct({ name: '', sku: '', stock: 0, price: '', status: 'Active', category: '', image: null, images: [], video: null, hidden: false })
          setShowAddProductModal(false)
          
          // Show success message
          showAlert('Product Added! 🎉', `${product.name} has been added to your inventory successfully.`, 'success')
          
        } catch (err) {
          console.error('❌ Backend save failed:', err)
          showAlert('Save Failed', err.message || 'Failed to save product to database. Please try again.', 'error')
        }
      } else {
        // Fallback to local-only if no store ID (shouldn't happen in production)
        setInventory(prev => [...prev, product])
        setNewProduct({ name: '', sku: '', stock: 0, price: '', status: 'Active', category: '', image: null, images: [], video: null, hidden: false })
        setShowAddProductModal(false)
        showAlert('Product Added', `${product.name} has been added locally. Note: Changes may not persist.`, 'alert')
      }
      
    } catch (error) {
      console.error('❌ Error adding product:', error)
      showAlert('Error', 'An unexpected error occurred. Please try again.', 'error')
    } finally {
      setIsAddingProduct(false)
    }
  }

  function handleEditProduct(product) {
    setEditingProduct({
      id: product.id,
      name: product.name,
      stock: product.stock,
      price: product.price,
      status: product.status,
      category: product.category || '',
      image: product.image,
      images: product.images || [],
      video: product.video
    })
    setShowEditProductModal(true)
  }

  async function handleUpdateProduct(e) {
    e.preventDefault()
    const updatedProduct = { 
      ...inventory.find(p => p.id === editingProduct.id),
      name: editingProduct.name, 
      stock: parseInt(editingProduct.stock), 
      price: parseFloat(editingProduct.price), 
      status: editingProduct.status, 
      category: editingProduct.category, 
      image: editingProduct.image, 
      images: editingProduct.images, 
      video: editingProduct.video 
    };
    
    // Save to backend if product has database ID
    if (updatedProduct.productId) {
      try {
        const backendUpdate = {
          title: editingProduct.name,
          price: parseFloat(editingProduct.price),
          images: editingProduct.images || [],
          metadata: {
            stock: parseInt(editingProduct.stock),
            status: editingProduct.status,
            category: editingProduct.category,
            video: editingProduct.video,
            hidden: updatedProduct.hidden || false,
            views: updatedProduct.views || 0
          }
        };
        await apiUpdateProduct(updatedProduct.productId, backendUpdate);
        console.log('✅ Product updated in backend');
      } catch (err) {
        console.warn('Failed to update product in backend:', err.message);
      }
    }
    
    setInventory(prev => prev.map(p => p.id === editingProduct.id ? updatedProduct : p))
    setEditingProduct(null)
    setShowEditProductModal(false)
  }

  const metrics = useMemo(() => {
    const totalRevenue = orders.reduce((s,o)=>s+o.total,0)
    const lowStockItems = inventory.filter(i => i.stock > 0 && i.stock <= 5).length
    
    return {
      revenue: totalRevenue.toFixed(2),
      orders: orders.length,
      activeProducts: inventory.filter(i=>i.status==='Active').length,
      outOfStock: inventory.filter(i=>i.stock===0).length,
      lowStock: lowStockItems,
      totalStock: inventory.reduce((sum, item) => sum + item.stock, 0),
      stockTrend: liveStockTrend,
      projections: financialProjection
    }
  }, [orders, inventory, liveStockTrend, financialProjection])

  return (
    <div className="mgmt">
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="brand">
          <div className="brand-mark">◆</div>
          {!sidebarCollapsed && (
            <div className="brand-meta">
              <strong>{store.name}</strong>
              <span className="muted">tradestack.app/{store.publicId}</span>
            </div>
          )}
        </div>
        <button 
          className="collapse-toggle" 
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? '→' : '←'}
        </button>
        <nav className="menu" aria-label="Management">
          {sections.map(s => (
            <button 
              key={s.key} 
              className={`menu-item ${active===s.key?'active':''}`} 
              onClick={() => setActive(s.key)} 
              title={s.label}
            >
              <span className="icon" aria-hidden>{s.icon}</span>
              {!sidebarCollapsed && <span>{s.label}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          {!sidebarCollapsed && (
            <button className="btn" onClick={onExit}>Exit</button>
          )}
          {sidebarCollapsed && (
            <button className="icon-btn" onClick={onExit} title="Exit" style={{ width: '100%' }}>↩️</button>
          )}
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <h2>{sections.find(s=>s.key===active)?.label}</h2>
          <div className="topbar-actions">
            {active==='inventory' && <button className="btn btn-primary" onClick={() => setShowAddProductModal(true)}>Add Product</button>}
            {active==='orders' && <button className="btn btn-secondary" onClick={() => setShowExportModal(true)}>Export Orders</button>}
            {active==='preview' && (
              <button 
                className="btn btn-primary" 
                onClick={() => {
                  const previewWindow = window.open('about:blank', '_blank')
                  if (previewWindow) {
                    const previewContent = document.querySelector('.storefront-preview')
                    if (previewContent) {
                      const clonedContent = previewContent.cloneNode(true)
                      previewWindow.document.write(`
                        <!DOCTYPE html>
                        <html>
                        <head>
                          <title>${store.name} - Storefront</title>
                          <meta charset="utf-8">
                          <meta name="viewport" content="width=device-width, initial-scale=1">
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
                            ${Array.from(document.styleSheets)
                              .map(sheet => {
                                try {
                                  return Array.from(sheet.cssRules).map(rule => rule.cssText).join('\n')
                                } catch(e) { return '' }
                              }).join('\n')}
                          </style>
                        </head>
                        <body>
                          ${clonedContent.outerHTML}
                        </body>
                        </html>
                      `)
                      previewWindow.document.close()
                    }
                  }
                }}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                🌐 View as Customer
              </button>
            )}
          </div>
        </header>

        <div className="body">
          {active==='dashboard' && (
            <div className="dashboard">
              <div className="kpis">
                <div className="kpi-card">
                  <div className="kpi-header"><span>Revenue</span><Sparkline /></div>
                  <div className="kpi-value">R{metrics.revenue}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    {metrics.projections?.trend === 'up' && <span style={{ color: '#10b981' }}>↗</span>}
                    Projected Monthly: R{(metrics.projections?.monthly || 0).toFixed(2)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-header"><span>Orders</span><Sparkline color="#22d3ee" points={[2,3,2,4,3,5,4]} /></div>
                  <div className="kpi-value">{metrics.orders}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    Avg Order: R{(metrics.projections?.avgOrderValue || 0).toFixed(2)}
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-header">
                    <span>Total Stock</span>
                    <Sparkline color="#10b981" points={metrics.stockTrend.length > 0 ? metrics.stockTrend : [3,3,4,5,5,6,6]} />
                  </div>
                  <div className="kpi-value">{metrics.totalStock}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', animation: 'pulse 2s infinite' }}></span>
                    Live Updates Active
                  </div>
                </div>
                <div className="kpi-card">
                  <div className="kpi-header"><span>Stock Alerts</span><Sparkline color="#f97316" points={[1,2,1,2,1,1,2]} /></div>
                  <div className="kpi-value" style={{ display: 'flex', gap: '0.5rem', alignItems: 'baseline' }}>
                    <span>{metrics.outOfStock}</span>
                    <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/ {metrics.lowStock}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                    Out of Stock / Low Stock
                  </div>
                </div>
              </div>

              <div className="panels">
                <div className="panel">
                  <div className="panel-title">Financial Projections</div>
                  <div style={{ padding: '1rem' }}>
                    <div style={{ display: 'grid', gap: '1rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--surface)', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                        <div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Daily Average</div>
                          <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-strong)' }}>R{(metrics.projections?.daily || 0).toFixed(2)}</div>
                        </div>
                        <div style={{ fontSize: '1.5rem' }}>📊</div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--surface)', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                        <div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Weekly Projection</div>
                          <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-strong)' }}>R{(metrics.projections?.weekly || 0).toFixed(2)}</div>
                        </div>
                        <div style={{ fontSize: '1.5rem' }}>📈</div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', background: 'var(--surface)', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                        <div>
                          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>Monthly Projection</div>
                          <div style={{ fontSize: '1.25rem', fontWeight: '700', color: '#10b981' }}>R{(metrics.projections?.monthly || 0).toFixed(2)}</div>
                        </div>
                        <div style={{ fontSize: '1.5rem' }}>💰</div>
                      </div>
                    </div>
                    <div style={{ marginTop: '1rem', padding: '0.75rem', background: 'var(--bg)', borderRadius: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      ℹ️ Projections based on recent 7-day order history
                    </div>
                  </div>
                </div>
                <div className="panel">
                  <div className="panel-title">Recent Orders</div>
                  <table className="table">
                    <thead><tr><th>ID</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
                    <tbody>
                      {orders.slice(0, 5).map(o => (
                        <tr key={o.id}><td>{o.id}</td><td>{o.customer}</td><td>R{o.total.toFixed(2)}</td><td>{o.status}</td><td>{o.date}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {active==='inventory' && (
            <div className="panel">
              <div className="panel-title">Products ({inventory.length})</div>
              {inventory.length === 0 ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
                  <h3 style={{ margin: '0 0 0.5rem', color: 'var(--text-strong)' }}>No Products Yet</h3>
                  <p>Start building your inventory by adding your first product.</p>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => setShowAddProductModal(true)}
                    style={{ marginTop: '1.5rem' }}
                  >
                    Add Your First Product
                  </button>
                </div>
              ) : (
              <table className="table">
                <thead><tr><th>Image</th><th>SKU</th><th>Name</th><th>Stock</th><th>Price</th><th>Status</th><th>Visibility</th><th>Actions</th></tr></thead>
                <tbody>
                  {inventory.map(i => (
                    <tr key={i.id} style={{ opacity: i.hidden ? 0.5 : 1 }}>
                      <td>
                        <div style={{ width: '50px', height: '50px', borderRadius: '0.5rem', background: i.image ? `url(${i.image}) center/cover` : 'var(--bg)', border: '1px solid var(--border)', display: 'grid', placeItems: 'center', fontSize: '1.5rem' }}>
                          {!i.image && '🖼️'}
                        </div>
                      </td>
                      <td>{i.id}</td>
                      <td>{i.name}</td>
                      <td>
                        <div className="stock">
                          <button className="icon-btn" onClick={()=>adjustStock(i.id,-1)} disabled={i.stock===0}>−</button>
                          <span>{i.stock}</span>
                          <button className="icon-btn" onClick={()=>adjustStock(i.id,1)}>+</button>
                        </div>
                      </td>
                      <td>R{i.price.toFixed(2)}</td>
                      <td>{i.status}</td>
                      <td>
                        <button 
                          className="btn" 
                          onClick={() => toggleProductVisibility(i.id)}
                          style={{ fontSize: '0.85rem', padding: '0.25rem 0.5rem' }}
                        >
                          {i.hidden ? '👁️ Show' : '🚫 Hide'}
                        </button>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button className="btn btn-secondary" onClick={() => handleEditProduct(i)}>Edit</button>
                          <button className="btn btn-danger" onClick={() => handleDeleteProduct(i.id)} title="Delete product">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              )}
            </div>
          )}

          {active==='orders' && (
            <div className="panel">
              <div className="panel-title">Orders {ordersLoading && <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 'normal' }}>(Loading...)</span>}</div>
              {ordersLoading ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
                  <p>Loading orders...</p>
                </div>
              ) : orders.length === 0 ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
                  <h3 style={{ margin: '0 0 0.5rem', color: 'var(--text-strong)' }}>No Orders Yet</h3>
                  <p>Orders will appear here when customers make purchases from your store.</p>
                </div>
              ) : (
              <table className="table">
                <thead><tr><th>ID</th><th>Customer</th><th>Total</th><th>Status</th><th>Delivery</th><th>Collection Status</th><th>Progress</th><th>Date</th><th>Actions</th></tr></thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.id}>
                      <td>{o.id}</td>
                      <td>{o.customer}</td>
                      <td>R{o.total.toFixed(2)}</td>
                      <td>
                        <span style={{ 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '0.375rem', 
                          fontSize: '0.75rem', 
                          fontWeight: '600',
                          background: o.status === 'Fulfilled' ? '#d1fae5' : o.status === 'Paid' ? '#dbeafe' : '#fef3c7',
                          color: o.status === 'Fulfilled' ? '#065f46' : o.status === 'Paid' ? '#1e40af' : '#92400e'
                        }}>
                          {o.status}
                        </span>
                      </td>
                      <td>
                        <span style={{ 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '0.375rem', 
                          fontSize: '0.75rem', 
                          fontWeight: '600',
                          background: o.deliveryMethod === 'Delivery' ? '#e0e7ff' : '#fce7f3',
                          color: o.deliveryMethod === 'Delivery' ? '#3730a3' : '#831843'
                        }}>
                          {o.deliveryMethod}
                        </span>
                      </td>
                      <td>{o.collectionStatus}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <div style={{ flex: 1, height: '0.5rem', background: 'var(--surface)', borderRadius: '999px', overflow: 'hidden', minWidth: '80px' }}>
                            <div style={{ 
                              width: `${o.progress}%`, 
                              height: '100%', 
                              background: o.progress === 100 ? '#10b981' : o.progress >= 50 ? '#3b82f6' : '#f59e0b',
                              transition: 'width 0.3s'
                            }} />
                          </div>
                          <span style={{ fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)', minWidth: '35px' }}>{o.progress}%</span>
                        </div>
                      </td>
                      <td>{o.date}</td>
                      <td className="row-actions">
                        <button className="btn btn-secondary" onClick={() => handleEditOrder(o)}>Update Order</button>
                        <button className="btn" style={{ marginLeft: '0.5rem', fontSize: '0.85rem', padding: '0.35rem 0.75rem' }} onClick={() => handleExportOrder(o)}>Export</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            </div>
          )}

          {active==='customers' && (
            <div className="panel">
              <div className="panel-title">Customer Management ({customers.length} Total)</div>
              {customers.length === 0 ? (
                <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>👥</div>
                  <h3 style={{ margin: '0 0 0.5rem', color: 'var(--text-strong)' }}>No Customers Yet</h3>
                  <p>Customers will appear here when they place orders from your storefront.</p>
                  <p style={{ marginTop: '1rem', fontSize: '0.875rem' }}>Share your store link to start receiving orders!</p>
                </div>
              ) : (
              <>
                {/* Status Legend */}
                <div style={{ 
                  display: 'flex', 
                  gap: '1rem', 
                  padding: '1rem', 
                  background: 'var(--surface)', 
                  borderRadius: '0.5rem', 
                  marginBottom: '1.5rem',
                  flexWrap: 'wrap',
                  border: '1px solid var(--border)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
                    <span style={{ color: 'var(--text-strong)' }}>Current Orders</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#3b82f6', display: 'inline-block' }}></span>
                    <span style={{ color: 'var(--text-strong)' }}>Fulfilled</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#ef4444', display: 'inline-block' }}></span>
                    <span style={{ color: 'var(--text-strong)' }}>Canceled</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: '#f97316', display: 'inline-block' }}></span>
                    <span style={{ color: 'var(--text-strong)' }}>Unpaid/Pending</span>
                  </div>
                </div>

                {/* Customer List with Order Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {customers.map(c => {
                    // Get all orders for this customer
                    const customerOrders = orders.filter(order => 
                      order.customer.email === c.email || 
                      order.customer.name === c.name
                    )
                    
                    // Sort orders: current orders first, then by date
                    const sortedOrders = [...customerOrders].sort((a, b) => {
                      const statusPriority = { 'Processing': 1, 'Pending': 2, 'Shipped': 3, 'Delivered': 4, 'Cancelled': 5 }
                      const priorityDiff = (statusPriority[a.status] || 999) - (statusPriority[b.status] || 999)
                      if (priorityDiff !== 0) return priorityDiff
                      return new Date(b.date) - new Date(a.date)
                    })
                    
                    // Count orders by status
                    const currentOrders = customerOrders.filter(o => ['Processing', 'Shipped'].includes(o.status)).length
                    const fulfilledOrders = customerOrders.filter(o => o.status === 'Delivered').length
                    const canceledOrders = customerOrders.filter(o => o.status === 'Cancelled').length
                    const pendingOrders = customerOrders.filter(o => o.status === 'Pending').length
                    
                    // Determine row background based on highest priority status
                    const getRowBackground = () => {
                      if (currentOrders > 0) return 'linear-gradient(to right, rgba(16, 185, 129, 0.05), transparent)'
                      if (fulfilledOrders > 0) return 'linear-gradient(to right, rgba(59, 130, 246, 0.05), transparent)'
                      if (pendingOrders > 0) return 'linear-gradient(to right, rgba(249, 115, 22, 0.05), transparent)'
                      if (canceledOrders > 0) return 'linear-gradient(to right, rgba(239, 68, 68, 0.05), transparent)'
                      return 'var(--bg)'
                    }
                    
                    const getBorderColor = () => {
                      if (currentOrders > 0) return '#10b981'
                      if (pendingOrders > 0) return '#f97316'
                      if (fulfilledOrders > 0) return '#3b82f6'
                      if (canceledOrders > 0) return '#ef4444'
                      return 'var(--border)'
                    }

                    return (
                      <div 
                        key={c.id}
                        style={{
                          background: getRowBackground(),
                          border: `2px solid ${getBorderColor()}`,
                          borderRadius: '0.75rem',
                          padding: '1.25rem',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        {/* Customer Header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                              <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-strong)' }}>{c.name}</h3>
                              <span style={{ 
                                padding: '0.25rem 0.75rem', 
                                borderRadius: '0.375rem', 
                                fontSize: '0.75rem', 
                                fontWeight: '600',
                                background: c.satisfaction === 'Excellent' ? '#d1fae5' : c.satisfaction === 'Good' ? '#dbeafe' : c.satisfaction === 'Average' ? '#fef3c7' : '#fee2e2',
                                color: c.satisfaction === 'Excellent' ? '#065f46' : c.satisfaction === 'Good' ? '#1e40af' : c.satisfaction === 'Average' ? '#92400e' : '#991b1b',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem'
                              }}>
                                {c.satisfaction === 'Excellent' && '😊'}
                                {c.satisfaction === 'Good' && '🙂'}
                                {c.satisfaction === 'Average' && '😐'}
                                {c.satisfaction === 'Poor' && '☹️'}
                                {c.satisfaction}
                              </span>
                            </div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
                              📧 {c.email} {c.phone && `• 📱 ${c.phone}`}
                            </div>
                            {c.comments && (
                              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontStyle: 'italic', marginTop: '0.5rem' }}>
                                💭 "{c.comments}"
                              </div>
                            )}
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                            <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--text-strong)' }}>
                              R{c.value.toFixed(2)}
                            </div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                              {c.orders} total order{c.orders !== 1 ? 's' : ''}
                            </div>
                            <button className="btn btn-secondary" onClick={() => handleOpenChat(c)} style={{ marginTop: '0.5rem', fontSize: '0.85rem' }}>
                              💬 Message
                              {customerChats[c.id] && customerChats[c.id].length > 0 && (
                                <span style={{ marginLeft: '0.5rem', background: '#ef4444', color: 'white', borderRadius: '999px', padding: '0.125rem 0.5rem', fontSize: '0.75rem', fontWeight: '600' }}>
                                  {customerChats[c.id].filter(msg => msg.sender === 'customer').length}
                                </span>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Order Status Summary */}
                        <div style={{ 
                          display: 'grid', 
                          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
                          gap: '0.75rem', 
                          marginBottom: '1rem',
                          padding: '0.75rem',
                          background: 'var(--bg)',
                          borderRadius: '0.5rem'
                        }}>
                          {currentOrders > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10b981', flexShrink: 0 }}></span>
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-strong)' }}>{currentOrders} Current</span>
                            </div>
                          )}
                          {fulfilledOrders > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#3b82f6', flexShrink: 0 }}></span>
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-strong)' }}>{fulfilledOrders} Fulfilled</span>
                            </div>
                          )}
                          {pendingOrders > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#f97316', flexShrink: 0 }}></span>
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-strong)' }}>{pendingOrders} Pending</span>
                            </div>
                          )}
                          {canceledOrders > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', flexShrink: 0 }}></span>
                              <span style={{ fontSize: '0.85rem', color: 'var(--text-strong)' }}>{canceledOrders} Canceled</span>
                            </div>
                          )}
                        </div>

                        {/* Order History */}
                        {sortedOrders.length > 0 && (
                          <div style={{ marginTop: '1rem' }}>
                            <div style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-strong)', marginBottom: '0.75rem' }}>
                              📋 Order History ({sortedOrders.length})
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                              {sortedOrders.slice(0, 5).map(order => {
                                const getOrderColor = (status) => {
                                  if (status === 'Processing' || status === 'Shipped') return { bg: '#d1fae5', text: '#065f46', border: '#10b981' }
                                  if (status === 'Delivered') return { bg: '#dbeafe', text: '#1e40af', border: '#3b82f6' }
                                  if (status === 'Cancelled') return { bg: '#fee2e2', text: '#991b1b', border: '#ef4444' }
                                  if (status === 'Pending') return { bg: '#fed7aa', text: '#9a3412', border: '#f97316' }
                                  return { bg: '#f3f4f6', text: '#374151', border: '#9ca3af' }
                                }
                                
                                const colors = getOrderColor(order.status)
                                
                                return (
                                  <div 
                                    key={order.id}
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      padding: '0.75rem',
                                      background: colors.bg,
                                      border: `1px solid ${colors.border}`,
                                      borderRadius: '0.5rem',
                                      fontSize: '0.85rem'
                                    }}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                                      <span style={{ 
                                        fontWeight: '700', 
                                        color: colors.text,
                                        fontFamily: 'monospace'
                                      }}>
                                        {order.id}
                                      </span>
                                      <span style={{ color: colors.text }}>
                                        {order.items.map(item => `${item.name} (x${item.quantity})`).join(', ')}
                                      </span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                      <span style={{ color: colors.text, fontWeight: '600' }}>
                                        R{order.total.toFixed(2)}
                                      </span>
                                      <span style={{
                                        padding: '0.25rem 0.75rem',
                                        background: colors.border,
                                        color: 'white',
                                        borderRadius: '0.375rem',
                                        fontSize: '0.75rem',
                                        fontWeight: '600',
                                        minWidth: '80px',
                                        textAlign: 'center'
                                      }}>
                                        {order.status}
                                      </span>
                                      <span style={{ color: colors.text, fontSize: '0.75rem', minWidth: '80px', textAlign: 'right' }}>
                                        {new Date(order.date).toLocaleDateString()}
                                      </span>
                                    </div>
                                  </div>
                                )
                              })}
                              {sortedOrders.length > 5 && (
                                <div style={{ 
                                  textAlign: 'center', 
                                  padding: '0.5rem', 
                                  color: 'var(--text-muted)', 
                                  fontSize: '0.85rem',
                                  fontStyle: 'italic'
                                }}>
                                  + {sortedOrders.length - 5} more order{sortedOrders.length - 5 !== 1 ? 's' : ''}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </>
              )}
            </div>
          )}

          {active==='preview' && (
            <div style={{ height: '100%', overflow: 'auto', background: '#ffffff', position: 'relative' }}>
              {/* Floating Customer Preview Button */}
              <button
                onClick={() => {
                  const previewWindow = window.open('about:blank', '_blank')
                  if (previewWindow) {
                    const previewContent = document.querySelector('.storefront-preview')
                    if (previewContent) {
                      const clonedContent = previewContent.cloneNode(true)
                      previewWindow.document.write(`
                        <!DOCTYPE html>
                        <html>
                        <head>
                          <title>${store.name} - Customer View</title>
                          <meta charset="utf-8">
                          <meta name="viewport" content="width=device-width, initial-scale=1">
                          <style>
                            * { margin: 0; padding: 0; box-sizing: border-box; }
                            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
                            ${Array.from(document.styleSheets)
                              .map(sheet => {
                                try {
                                  return Array.from(sheet.cssRules).map(rule => rule.cssText).join('\n')
                                } catch(e) { return '' }
                              }).join('\n')}
                          </style>
                        </head>
                        <body>
                          ${clonedContent.outerHTML}
                        </body>
                        </html>
                      `)
                      previewWindow.document.close()
                    }
                  }
                }}
                style={{
                  position: 'fixed',
                  bottom: '2rem',
                  right: '2rem',
                  padding: '1rem 1.5rem',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '9999px',
                  fontWeight: '600',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  boxShadow: '0 10px 25px rgba(102, 126, 234, 0.5)',
                  zIndex: 1000,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.transform = 'translateY(-4px)'
                  e.currentTarget.style.boxShadow = '0 15px 35px rgba(102, 126, 234, 0.6)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)'
                  e.currentTarget.style.boxShadow = '0 10px 25px rgba(102, 126, 234, 0.5)'
                }}
              >
                <span style={{ fontSize: '1.25rem' }}>👁️</span>
                View as Customer
              </button>
              
              {/* Storefront Preview - Full Capacity */}
              <div className="storefront-preview">
                {/* Navigation Header */}
                <nav className="storefront-nav">
                  <div className="storefront-container">
                    <div className="storefront-nav-content">
                      <div className="storefront-logo" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {storeLogo && (
                          <img src={storeLogo} alt={store.name} style={{ height: '40px', width: 'auto', borderRadius: '0.375rem' }} />
                        )}
                        <span style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111' }}>{store.name}</span>
                      </div>
                      <div className="storefront-nav-links">
                        {socialLinks.facebook && <a href={socialLinks.facebook} target="_blank" rel="noopener noreferrer" className="storefront-social-icon fb" title="Facebook" aria-label="Facebook">Facebook</a>}
                        {socialLinks.twitter && <a href={socialLinks.twitter} target="_blank" rel="noopener noreferrer" className="storefront-social-icon tw" title="Twitter" aria-label="Twitter">Twitter</a>}
                        {socialLinks.instagram && <a href={socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="storefront-social-icon ig" title="Instagram" aria-label="Instagram">Instagram</a>}
                        {socialLinks.tiktok && <a href={socialLinks.tiktok} target="_blank" rel="noopener noreferrer" className="storefront-social-icon tt" title="TikTok" aria-label="TikTok">TikTok</a>}
                        {socialLinks.youtube && <a href={socialLinks.youtube} target="_blank" rel="noopener noreferrer" className="storefront-social-icon yt" title="YouTube" aria-label="YouTube">YouTube</a>}
                        {socialLinks.whatsapp && <a href={`https://wa.me/${socialLinks.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noopener noreferrer" className="storefront-social-icon wa" title="WhatsApp" aria-label="WhatsApp">WhatsApp</a>}
                      </div>
                      <div className="storefront-nav-actions">
                        <button 
                          className="storefront-icon-btn" 
                          onClick={() => setShowTrackOrderModal(true)}
                          title="Track Order"
                          style={{ fontSize: '1rem' }}
                        >
                          📦
                        </button>
                        <button className="storefront-icon-btn" onClick={() => {
                          setShowCartModal(true)
                          // Auto-populate saved customer details when opening cart
                          if (savedCustomerDetails) {
                            setCustomerDetails({
                              name: savedCustomerDetails.name || '',
                              email: savedCustomerDetails.email || '',
                              phone: savedCustomerDetails.phone || '',
                              address: savedCustomerDetails.address || ''
                            })
                          }
                        }} style={{ position: 'relative' }}>
                          🛒 
                          {cartItemCount > 0 && (
                            <span className="badge" style={{ 
                              position: 'absolute', 
                              top: '-5px', 
                              right: '-5px', 
                              background: '#ef4444', 
                              color: 'white', 
                              borderRadius: '9999px', 
                              padding: '2px 6px', 
                              fontSize: '0.75rem', 
                              fontWeight: '600',
                              minWidth: '18px',
                              textAlign: 'center'
                            }}>
                              {cartItemCount}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </nav>

                {/* Hero Section */}
                <section className="storefront-hero storefront-hero-compact" style={{ position: 'relative', overflow: 'hidden' }}>
                  <div className="storefront-container">
                    <div className="storefront-hero-content">
                      <div className="storefront-hero-text" style={{ 
                        animation: 'heroSlideIn 0.8s ease-out',
                        opacity: 1
                      }}>
                        <h1 className="storefront-hero-title" style={{
                          animation: 'heroFadeIn 1s ease-out',
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text'
                        }}>{heroSettings.title}</h1>
                        <p className="storefront-hero-subtitle" style={{
                          animation: 'heroFadeIn 1s ease-out 0.2s backwards'
                        }}>{heroSettings.subtitle}</p>
                        <div className="storefront-hero-actions" style={{
                          animation: 'heroFadeIn 1s ease-out 0.4s backwards'
                        }}>
                          <button 
                            className="storefront-btn-primary"
                            onClick={() => {
                              const productsSection = document.querySelector('.storefront-products-section')
                              if (productsSection) {
                                productsSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
                              }
                            }}
                          >
                            Shop Now
                          </button>
                          <button 
                            className="storefront-btn-secondary"
                            onClick={() => {
                              setInfoModalContent({
                                title: 'About Us',
                                content: `Welcome to ${store.name}! We are committed to providing you with the finest selection of products and exceptional customer service. Our curated collection features premium items carefully selected to enhance your lifestyle. Browse our store with confidence knowing that every product meets our high standards of quality and value.`
                              })
                              setShowInfoModal(true)
                            }}
                          >
                            Learn More
                          </button>
                        </div>
                      </div>
                      <div className="storefront-hero-image" style={{
                        animation: 'heroFloat 3s ease-in-out infinite, heroSlideIn 0.8s ease-out 0.3s backwards'
                      }}>
                        <div className="storefront-hero-placeholder" style={{
                          boxShadow: '0 20px 60px rgba(102, 126, 234, 0.4)',
                          transition: 'transform 0.3s ease, box-shadow 0.3s ease'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'scale(1.05) rotate(2deg)'
                          e.currentTarget.style.boxShadow = '0 30px 80px rgba(102, 126, 234, 0.5)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'scale(1) rotate(0deg)'
                          e.currentTarget.style.boxShadow = '0 20px 60px rgba(102, 126, 234, 0.4)'
                        }}>
                          {heroSettings.image ? (
                            <img src={heroSettings.image} alt="Hero" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '1rem' }} />
                          ) : inventory[0]?.image ? (
                            <img src={inventory[0].image} alt="Featured" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '1rem' }} />
                          ) : (
                            <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', borderRadius: '1rem' }} />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Featured Categories */}
                <section className="storefront-section">
                  <div className="storefront-container">
                    <h2 className="storefront-section-title">Shop by Category</h2>
                    <div className="storefront-categories">
                      {productCategories.length > 0 ? (
                        productCategories.map(cat => (
                          <div key={cat.name} className="storefront-category-card">
                            <div className="storefront-category-icon">{cat.icon}</div>
                            <h3 className="storefront-category-name">{cat.name}</h3>
                            <p className="storefront-category-count">{cat.count} {cat.count === 1 ? 'item' : 'items'}</p>
                          </div>
                        ))
                      ) : (
                        <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
                          <p>No categories available yet. Add products to see categories.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                {/* Products Grid */}
                <section className="storefront-section storefront-products-section" style={{ background: '#f3f4f6' }}>
                  <div className="storefront-container">
                    <div className="storefront-section-header">
                      <h2 className="storefront-section-title">Featured Products</h2>
                      <a href="#" className="storefront-link">View All →</a>
                    </div>
                    
                    {/* Search and Filter Bar */}
                    <div style={{ marginBottom: '2rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      {/* Search Input */}
                      <div style={{ position: 'relative', flex: '1 1 250px', maxWidth: '400px' }}>
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search products..."
                          style={{
                            width: '100%',
                            padding: '0.625rem 0.875rem 0.625rem 2.5rem',
                            borderRadius: '9999px',
                            border: '1px solid #d1d5db',
                            background: '#ffffff',
                            fontSize: '0.875rem',
                            outline: 'none'
                          }}
                          onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                          onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                        />
                        <span style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', fontSize: '1rem' }}>🔍</span>
                      </div>
                      
                      <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#6b7280' }}>Filter by:</span>
                      <button
                        onClick={() => handleCategoryFilter('All')}
                        style={{
                          padding: '0.5rem 1rem',
                          borderRadius: '9999px',
                          border: '1px solid',
                          borderColor: selectedCategory === 'All' ? '#3b82f6' : '#d1d5db',
                          background: selectedCategory === 'All' ? '#3b82f6' : '#ffffff',
                          color: selectedCategory === 'All' ? '#ffffff' : '#6b7280',
                          fontSize: '0.875rem',
                          fontWeight: '500',
                          cursor: 'pointer',
                          transition: 'all 0.2s'
                        }}
                      >
                        All ({inventory.filter(i => !i.hidden && i.status === 'Active').length})
                      </button>
                      {productCategories.map(cat => (
                        <button
                          key={cat.name}
                          onClick={() => handleCategoryFilter(cat.name)}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '9999px',
                            border: '1px solid',
                            borderColor: selectedCategory === cat.name ? '#3b82f6' : '#d1d5db',
                            background: selectedCategory === cat.name ? '#3b82f6' : '#ffffff',
                            color: selectedCategory === cat.name ? '#ffffff' : '#6b7280',
                            fontSize: '0.875rem',
                            fontWeight: '500',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          {cat.name} ({cat.count})
                        </button>
                      ))}
                    </div>

                    <div className="storefront-products-grid">
                      {paginatedProducts.map(product => (
                        <div key={product.id} className="storefront-product-card-minimal">
                          <div className="storefront-product-image-minimal">
                            {product.image ? (
                              <img src={product.image} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #e0e7ff 0%, #f3f4f6 100%)', display: 'grid', placeItems: 'center', fontSize: '2rem' }}>
                                📦
                              </div>
                            )}
                            <div className="storefront-product-badge" style={{ 
                              position: 'absolute', 
                              top: '0.5rem', 
                              left: '0.5rem', 
                              background: 'rgba(0, 0, 0, 0.1)', 
                              color: 'white', 
                              padding: '0.25rem 0.5rem', 
                              borderRadius: '0.375rem', 
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}>
                              ❤️ {product.views || 0}
                            </div>
                            <button 
                              onClick={() => handleViewProduct(product)}
                              style={{
                                position: 'absolute',
                                top: '0.5rem',
                                right: '0.5rem',
                                background: 'rgba(0, 0, 0, 0.1)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '50%',
                                width: '2rem',
                                height: '2rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '1rem',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                              }}
                              onMouseOver={(e) => e.currentTarget.style.background = 'rgba(0, 0, 0, 0.3)'}
                              onMouseOut={(e) => e.currentTarget.style.background = 'rgba(0, 0, 0, 0.1)'}
                              title="View product details"
                            >
                              👁️
                            </button>
                          </div>
                          <div className="storefront-product-info-minimal">
                            <h3 className="storefront-product-name-minimal">{product.name}</h3>
                            <div className="storefront-product-bottom">
                              <p className="storefront-product-price-minimal">R{product.price.toFixed(2)}</p>
                              <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <button className="storefront-view-btn" onClick={() => handleViewProduct(product)} style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}>View</button>
                                <button 
                                  onClick={() => {
                                    addToCart(product)
                                    showAlert('Added to Cart! 🛒', `${product.name} has been added to your cart.`, 'success')
                                  }}
                                  style={{ 
                                    padding: '0.375rem 0.75rem', 
                                    borderRadius: '0.5rem', 
                                    border: 'none', 
                                    background: '#10b981', 
                                    color: 'white', 
                                    fontSize: '0.75rem', 
                                    fontWeight: '600', 
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                  }}
                                >
                                  🛒 Add
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                      {filteredProducts.length === 0 && (
                        <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem', color: '#6b7280' }}>
                          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📦</div>
                          <p style={{ fontSize: '1.125rem', fontWeight: '500' }}>No products found</p>
                          <p style={{ fontSize: '0.875rem', marginTop: '0.5rem' }}>
                            {selectedCategory === 'All' ? 'Add products to your inventory to see them here' : `No products in ${selectedCategory} category`}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div style={{ marginTop: '2.5rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem' }}>
                        <button
                          onClick={() => handlePageChange(currentPage - 1)}
                          disabled={currentPage === 1}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '0.5rem',
                            border: '1px solid #d1d5db',
                            background: currentPage === 1 ? '#f3f4f6' : '#ffffff',
                            color: currentPage === 1 ? '#9ca3af' : '#374151',
                            fontWeight: '500',
                            cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          ← Previous
                        </button>
                        
                        <div style={{ display: 'flex', gap: '0.25rem' }}>
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                            <button
                              key={page}
                              onClick={() => handlePageChange(page)}
                              style={{
                                width: '2.5rem',
                                height: '2.5rem',
                                borderRadius: '0.5rem',
                                border: '1px solid',
                                borderColor: currentPage === page ? '#3b82f6' : '#d1d5db',
                                background: currentPage === page ? '#3b82f6' : '#ffffff',
                                color: currentPage === page ? '#ffffff' : '#374151',
                                fontWeight: '500',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                              }}
                            >
                              {page}
                            </button>
                          ))}
                        </div>

                        <button
                          onClick={() => handlePageChange(currentPage + 1)}
                          disabled={currentPage === totalPages}
                          style={{
                            padding: '0.5rem 1rem',
                            borderRadius: '0.5rem',
                            border: '1px solid #d1d5db',
                            background: currentPage === totalPages ? '#f3f4f6' : '#ffffff',
                            color: currentPage === totalPages ? '#9ca3af' : '#374151',
                            fontWeight: '500',
                            cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          Next →
                        </button>
                      </div>
                    )}
                  </div>
                </section>

                {/* Footer */}
                <footer className="storefront-footer">
                  <div className="storefront-container">
                    <div className="storefront-footer-content">
                      <div className="storefront-footer-col">
                        <h3 className="storefront-footer-title">{store.name}</h3>
                        <p className="storefront-footer-text">Your trusted online store for quality products</p>
                        <div className="storefront-social-links">
                          <a href="#" className="storefront-social-link">📘</a>
                          <a href="#" className="storefront-social-link">📷</a>
                          <a href="#" className="storefront-social-link">🐦</a>
                        </div>
                      </div>
                      <div className="storefront-footer-col">
                        <h4 className="storefront-footer-heading">Quick Links</h4>
                        <a 
                          href="#" 
                          className="storefront-footer-link"
                          onClick={(e) => {
                            e.preventDefault()
                            openInfoModal('About Us', 'Welcome to our platform powered by TradeStack! We are committed to providing you with the best online shopping experience. Our mission is to connect quality products with customers who value excellence and reliability. Built on cutting-edge technology, we ensure secure transactions, fast delivery, and exceptional customer service.')
                          }}
                        >
                          About Us
                        </a>
                        <a 
                          href="#" 
                          className="storefront-footer-link"
                          onClick={(e) => {
                            e.preventDefault()
                            openInfoModal('Our Products', 'Discover our carefully curated selection of premium products. Each item in our catalog is selected for quality, value, and customer satisfaction. We continuously update our inventory to bring you the latest and most sought-after items. With real-time stock updates and detailed product information, you can shop with confidence knowing exactly what you\'re getting.')
                          }}
                        >
                          Products
                        </a>
                        <a 
                          href="#" 
                          className="storefront-footer-link"
                          onClick={(e) => {
                            e.preventDefault()
                            openInfoModal('Contact Us', 'We\'re here to help! Our dedicated customer support team is available to assist you with any questions or concerns. Reach out to us through multiple channels including email, phone, and live chat. We pride ourselves on quick response times and personalized service. Your satisfaction is our priority, and we\'re committed to making your shopping experience seamless.')
                          }}
                        >
                          Contact
                        </a>
                        <a 
                          href="#" 
                          className="storefront-footer-link"
                          onClick={(e) => {
                            e.preventDefault()
                            openInfoModal('Frequently Asked Questions', 'Find answers to common questions about our platform:\n\n• Order Tracking: Track your order anytime using your Order ID\n• Payment Methods: We accept PayPal, Credit Cards, EFT, CashSend, and Cash on Delivery\n• Delivery Options: Choose between home delivery or in-store collection\n• Returns: Easy return process within 30 days\n• Security: All transactions are encrypted and secure\n• Customer Support: Available via chat, email, and phone\n\nBuilt on TradeStack, we leverage advanced e-commerce technology to provide you with a smooth, reliable shopping experience.')
                          }}
                        >
                          FAQ
                        </a>
                      </div>
                      <div className="storefront-footer-col">
                        <h4 className="storefront-footer-heading">Customer Service</h4>
                        <a 
                          href="#" 
                          className="storefront-footer-link"
                          onClick={(e) => {
                            e.preventDefault()
                            openInfoModal('Shipping Information', 'We offer flexible shipping options to meet your needs:\n\n📦 Delivery Options:\n• Standard Delivery: 3-5 business days\n• Express Delivery: 1-2 business days\n• Same-Day Delivery: Available in selected areas\n• In-Store Collection: Pick up at your convenience\n\n🚚 Shipping Costs:\n• Free shipping on orders over R500\n• Standard rates apply to orders under R500\n• Real-time shipping cost calculation at checkout\n\n📍 Tracking:\n• Track your order anytime using your Order ID\n• Receive SMS and email updates on delivery status\n• Live delivery notifications when your order is out for delivery\n\nPowered by TradeStack\'s advanced logistics system for reliable, on-time delivery.')
                          }}
                        >
                          Shipping Info
                        </a>
                        <a 
                          href="#" 
                          className="storefront-footer-link"
                          onClick={(e) => {
                            e.preventDefault()
                            openInfoModal('Returns Policy', 'Your satisfaction is our priority. We offer a hassle-free returns process:\n\n🔄 Return Window:\n• 30-day return policy on most items\n• Products must be unused and in original packaging\n• Tags and labels must be intact\n\n✅ Return Process:\n1. Contact our support team with your Order ID\n2. Receive return authorization and instructions\n3. Ship the item back (prepaid label provided)\n4. Get refunded within 5-7 business days\n\n💰 Refund Methods:\n• Original payment method\n• Store credit (instant)\n• Exchange for different product\n\n❌ Non-Returnable Items:\n• Personalized or customized products\n• Perishable goods\n• Items marked as final sale\n\nOur TradeStack-powered system ensures quick processing and transparent tracking of your return.')
                          }}
                        >
                          Returns
                        </a>
                        <a 
                          href="#" 
                          className="storefront-footer-link"
                          onClick={(e) => {
                            e.preventDefault()
                            openInfoModal('Privacy Policy', 'We take your privacy seriously and protect your personal information:\n\n🔒 Data Protection:\n• All personal data is encrypted using industry-standard SSL\n• Secure payment processing through verified providers\n• No storage of credit card information on our servers\n• Regular security audits and updates\n\n📊 Information We Collect:\n• Name, email, phone number for order processing\n• Shipping address for delivery\n• Purchase history to improve your experience\n• Anonymous analytics to enhance our platform\n\n🛡️ How We Use Your Data:\n• Process and fulfill your orders\n• Send order confirmations and updates\n• Provide customer support\n• Improve our products and services\n• Send promotional emails (you can opt-out anytime)\n\n🚫 What We DON\'T Do:\n• Sell your personal information to third parties\n• Share your data without consent\n• Send spam or unsolicited communications\n\nBuilt on TradeStack\'s secure infrastructure, your data is protected with enterprise-level security measures.')
                          }}
                        >
                          Privacy Policy
                        </a>
                        <a 
                          href="#" 
                          className="storefront-footer-link"
                          onClick={(e) => {
                            e.preventDefault()
                            openInfoModal('Terms & Conditions', 'Please read these terms carefully before using our platform:\n\n📋 General Terms:\n• By using this website, you agree to these terms\n• We reserve the right to update terms at any time\n• Continued use after changes means acceptance\n\n🛒 Orders & Pricing:\n• All prices are in South African Rand (R)\n• Prices include VAT where applicable\n• We reserve the right to correct pricing errors\n• Order confirmation does not guarantee acceptance\n\n💳 Payment:\n• Multiple payment methods accepted (PayPal, Cards, EFT, CashSend, COD)\n• Payment must be received before order dispatch\n• All transactions are secure and encrypted\n\n📦 Delivery:\n• Delivery times are estimates, not guarantees\n• Risk passes to customer upon delivery\n• Failed deliveries may incur additional charges\n\n⚖️ Liability:\n• Product descriptions are accurate to the best of our knowledge\n• We are not liable for delays beyond our control\n• Maximum liability limited to order value\n\n🔐 User Account:\n• You are responsible for account security\n• Provide accurate information\n• Notify us immediately of unauthorized access\n\nPowered by TradeStack - Building trust through transparency and reliable e-commerce solutions.')
                          }}
                        >
                          Terms & Conditions
                        </a>
                      </div>
                      <div className="storefront-footer-col">
                        <h4 className="storefront-footer-heading">Newsletter</h4>
                        <p className="storefront-footer-text">Subscribe for updates and exclusive offers</p>
                        <div className="storefront-newsletter">
                          <input type="email" placeholder="Your email" className="storefront-newsletter-input" />
                          <button className="storefront-newsletter-btn">Subscribe</button>
                        </div>
                      </div>
                    </div>
                    <div className="storefront-footer-bottom">
                      <p>&copy; 2025 {store.name}. All rights reserved.</p>
                      <p>Powered by <a href="https://tradestack.app" style={{ color: '#667eea', textDecoration: 'none' }}>TradeStack</a></p>
                    </div>
                  </div>
                </footer>
              </div>
            </div>
          )}

          {active==='delivery' && (
            <DeliveryHub store={store} orders={orders} />
          )}

          {active==='settings' && (
            <div className="panel">
              <div className="panel-title">Store Settings</div>
              <div style={{ padding: '1.5rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                  <div className="field" style={{ gridColumn: '1 / -1' }}>
                    <label><strong>Store Name & Logo</strong></label>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '1rem', alignItems: 'end', marginTop: '0.5rem' }}>
                      <div>
                        <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Store Name</label>
                        <input type="text" defaultValue={store.name} style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }} />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Store Logo</label>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <label 
                            htmlFor="logo-file-upload"
                            style={{ 
                              padding: '0.5rem 1rem', 
                              borderRadius: '0.5rem', 
                              border: '1px solid var(--border)', 
                              background: themeColor, 
                              color: getContrastColor(themeColor), 
                              fontSize: '0.875rem',
                              cursor: 'pointer',
                              fontWeight: '600',
                              whiteSpace: 'nowrap',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}
                          >
                            🖼️ Upload Logo
                          </label>
                          <input 
                            id="logo-file-upload"
                            type="file" 
                            accept="image/*"
                            onChange={handleLogoUpload}
                            style={{ display: 'none' }} 
                          />
                          {storeLogo && (
                            <div style={{ position: 'relative', display: 'inline-block' }}>
                              <img 
                                src={storeLogo} 
                                alt="Logo preview" 
                                style={{ height: '40px', width: 'auto', borderRadius: '0.375rem', border: '1px solid var(--border)' }}
                              />
                              <button
                                onClick={() => setStoreLogo('')}
                                style={{
                                  position: 'absolute',
                                  top: '-8px',
                                  right: '-8px',
                                  background: '#ef4444',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '50%',
                                  width: '20px',
                                  height: '20px',
                                  cursor: 'pointer',
                                  fontSize: '0.75rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  padding: 0
                                }}
                                title="Remove logo"
                              >
                                ×
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="field">
                    <label><strong>Public ID</strong></label>
                    <input type="text" defaultValue={store.publicId} disabled style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-muted)' }} />
                    <p className="muted" style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>Public ID cannot be changed</p>
                  </div>
                  <div className="field" style={{ gridColumn: '1 / -1' }}>
                    <label><strong>Store Description</strong></label>
                    <textarea rows="3" placeholder="Describe your store..." style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontFamily: 'inherit' }} />
                  </div>
                  <div className="field">
                    <label><strong>Contact Email</strong></label>
                    <input type="email" placeholder="contact@yourstore.com" style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }} />
                  </div>
                  <div className="field">
                    <label><strong>Contact Phone</strong></label>
                    <input type="tel" placeholder="+27123456789" style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }} />
                  </div>
                </div>

                <div className="field" style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
                  <label><strong>Admin / Personal Details</strong></label>
                  <p className="muted" style={{ fontSize: '0.85rem', marginTop: '0.25rem', marginBottom: '1rem' }}>Update your personal information and password</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Full Name</label>
                      <input 
                        type="text" 
                        value={adminDetails.ownerName}
                        onChange={(e) => setAdminDetails({...adminDetails, ownerName: e.target.value})}
                        placeholder="Your full name" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Email Address</label>
                      <input 
                        type="email" 
                        value={adminDetails.email}
                        onChange={(e) => setAdminDetails({...adminDetails, email: e.target.value})}
                        placeholder="your.email@example.com" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Phone Number (Optional)</label>
                      <input 
                        type="tel" 
                        value={adminDetails.phone}
                        onChange={(e) => setAdminDetails({...adminDetails, phone: e.target.value})}
                        placeholder="+27 12 345 6789" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'var(--surface)', borderRadius: '0.75rem', border: '1px solid var(--border)' }}>
                    <label style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--text-strong)', display: 'block', marginBottom: '0.75rem' }}>Change Password</label>
                    <p className="muted" style={{ fontSize: '0.75rem', marginBottom: '1rem' }}>Leave blank to keep current password</p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Current Password</label>
                        <input 
                          type="password" 
                          value={adminDetails.currentPassword}
                          onChange={(e) => setAdminDetails({...adminDetails, currentPassword: e.target.value})}
                          placeholder="Enter current password" 
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>New Password</label>
                        <input 
                          type="password" 
                          value={adminDetails.newPassword}
                          onChange={(e) => setAdminDetails({...adminDetails, newPassword: e.target.value})}
                          placeholder="Min. 8 characters" 
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Confirm New Password</label>
                        <input 
                          type="password" 
                          value={adminDetails.confirmPassword}
                          onChange={(e) => setAdminDetails({...adminDetails, confirmPassword: e.target.value})}
                          placeholder="Confirm password" 
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleSaveAdminDetails}
                    disabled={savingAdminDetails}
                    style={{
                      marginTop: '1rem',
                      padding: '0.75rem 1.5rem',
                      background: savingAdminDetails ? 'var(--border)' : 'linear-gradient(135deg, #10b981, #059669)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '0.5rem',
                      fontSize: '0.875rem',
                      fontWeight: '600',
                      cursor: savingAdminDetails ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                    onMouseOver={(e) => !savingAdminDetails && (e.target.style.transform = 'translateY(-2px)')}
                    onMouseOut={(e) => !savingAdminDetails && (e.target.style.transform = 'translateY(0)')}
                  >
                    {savingAdminDetails ? '⏳ Saving...' : '💾 Save Admin Details'}
                  </button>
                </div>

                <div className="field" style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
                  <label><strong>Theme Customization</strong></label>
                  <p className="muted" style={{ fontSize: '0.85rem', marginTop: '0.25rem', marginBottom: '1rem' }}>Customize your store's color theme</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>Primary Color</label>
                      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                        <input 
                          type="color" 
                          value={themeColor}
                          onChange={(e) => setThemeColor(e.target.value)}
                          style={{ width: '60px', height: '40px', borderRadius: '0.5rem', border: '1px solid var(--border)', cursor: 'pointer' }}
                        />
                        <input 
                          type="text" 
                          value={themeColor}
                          onChange={(e) => setThemeColor(e.target.value)}
                          placeholder="#3b82f6"
                          style={{ flex: 1, padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }}
                        />
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>Preview</label>
                      <div style={{ 
                        padding: '0.75rem 1.25rem', 
                        borderRadius: '0.5rem', 
                        background: themeColor,
                        color: getContrastColor(themeColor),
                        textAlign: 'center',
                        fontWeight: '600',
                        border: '1px solid var(--border)'
                      }}>
                        Sample Button
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <button 
                      type="button"
                      onClick={() => setThemeColor('#3b82f6')}
                      style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border)', background: '#3b82f6', color: '#ffffff', cursor: 'pointer', fontSize: '0.75rem' }}
                    >
                      Blue
                    </button>
                    <button 
                      type="button"
                      onClick={() => setThemeColor('#10b981')}
                      style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border)', background: '#10b981', color: '#ffffff', cursor: 'pointer', fontSize: '0.75rem' }}
                    >
                      Green
                    </button>
                    <button 
                      type="button"
                      onClick={() => setThemeColor('#8b5cf6')}
                      style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border)', background: '#8b5cf6', color: '#ffffff', cursor: 'pointer', fontSize: '0.75rem' }}
                    >
                      Purple
                    </button>
                    <button 
                      type="button"
                      onClick={() => setThemeColor('#f59e0b')}
                      style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border)', background: '#f59e0b', color: '#000000', cursor: 'pointer', fontSize: '0.75rem' }}
                    >
                      Orange
                    </button>
                    <button 
                      type="button"
                      onClick={() => setThemeColor('#ef4444')}
                      style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border)', background: '#ef4444', color: '#ffffff', cursor: 'pointer', fontSize: '0.75rem' }}
                    >
                      Red
                    </button>
                    <button 
                      type="button"
                      onClick={() => setThemeColor('#06b6d4')}
                      style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border)', background: '#06b6d4', color: '#ffffff', cursor: 'pointer', fontSize: '0.75rem' }}
                    >
                      Cyan
                    </button>
                    <button 
                      type="button"
                      onClick={() => setThemeColor('#ec4899')}
                      style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border)', background: '#ec4899', color: '#ffffff', cursor: 'pointer', fontSize: '0.75rem' }}
                    >
                      Pink
                    </button>
                    <button 
                      type="button"
                      onClick={() => setThemeColor('#000000')}
                      style={{ padding: '0.5rem 1rem', borderRadius: '0.375rem', border: '1px solid var(--border)', background: '#000000', color: '#ffffff', cursor: 'pointer', fontSize: '0.75rem' }}
                    >
                      Black
                    </button>
                  </div>
                </div>

                <div className="field" style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
                  <label><strong>Social Media Links</strong></label>
                  <p className="muted" style={{ fontSize: '0.85rem', marginTop: '0.25rem', marginBottom: '1rem' }}>Connect your social media accounts (optional)</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Facebook</label>
                      <input 
                        type="url" 
                        value={socialLinks.facebook}
                        onChange={(e) => setSocialLinks({...socialLinks, facebook: e.target.value})}
                        placeholder="https://facebook.com/yourpage" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Twitter</label>
                      <input 
                        type="url" 
                        value={socialLinks.twitter}
                        onChange={(e) => setSocialLinks({...socialLinks, twitter: e.target.value})}
                        placeholder="https://twitter.com/yourhandle" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Instagram</label>
                      <input 
                        type="url" 
                        value={socialLinks.instagram}
                        onChange={(e) => setSocialLinks({...socialLinks, instagram: e.target.value})}
                        placeholder="https://instagram.com/yourhandle" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>TikTok</label>
                      <input 
                        type="url" 
                        value={socialLinks.tiktok}
                        onChange={(e) => setSocialLinks({...socialLinks, tiktok: e.target.value})}
                        placeholder="https://tiktok.com/@yourhandle" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>YouTube</label>
                      <input 
                        type="url" 
                        value={socialLinks.youtube}
                        onChange={(e) => setSocialLinks({...socialLinks, youtube: e.target.value})}
                        placeholder="https://youtube.com/yourchannel" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>WhatsApp</label>
                      <input 
                        type="text" 
                        value={socialLinks.whatsapp}
                        onChange={(e) => setSocialLinks({...socialLinks, whatsApp: e.target.value})}
                        placeholder="+27123456789" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                  </div>
                </div>

                <div className="field" style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
                  <label><strong>Hero Section</strong></label>
                  <p className="muted" style={{ fontSize: '0.85rem', marginTop: '0.25rem', marginBottom: '1rem' }}>Customize your storefront hero section</p>
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Hero Title</label>
                      <input 
                        type="text" 
                        value={heroSettings.title}
                        onChange={(e) => setHeroSettings({...heroSettings, title: e.target.value})}
                        placeholder="Discover Quality Products" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Hero Subtitle</label>
                      <input 
                        type="text" 
                        value={heroSettings.subtitle}
                        onChange={(e) => setHeroSettings({...heroSettings, subtitle: e.target.value})}
                        placeholder="Curated collection of premium items for your lifestyle" 
                        style={{ width: '100%', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem' }}>Hero Image</label>
                      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        <input 
                          type="url" 
                          value={heroSettings.image.startsWith('data:') ? '' : heroSettings.image}
                          onChange={(e) => setHeroSettings({...heroSettings, image: e.target.value})}
                          placeholder="https://example.com/hero-image.jpg" 
                          style={{ flex: 1, padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontSize: '0.875rem' }} 
                        />
                        <label 
                          htmlFor="hero-file-upload"
                          style={{ 
                            padding: '0.5rem 1rem', 
                            borderRadius: '0.5rem', 
                            border: '1px solid var(--border)', 
                            background: themeColor, 
                            color: getContrastColor(themeColor), 
                            fontSize: '0.875rem',
                            cursor: 'pointer',
                            fontWeight: '600',
                            whiteSpace: 'nowrap',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.25rem'
                          }}
                        >
                          📁 Upload
                        </label>
                        <input 
                          id="hero-file-upload"
                          type="file" 
                          accept="image/*"
                          onChange={handleHeroImageUpload}
                          style={{ display: 'none' }} 
                        />
                      </div>
                      <p className="muted" style={{ fontSize: '0.75rem', marginTop: '0.25rem' }}>Enter URL or upload from device. Leave empty to use first product image or gradient</p>
                    </div>
                    {heroSettings.image && (
                      <div>
                        <label style={{ fontSize: '0.875rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem' }}>Preview</label>
                        <img 
                          src={heroSettings.image} 
                          alt="Hero preview" 
                          style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', borderRadius: '0.5rem', border: '1px solid var(--border)' }}
                          onError={(e) => e.target.style.display = 'none'}
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ marginTop: '1.5rem' }}>
                  <button className="btn btn-primary">Save Changes</button>
                </div>
              </div>
            </div>
          )}

          {active==='share' && (
            <div className="panel">
              <div className="panel-title">Share Your Store</div>
              <div style={{ padding: '1rem' }}>
                <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--surface)', borderRadius: '0.75rem', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <span style={{ fontSize: '1.5rem' }}>ℹ️</span>
                    <strong style={{ color: 'var(--text-strong)' }}>Customer View</strong>
                  </div>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '0.75rem', lineHeight: '1.5' }}>
                    When customers visit your store URL, they will see ONLY the storefront without any admin panel or management tools. Test the customer experience below:
                  </p>
                  <button 
                    className="btn btn-primary" 
                    onClick={() => {
                      // Open preview tab in new window
                      const previewWindow = window.open('about:blank', '_blank')
                      if (previewWindow) {
                        // Get the preview content
                        const previewContent = document.querySelector('.storefront-preview')
                        if (previewContent) {
                          const clonedContent = previewContent.cloneNode(true)
                          previewWindow.document.write(`
                            <!DOCTYPE html>
                            <html>
                            <head>
                              <title>${store.name} - Storefront</title>
                              <meta charset="utf-8">
                              <meta name="viewport" content="width=device-width, initial-scale=1">
                              <style>
                                * { margin: 0; padding: 0; box-sizing: border-box; }
                                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
                                ${Array.from(document.styleSheets)
                                  .map(sheet => {
                                    try {
                                      return Array.from(sheet.cssRules).map(rule => rule.cssText).join('\n')
                                    } catch(e) { return '' }
                                  }).join('\n')}
                              </style>
                            </head>
                            <body>
                              ${clonedContent.outerHTML}
                            </body>
                            </html>
                          `)
                          previewWindow.document.close()
                        }
                      }
                    }}
                    style={{ width: '100%', justifyContent: 'center', gap: '0.5rem' }}
                  >
                    🌐 View Storefront (Customer View)
                  </button>
                </div>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label><strong>Store URL</strong></label>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <input type="text" readOnly value={`https://tradestack.app/${store.publicId}`} style={{ flex: 1, padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-strong)' }} />
                    <button className="btn btn-primary" onClick={() => {
                      navigator.clipboard.writeText(`https://tradestack.app/${store.publicId}`)
                      showAlert('Link Copied! 📋', 'Store URL copied! Share this link with customers to let them browse your products.', 'success')
                    }}>Copy</button>
                  </div>
                  <p className="muted" style={{ fontSize: '0.75rem', marginTop: '0.5rem' }}>Customers will see a clean storefront without admin tools</p>
                </div>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label><strong>Send Store Invite</strong></label>
                  <p className="muted" style={{ fontSize: '0.85rem', marginTop: '0.25rem', marginBottom: '1rem' }}>Invite customers via email to visit your store</p>
                  
                  <div style={{ background: 'var(--surface)', padding: '1.25rem', borderRadius: '0.75rem', border: '1px solid var(--border)' }}>
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ fontSize: '0.875rem', marginBottom: '0.5rem', display: 'block' }}>Email Address</label>
                      <input 
                        type="email" 
                        placeholder="customer@example.com"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        style={{ 
                          width: '100%', 
                          padding: '0.625rem', 
                          borderRadius: '0.5rem', 
                          border: '1px solid var(--border)', 
                          background: 'var(--bg)', 
                          color: 'var(--text-strong)',
                          fontSize: '0.875rem'
                        }} 
                      />
                    </div>
                    
                    <div style={{ marginBottom: '1rem' }}>
                      <label style={{ fontSize: '0.875rem', marginBottom: '0.5rem', display: 'block' }}>Custom Message (Optional)</label>
                      <textarea 
                        placeholder={`You've been invited to check out ${store.name}!`}
                        value={inviteMessage}
                        onChange={(e) => setInviteMessage(e.target.value)}
                        rows={3}
                        style={{ 
                          width: '100%', 
                          padding: '0.625rem', 
                          borderRadius: '0.5rem', 
                          border: '1px solid var(--border)', 
                          background: 'var(--bg)', 
                          color: 'var(--text-strong)',
                          fontSize: '0.875rem',
                          resize: 'vertical'
                        }} 
                      />
                    </div>
                    
                    <button 
                      className="btn btn-primary" 
                      onClick={sendStoreInvite}
                      disabled={sendingInvite || !inviteEmail}
                      style={{ width: '100%', justifyContent: 'center', gap: '0.5rem' }}
                    >
                      {sendingInvite ? '⏳ Sending...' : '📧 Send Invite'}
                    </button>
                  </div>

                  {/* Invites List with Live Updates */}
                  {invites.length > 0 && (
                    <div style={{ marginTop: '1.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <label><strong>Sent Invites</strong></label>
                        <span style={{ 
                          fontSize: '0.75rem', 
                          background: 'var(--brand)', 
                          color: 'white', 
                          padding: '0.25rem 0.5rem', 
                          borderRadius: '0.375rem',
                          fontWeight: '600'
                        }}>
                          🔴 Live
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        {invites.map(invite => (
                          <div 
                            key={invite.id}
                            style={{ 
                              background: 'var(--surface)', 
                              padding: '1rem', 
                              borderRadius: '0.5rem', 
                              border: '1px solid var(--border)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start'
                            }}
                          >
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: '600', color: 'var(--text-strong)', marginBottom: '0.25rem' }}>
                                {invite.email}
                              </div>
                              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                                Sent {new Date(invite.sentAt).toLocaleString()}
                              </div>
                              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <span style={{ 
                                  fontSize: '0.7rem', 
                                  padding: '0.25rem 0.5rem', 
                                  borderRadius: '0.25rem',
                                  background: '#10b981',
                                  color: 'white',
                                  fontWeight: '500'
                                }}>
                                  ✓ Sent
                                </span>
                                {invite.opened && (
                                  <span style={{ 
                                    fontSize: '0.7rem', 
                                    padding: '0.25rem 0.5rem', 
                                    borderRadius: '0.25rem',
                                    background: '#3b82f6',
                                    color: 'white',
                                    fontWeight: '500',
                                    animation: 'slideInRight 0.3s ease-out'
                                  }}>
                                    👁️ Opened
                                  </span>
                                )}
                                {invite.clicked && (
                                  <span style={{ 
                                    fontSize: '0.7rem', 
                                    padding: '0.25rem 0.5rem', 
                                    borderRadius: '0.25rem',
                                    background: '#8b5cf6',
                                    color: 'white',
                                    fontWeight: '500',
                                    animation: 'slideInRight 0.3s ease-out'
                                  }}>
                                    🔗 Clicked
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              onClick={() => deleteInvite(invite.id)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--text-muted)',
                                cursor: 'pointer',
                                fontSize: '1.25rem',
                                padding: '0.25rem',
                                transition: 'color 0.2s'
                              }}
                              onMouseOver={(e) => e.target.style.color = '#ef4444'}
                              onMouseOut={(e) => e.target.style.color = 'var(--text-muted)'}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label><strong>Share on Social Media</strong></label>
                  <p className="muted" style={{ fontSize: '0.85rem', marginTop: '0.25rem', marginBottom: '1rem' }}>Share your store with your followers</p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem', marginTop: '0.5rem' }}>
                    <button 
                      onClick={() => {
                        const url = `https://tradestack.app/${store.publicId}`
                        const text = `Check out my store: ${store.name}`
                        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`, '_blank', 'width=600,height=400')
                      }}
                      style={{ 
                        padding: '0.5rem 0.75rem', 
                        background: '#1877F2', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '0.5rem', 
                        fontWeight: '600', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                      onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                    >
                      Facebook
                    </button>
                    <button 
                      onClick={() => {
                        const url = `https://tradestack.app/${store.publicId}`
                        const text = `Check out my store: ${store.name}`
                        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank', 'width=600,height=400')
                      }}
                      style={{ 
                        padding: '0.5rem 0.75rem', 
                        background: '#1DA1F2', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '0.5rem', 
                        fontWeight: '600', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                      onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                    >
                      Twitter
                    </button>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(`https://tradestack.app/${store.publicId}`)
                        showAlert('Link Copied! 📋', 'Store link copied! Share it on Instagram.', 'success')
                      }}
                      style={{ 
                        padding: '0.5rem 0.75rem', 
                        background: 'linear-gradient(45deg, #f58529, #dd2a7b, #8134af, #515bd4)', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '0.5rem', 
                        fontWeight: '600', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                      onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                    >
                      Instagram
                    </button>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(`https://tradestack.app/${store.publicId}`)
                        showAlert('Link Copied! 📋', 'Store link copied! Share it on TikTok.', 'success')
                      }}
                      style={{ 
                        padding: '0.5rem 0.75rem', 
                        background: '#000000', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '0.5rem', 
                        fontWeight: '600', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                      onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                    >
                      TikTok
                    </button>
                    <button 
                      onClick={() => {
                        const url = `https://tradestack.app/${store.publicId}`
                        window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank', 'width=600,height=400')
                      }}
                      style={{ 
                        padding: '0.5rem 0.75rem', 
                        background: '#0A66C2', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '0.5rem', 
                        fontWeight: '600', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                      onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                    >
                      LinkedIn
                    </button>
                    <button 
                      onClick={() => {
                        const url = `https://tradestack.app/${store.publicId}`
                        const text = `Check out my store: ${store.name} ${url}`
                        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
                      }}
                      style={{ 
                        padding: '0.5rem 0.75rem', 
                        background: '#25D366', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '0.5rem', 
                        fontWeight: '600', 
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.75rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                      onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
                    >
                      WhatsApp
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Add Product Modal */}
      {showAddProductModal && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowAddProductModal(false)}>
          <div className="modal" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3>Add New Product</h3>
              <button className="icon-btn" onClick={() => setShowAddProductModal(false)}>✕</button>
            </div>
            <form onSubmit={handleAddProduct} style={{ padding: '1.5rem' }}>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Product Name</strong> <span style={{ color: 'var(--brand)' }}>*</span></label>
                <input 
                  type="text" 
                  value={newProduct.name} 
                  onChange={(e) => setNewProduct({...newProduct, name: e.target.value})}
                  placeholder="e.g., Blue T-Shirt"
                  required
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>SKU</strong></label>
                <input 
                  type="text" 
                  value={newProduct.sku} 
                  onChange={(e) => setNewProduct({...newProduct, sku: e.target.value})}
                  placeholder="Auto-generated if empty"
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="field">
                  <label><strong>Price</strong> <span style={{ color: 'var(--brand)' }}>*</span></label>
                  <input 
                    type="number" 
                    step="0.01"
                    value={newProduct.price} 
                    onChange={(e) => setNewProduct({...newProduct, price: e.target.value})}
                    placeholder="0.00"
                    required
                    style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                  />
                </div>
                <div className="field">
                  <label><strong>Stock</strong></label>
                  <input 
                    type="number" 
                    value={newProduct.stock} 
                    onChange={(e) => setNewProduct({...newProduct, stock: e.target.value})}
                    placeholder="0"
                    style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                  />
                </div>
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Category</strong></label>
                <input 
                  type="text" 
                  value={newProduct.category} 
                  onChange={(e) => setNewProduct({...newProduct, category: e.target.value})}
                  placeholder="e.g., Apparel, Electronics, Accessories"
                  list="category-suggestions"
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
                <datalist id="category-suggestions">
                  <option value="Apparel" />
                  <option value="Electronics" />
                  <option value="Home & Living" />
                  <option value="Accessories" />
                  <option value="Beauty" />
                  <option value="Sports" />
                  <option value="Books" />
                  <option value="Toys" />
                  <option value="Food" />
                  <option value="Health" />
                </datalist>
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Main Product Image</strong></label>
                <input 
                  type="file" 
                  accept="image/*"
                  disabled={isAddingProduct}
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      try {
                        // Show loading state
                        setNewProduct({...newProduct, image: 'loading'})
                        
                        // Compress image for better performance
                        const compressed = await compressImage(file)
                        setNewProduct({...newProduct, image: compressed})
                      } catch (error) {
                        console.error('Image compression failed:', error)
                        showAlert('Upload Error', 'Failed to process image. Please try a different file.', 'error')
                        setNewProduct({...newProduct, image: null})
                      }
                    }
                  }}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
                {newProduct.image && (
                  <div style={{ marginTop: '0.5rem', width: '100px', height: '100px', borderRadius: '0.5rem', background: newProduct.image === 'loading' ? 'var(--surface)' : `url(${newProduct.image}) center/cover`, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {newProduct.image === 'loading' && (
                      <div className="spinner" style={{
                        width: '24px',
                        height: '24px',
                        border: '3px solid var(--border)',
                        borderTop: '3px solid var(--brand)',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite'
                      }} />
                    )}
                  </div>
                )}
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Additional Images</strong> <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>(Gallery - Max 6 images)</span></label>
                <input 
                  type="file" 
                  accept="image/*"
                  multiple
                  disabled={isAddingProduct}
                  onChange={async (e) => {
                    const files = Array.from(e.target.files || []).slice(0, 6) // Limit to 6 images
                    if (files.length === 0) return
                    
                    try {
                      // Show loading state
                      setNewProduct({...newProduct, images: ['loading']})
                      
                      // Compress all images in parallel
                      const compressedImages = await Promise.all(
                        files.map(file => compressImage(file, 1000, 0.75))
                      )
                      
                      setNewProduct({...newProduct, images: compressedImages})
                    } catch (error) {
                      console.error('Image compression failed:', error)
                      showAlert('Upload Error', 'Failed to process images. Please try again.', 'error')
                      setNewProduct({...newProduct, images: []})
                    }
                  }}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
                {newProduct.images && newProduct.images.length > 0 && (
                  <div style={{ marginTop: '0.5rem', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                    {newProduct.images[0] === 'loading' ? (
                      <div style={{ aspectRatio: '1', borderRadius: '0.5rem', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <div className="spinner" style={{
                          width: '20px',
                          height: '20px',
                          border: '2px solid var(--border)',
                          borderTop: '2px solid var(--brand)',
                          borderRadius: '50%',
                          animation: 'spin 0.8s linear infinite'
                        }} />
                      </div>
                    ) : (
                      newProduct.images.map((img, idx) => (
                        <div key={idx} style={{ aspectRatio: '1', borderRadius: '0.5rem', background: `url(${img}) center/cover`, border: '1px solid var(--border)' }} />
                      ))
                    )}
                  </div>
                )}
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Product Video</strong> <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>(Optional)</span></label>
                <input 
                  type="file" 
                  accept="video/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      const reader = new FileReader()
                      reader.onload = (evt) => setNewProduct({...newProduct, video: evt.target.result})
                      reader.readAsDataURL(file)
                    }
                  }}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
                {newProduct.video && (
                  <div style={{ marginTop: '0.5rem', padding: '1rem', background: 'var(--surface)', borderRadius: '0.5rem', border: '1px solid var(--border)', textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>▶️</div>
                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.875rem' }}>Video uploaded successfully</p>
                  </div>
                )}
              </div>
              <div className="field" style={{ marginBottom: '1.5rem' }}>
                <label><strong>Status</strong></label>
                <select 
                  value={newProduct.status} 
                  onChange={(e) => setNewProduct({...newProduct, status: e.target.value})}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                >
                  <option value="Active">Active</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button 
                  type="button" 
                  className="btn" 
                  onClick={() => setShowAddProductModal(false)}
                  disabled={isAddingProduct}
                  style={{ opacity: isAddingProduct ? 0.5 : 1, cursor: isAddingProduct ? 'not-allowed' : 'pointer' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn btn-primary"
                  disabled={isAddingProduct}
                  style={{ 
                    position: 'relative',
                    minWidth: '120px',
                    opacity: isAddingProduct ? 0.9 : 1,
                    cursor: isAddingProduct ? 'wait' : 'pointer'
                  }}
                >
                  {isAddingProduct ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center' }}>
                      <span className="spinner" style={{
                        width: '14px',
                        height: '14px',
                        border: '2px solid rgba(255,255,255,0.3)',
                        borderTop: '2px solid white',
                        borderRadius: '50%',
                        animation: 'spin 0.8s linear infinite'
                      }} />
                      Adding...
                    </span>
                  ) : (
                    'Add Product'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {showEditProductModal && editingProduct && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowEditProductModal(false)}>
          <div className="modal" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3>Edit Product</h3>
              <button className="icon-btn" onClick={() => setShowEditProductModal(false)}>✕</button>
            </div>
            <form onSubmit={handleUpdateProduct} style={{ padding: '1.5rem' }}>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>SKU</strong></label>
                <input 
                  type="text" 
                  value={editingProduct.id} 
                  disabled
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-muted)' }}
                />
                <p className="muted" style={{ fontSize: '0.85rem', marginTop: '0.25rem' }}>SKU cannot be changed</p>
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Product Name</strong> <span style={{ color: 'var(--brand)' }}>*</span></label>
                <input 
                  type="text" 
                  value={editingProduct.name} 
                  onChange={(e) => setEditingProduct({...editingProduct, name: e.target.value})}
                  placeholder="e.g., Blue T-Shirt"
                  required
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="field">
                  <label><strong>Price</strong> <span style={{ color: 'var(--brand)' }}>*</span></label>
                  <input 
                    type="number" 
                    step="0.01"
                    value={editingProduct.price} 
                    onChange={(e) => setEditingProduct({...editingProduct, price: e.target.value})}
                    placeholder="0.00"
                    required
                    style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                  />
                </div>
                <div className="field">
                  <label><strong>Stock</strong></label>
                  <input 
                    type="number" 
                    value={editingProduct.stock} 
                    onChange={(e) => setEditingProduct({...editingProduct, stock: e.target.value})}
                    placeholder="0"
                    style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                  />
                </div>
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Category</strong></label>
                <input 
                  type="text" 
                  value={editingProduct.category || ''} 
                  onChange={(e) => setEditingProduct({...editingProduct, category: e.target.value})}
                  placeholder="e.g., Apparel, Electronics, Accessories"
                  list="category-suggestions-edit"
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
                <datalist id="category-suggestions-edit">
                  <option value="Apparel" />
                  <option value="Electronics" />
                  <option value="Home & Living" />
                  <option value="Accessories" />
                  <option value="Beauty" />
                  <option value="Sports" />
                  <option value="Books" />
                  <option value="Toys" />
                  <option value="Food" />
                  <option value="Health" />
                </datalist>
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Main Product Image</strong></label>
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      const reader = new FileReader()
                      reader.onload = (evt) => setEditingProduct({...editingProduct, image: evt.target.result})
                      reader.readAsDataURL(file)
                    }
                  }}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
                {editingProduct.image && (
                  <div style={{ marginTop: '0.5rem', width: '100px', height: '100px', borderRadius: '0.5rem', background: `url(${editingProduct.image}) center/cover`, border: '1px solid var(--border)' }} />
                )}
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Additional Images (Gallery)</strong></label>
                <input 
                  type="file" 
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files || [])
                    if (files.length > 0) {
                      Promise.all(
                        files.map(file => {
                          return new Promise((resolve) => {
                            const reader = new FileReader()
                            reader.onload = (evt) => resolve(evt.target.result)
                            reader.readAsDataURL(file)
                          })
                        })
                      ).then(imageArray => {
                        setEditingProduct({...editingProduct, images: [...(editingProduct.images || []), ...imageArray]})
                      })
                    }
                  }}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
                {editingProduct.images && editingProduct.images.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                    {editingProduct.images.map((img, idx) => (
                      <div key={idx} style={{ width: '80px', height: '80px', borderRadius: '0.5rem', background: `url(${img}) center/cover`, border: '1px solid var(--border)' }} />
                    ))}
                  </div>
                )}
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Product Video</strong></label>
                <input 
                  type="file" 
                  accept="video/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      const reader = new FileReader()
                      reader.onload = (evt) => setEditingProduct({...editingProduct, video: evt.target.result})
                      reader.readAsDataURL(file)
                    }
                  }}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
                {editingProduct.video && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text)', padding: '0.5rem', background: 'var(--hover)', borderRadius: '0.5rem' }}>✓ Video uploaded</div>
                )}
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Additional Images (Gallery)</strong></label>
                <input 
                  type="file" 
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files || [])
                    if (files.length > 0) {
                      Promise.all(
                        files.map(file => {
                          return new Promise((resolve) => {
                            const reader = new FileReader()
                            reader.onload = (evt) => resolve(evt.target.result)
                            reader.readAsDataURL(file)
                          })
                        })
                      ).then(imageArray => {
                        setEditingProduct({...editingProduct, images: [...(editingProduct.images || []), ...imageArray]})
                      })
                    }
                  }}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
                {editingProduct.images && editingProduct.images.length > 0 && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                    {editingProduct.images.map((img, idx) => (
                      <div key={idx} style={{ width: '80px', height: '80px', borderRadius: '0.5rem', background: `url(${img}) center/cover`, border: '1px solid var(--border)' }} />
                    ))}
                  </div>
                )}
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Product Video</strong></label>
                <input 
                  type="file" 
                  accept="video/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      const reader = new FileReader()
                      reader.onload = (evt) => setEditingProduct({...editingProduct, video: evt.target.result})
                      reader.readAsDataURL(file)
                    }
                  }}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                />
                {editingProduct.video && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text)', padding: '0.5rem', background: 'var(--hover)', borderRadius: '0.5rem' }}>✓ Video uploaded</div>
                )}
              </div>
              <div className="field" style={{ marginBottom: '1.5rem' }}>
                <label><strong>Status</strong></label>
                <select 
                  value={editingProduct.status} 
                  onChange={(e) => setEditingProduct({...editingProduct, status: e.target.value})}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                >
                  <option value="Active">Active</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn" onClick={() => setShowEditProductModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Order Modal */}
      {showEditOrderModal && editingOrder && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowEditOrderModal(false)}>
          <div className="modal" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3>Edit Order</h3>
              <button className="icon-btn" onClick={() => setShowEditOrderModal(false)}>✕</button>
            </div>
            <form onSubmit={handleUpdateOrder} style={{ padding: '1.5rem' }}>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Order ID</strong></label>
                <input 
                  type="text" 
                  value={editingOrder.id} 
                  disabled
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-muted)' }}
                />
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Customer</strong></label>
                <input 
                  type="text" 
                  value={editingOrder.customer} 
                  disabled
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-muted)' }}
                />
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Order Status</strong></label>
                <select 
                  value={editingOrder.status} 
                  onChange={(e) => setEditingOrder({...editingOrder, status: e.target.value})}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                  <option value="Fulfilled">Fulfilled</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Delivery Method</strong></label>
                <select 
                  value={editingOrder.deliveryMethod} 
                  onChange={(e) => setEditingOrder({...editingOrder, deliveryMethod: e.target.value})}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                >
                  <option value="Delivery">Delivery</option>
                  <option value="Collection">Collection</option>
                </select>
              </div>
              <div className="field" style={{ marginBottom: '1rem' }}>
                <label><strong>Collection/Delivery Status</strong></label>
                <select 
                  value={editingOrder.collectionStatus} 
                  onChange={(e) => setEditingOrder({...editingOrder, collectionStatus: e.target.value})}
                  style={{ width: '100%', marginTop: '0.5rem', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                >
                  <option value="Processing">Processing</option>
                  <option value="Ready to Collect">Ready to Collect</option>
                  <option value="Out for Delivery">Out for Delivery</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Collected">Collected</option>
                </select>
              </div>
              <div className="field" style={{ marginBottom: '1.5rem' }}>
                <label><strong>Progress (%)</strong></label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.5rem' }}>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    step="5"
                    value={editingOrder.progress} 
                    onChange={(e) => setEditingOrder({...editingOrder, progress: e.target.value})}
                    style={{ flex: 1 }}
                  />
                  <span style={{ fontWeight: '600', color: 'var(--text-strong)', minWidth: '45px' }}>{editingOrder.progress}%</span>
                </div>
                <div style={{ marginTop: '0.5rem', height: '0.5rem', background: 'var(--surface)', borderRadius: '999px', overflow: 'hidden' }}>
                  <div style={{ 
                    width: `${editingOrder.progress}%`, 
                    height: '100%', 
                    background: editingOrder.progress === 100 ? '#10b981' : editingOrder.progress >= 50 ? '#3b82f6' : '#f59e0b',
                    transition: 'width 0.3s'
                  }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn" onClick={() => setShowEditOrderModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Update Order</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Export Order Modal */}
      {showExportModal && exportingOrder && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowExportModal(false)}>
          <div className="modal" style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3>Export Order Details</h3>
              <button className="icon-btn" onClick={() => setShowExportModal(false)}>✕</button>
            </div>
            <div style={{ padding: '1.5rem' }}>
              <div style={{ background: 'var(--surface)', padding: '1rem', borderRadius: '0.75rem', marginBottom: '1.5rem' }}>
                <h4 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Order Summary</h4>
                <div style={{ fontSize: '0.9rem', lineHeight: '1.8' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Order ID:</span>
                    <strong>{exportingOrder.id}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Customer:</span>
                    <strong>{exportingOrder.customer}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Status:</span>
                    <span style={{ 
                      padding: '0.125rem 0.5rem', 
                      borderRadius: '0.375rem', 
                      fontSize: '0.75rem', 
                      fontWeight: '600',
                      background: exportingOrder.status === 'Fulfilled' ? '#d1fae5' : exportingOrder.status === 'Paid' ? '#dbeafe' : '#fef3c7',
                      color: exportingOrder.status === 'Fulfilled' ? '#065f46' : exportingOrder.status === 'Paid' ? '#1e40af' : '#92400e'
                    }}>
                      {exportingOrder.status}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Delivery Method:</span>
                    <strong>{exportingOrder.deliveryMethod}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Collection Status:</span>
                    <strong>{exportingOrder.collectionStatus}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Progress:</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ width: '100px', height: '0.5rem', background: 'var(--bg)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ 
                          width: `${exportingOrder.progress}%`, 
                          height: '100%', 
                          background: exportingOrder.progress === 100 ? '#10b981' : exportingOrder.progress >= 50 ? '#3b82f6' : '#f59e0b'
                        }} />
                      </div>
                      <strong>{exportingOrder.progress}%</strong>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total:</span>
                    <strong>R{exportingOrder.total.toFixed(2)}</strong>
                  </div>
                </div>
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Customer Email</label>
                <input 
                  type="email" 
                  value={exportingOrder.customerEmail} 
                  onChange={(e) => setExportingOrder({...exportingOrder, customerEmail: e.target.value})}
                  placeholder="customer@example.com"
                  style={{ width: '100%', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)' }}
                />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Customer WhatsApp Number</label>
                <input 
                  type="tel" 
                  value={exportingOrder.customerPhone} 
                  onChange={(e) => setExportingOrder({...exportingOrder, customerPhone: e.target.value})}
                  placeholder="+27123456789"
                  style={{ width: '100%', padding: '0.625rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button 
                  className="btn" 
                  onClick={exportToWhatsApp}
                  style={{ flex: 1, background: '#25D366', borderColor: '#25D366', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                  disabled={!exportingOrder.customerPhone}
                >
                  <span style={{ fontSize: '1.2rem' }}>📱</span>
                  Send via WhatsApp
                </button>
                <button 
                  className="btn btn-secondary" 
                  onClick={exportToEmail}
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                  disabled={!exportingOrder.customerEmail}
                >
                  <span style={{ fontSize: '1.2rem' }}>✉️</span>
                  Send via Email
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer Support Chat Modal */}
      {showChatModal && activeChatCustomer && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowChatModal(false)}>
          <div className="modal" style={{ maxWidth: '600px', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <div>
                <h3>Chat with {activeChatCustomer.name}</h3>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  {activeChatCustomer.email} • {activeChatCustomer.phone}
                </div>
              </div>
              <button className="icon-btn" onClick={() => setShowChatModal(false)}>✕</button>
            </div>
            
            {/* Chat Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', background: 'var(--surface)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {(customerChats[activeChatCustomer.id] || []).map(msg => (
                <div 
                  key={msg.id} 
                  style={{ 
                    display: 'flex', 
                    justifyContent: msg.sender === 'admin' ? 'flex-end' : 'flex-start'
                  }}
                >
                  <div style={{ 
                    maxWidth: '70%',
                    padding: '0.75rem 1rem',
                    borderRadius: '1rem',
                    background: msg.sender === 'admin' ? '#3b82f6' : '#ffffff',
                    color: msg.sender === 'admin' ? '#ffffff' : '#111827',
                    border: msg.sender === 'customer' ? '1px solid var(--border)' : 'none',
                    boxShadow: msg.sender === 'customer' ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
                  }}>
                    <div style={{ fontSize: '0.95rem', lineHeight: '1.5' }}>{msg.text}</div>
                    <div style={{ 
                      fontSize: '0.75rem', 
                      marginTop: '0.25rem',
                      opacity: 0.7
                    }}>
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Replies */}
            <div style={{ padding: '0.75rem 1.5rem', borderTop: '1px solid var(--border)', background: 'var(--bg)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Quick Replies:</div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => sendQuickReply('Thank you for contacting us! How can I help you today?')}
                  style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                >
                  👋 Greeting
                </button>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => sendQuickReply('Your order is being processed and will be shipped soon.')}
                  style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                >
                  📦 Order Update
                </button>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => sendQuickReply('We appreciate your business! Is there anything else I can help with?')}
                  style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                >
                  ✅ Close
                </button>
              </div>
            </div>

            {/* Message Input */}
            <form onSubmit={handleSendMessage} style={{ padding: '1.5rem', borderTop: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <input 
                  type="text"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  placeholder="Type your message..."
                  style={{ 
                    flex: 1, 
                    padding: '0.75rem 1rem', 
                    borderRadius: '0.5rem', 
                    border: '1px solid var(--border)', 
                    background: 'var(--bg)',
                    fontSize: '0.95rem'
                  }}
                />
                <button 
                  type="submit" 
                  className="btn"
                  disabled={!chatMessage.trim()}
                  style={{ padding: '0.75rem 1.5rem' }}
                >
                  Send 📤
                </button>
              </div>
              <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem' }}>
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    const whatsappUrl = `https://wa.me/${activeChatCustomer.phone.replace(/[^0-9]/g, '')}`
                    window.open(whatsappUrl, '_blank')
                  }}
                  style={{ fontSize: '0.85rem', padding: '0.5rem 1rem', background: '#25D366', borderColor: '#25D366', color: 'white' }}
                >
                  📱 Open in WhatsApp
                </button>
                <button 
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    window.location.href = `mailto:${activeChatCustomer.email}`
                  }}
                  style={{ fontSize: '0.85rem', padding: '0.5rem 1rem' }}
                >
                  ✉️ Send Email
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product View Modal */}
      {showProductViewModal && viewingProduct && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowProductViewModal(false)}>
          <div className="modal product-view-modal" style={{ maxWidth: '900px' }}>
            <div className="modal-header">
              <h3>{viewingProduct.name}</h3>
              <button className="icon-btn" onClick={() => setShowProductViewModal(false)}>✕</button>
            </div>
            <div style={{ padding: '1.5rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                {/* Left: Product Media */}
                <div>
                  <div className="product-view-image" style={{ position: 'relative' }}>
                    {isVideoPlaying && viewingProduct.video ? (
                      <video 
                        src={viewingProduct.video} 
                        controls 
                        autoPlay
                        style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '0.75rem', background: '#000' }}
                        onEnded={() => setIsVideoPlaying(false)}
                      />
                    ) : viewingProduct.images && viewingProduct.images.length > 0 ? (
                      <img src={viewingProduct.images[selectedImageIndex]} alt={viewingProduct.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '0.75rem' }} />
                    ) : viewingProduct.image ? (
                      <img src={viewingProduct.image} alt={viewingProduct.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '0.75rem' }} />
                    ) : (
                      <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg, #e0e7ff 0%, #f3f4f6 100%)', display: 'grid', placeItems: 'center', fontSize: '4rem', borderRadius: '0.75rem' }}>
                        📦
                      </div>
                    )}
                  </div>
                  {((viewingProduct.images && viewingProduct.images.length > 1) || viewingProduct.video) && (
                    <div style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                      {viewingProduct.images && viewingProduct.images.map((img, idx) => (
                        <div 
                          key={`img-${idx}`} 
                          onClick={() => { setSelectedImageIndex(idx); setIsVideoPlaying(false); }}
                          style={{ 
                            aspectRatio: '1', 
                            background: `url(${img}) center/cover`, 
                            borderRadius: '0.5rem', 
                            border: selectedImageIndex === idx && !isVideoPlaying ? '3px solid var(--primary)' : '1px solid var(--border)',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }} 
                        />
                      ))}
                      {viewingProduct.video && (
                        <div 
                          onClick={() => { setIsVideoPlaying(true); }}
                          style={{ 
                            aspectRatio: '1', 
                            background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)', 
                            borderRadius: '0.5rem', 
                            border: isVideoPlaying ? '3px solid var(--primary)' : '1px solid var(--border)',
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '2rem',
                            color: 'white'
                          }} 
                        >
                          ▶
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right: Product Details */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={handleToggleLike}
                        style={{ 
                          padding: '0.5rem 1rem', 
                          background: productLikes[viewingProduct.id] ? '#ef4444' : 'var(--surface)', 
                          border: '1px solid var(--border)', 
                          borderRadius: '999px', 
                          fontSize: '0.875rem', 
                          color: productLikes[viewingProduct.id] ? 'white' : 'var(--text-muted)',
                          cursor: 'pointer',
                          transition: 'all 0.2s',
                          fontWeight: '600'
                        }}
                      >
                        {productLikes[viewingProduct.id] ? '❤️ Liked' : '🤍 Like'}
                      </button>
                      <span style={{ padding: '0.375rem 0.75rem', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '999px', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                        👁️ {viewingProduct.views} views
                      </span>
                      {viewingProduct.category && (
                        <span style={{ padding: '0.375rem 0.75rem', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '999px', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                          {getCategoryIcon(viewingProduct.category)} {viewingProduct.category}
                        </span>
                      )}
                    </div>
                    <h2 style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--text-strong)', margin: '0 0 0.5rem 0' }}>
                      R{viewingProduct.price.toFixed(2)}
                    </h2>
                    <p style={{ color: viewingProduct.stock > 0 ? '#10b981' : '#ef4444', fontWeight: '600', margin: 0 }}>
                      {viewingProduct.stock > 0 ? `${viewingProduct.stock} in stock` : 'Out of stock'}
                    </p>
                  </div>

                  <div>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-strong)' }}>Description</h4>
                    <p style={{ color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
                      {viewingProduct.description || 'No description available for this product.'}
                    </p>
                  </div>

                  <div>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-strong)' }}>Product Details</h4>
                    <div style={{ display: 'grid', gap: '0.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'var(--surface)', borderRadius: '0.375rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>SKU:</span>
                        <span style={{ color: 'var(--text-strong)', fontWeight: '600' }}>{viewingProduct.id}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'var(--surface)', borderRadius: '0.375rem' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Status:</span>
                        <span style={{ color: 'var(--text-strong)', fontWeight: '600' }}>{viewingProduct.status}</span>
                      </div>
                    </div>
                  </div>

                  <button 
                    className="btn btn-primary" 
                    style={{ width: '100%', padding: '1rem', fontSize: '1.125rem' }}
                    onClick={() => {
                      if (viewingProduct.stock > 0) {
                        addToCart(viewingProduct)
                        showAlert('Added to Cart! 🛒', `${viewingProduct.name} has been added to your cart.`, 'success')
                      }
                    }}
                    disabled={viewingProduct.stock === 0}
                  >
                    {viewingProduct.stock > 0 ? '🛒 Add to Cart' : 'Out of Stock'}
                  </button>

                  {/* Feedback Section */}
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                    <h4 style={{ margin: '0 0 1rem 0', color: 'var(--text-strong)' }}>Customer Feedback</h4>
                    
                    {/* Display existing feedback */}
                    {productFeedback[viewingProduct.id] && productFeedback[viewingProduct.id].length > 0 && (
                      <div style={{ marginBottom: '1.5rem', maxHeight: '300px', overflowY: 'auto' }}>
                        {productFeedback[viewingProduct.id].map((feedback) => (
                          <div key={feedback.id} style={{ padding: '1rem', background: 'var(--surface)', borderRadius: '0.5rem', marginBottom: '0.75rem', border: '1px solid var(--border)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                              <span style={{ fontWeight: '600', color: 'var(--text-strong)', fontSize: '0.875rem' }}>{feedback.author}</span>
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{feedback.timestamp}</span>
                            </div>
                            <p style={{ margin: 0, color: 'var(--text)', lineHeight: '1.5', fontSize: '0.875rem' }}>{feedback.text}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {/* Feedback form */}
                    <form onSubmit={handleSubmitComment}>
                      <textarea
                        value={productComment}
                        onChange={(e) => setProductComment(e.target.value)}
                        placeholder="Share your thoughts or ask a question..."
                        rows="3"
                        style={{ 
                          width: '100%', 
                          padding: '0.75rem', 
                          borderRadius: '0.5rem', 
                          border: '1px solid var(--border)', 
                          background: 'var(--bg)', 
                          color: 'var(--text-strong)', 
                          fontFamily: 'inherit',
                          marginBottom: '0.75rem',
                          resize: 'vertical'
                        }}
                      />
                      <button type="submit" className="btn btn-secondary" style={{ width: '100%' }}>
                        💬 Send Message
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shopping Cart Modal */}
      {showCartModal && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowCartModal(false)}>
          <div className="modal" style={{ maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <h3>
                {checkoutStep === 'cart' && '🛒 Shopping Cart'}
                {checkoutStep === 'details' && '📋 Customer Details'}
                {checkoutStep === 'payment' && '💳 Payment Method'}
              </h3>
              <button className="icon-btn" onClick={() => {
                setShowCartModal(false)
                setCheckoutStep('cart')
                setPaymentMethod('')
                setDeliveryMethod('')
              }}>✕</button>
            </div>

            <div style={{ padding: '1.5rem' }}>
              {/* Cart Step */}
              {checkoutStep === 'cart' && (
                <>
                  {cart.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                      <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🛒</div>
                      <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-strong)' }}>Your cart is empty</h3>
                      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Add some products to get started!</p>
                      <button className="btn btn-secondary" onClick={() => setShowCartModal(false)}>
                        Continue Shopping
                      </button>
                    </div>
                  ) : (
                    <>
                      {/* Cart Items */}
                      <div style={{ marginBottom: '1.5rem' }}>
                        {cart.map(item => (
                          <div key={item.id} style={{ display: 'flex', gap: '1rem', padding: '1rem', background: 'var(--surface)', borderRadius: '0.5rem', marginBottom: '0.75rem', border: '1px solid var(--border)' }}>
                            <img src={item.image} alt={item.name} style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '0.5rem' }} />
                            <div style={{ flex: 1 }}>
                              <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-strong)', fontSize: '0.95rem' }}>{item.name}</h4>
                              <p style={{ margin: '0 0 0.5rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{item.category}</p>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <button 
                                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                  style={{ 
                                    width: '28px', 
                                    height: '28px', 
                                    borderRadius: '0.375rem', 
                                    border: '1px solid var(--border)', 
                                    background: 'var(--bg)', 
                                    color: 'var(--text-strong)', 
                                    cursor: 'pointer',
                                    fontWeight: '600'
                                  }}
                                >
                                  −
                                </button>
                                <span style={{ minWidth: '30px', textAlign: 'center', fontWeight: '600', color: 'var(--text-strong)' }}>{item.quantity}</span>
                                <button 
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                  style={{ 
                                    width: '28px', 
                                    height: '28px', 
                                    borderRadius: '0.375rem', 
                                    border: '1px solid var(--border)', 
                                    background: 'var(--bg)', 
                                    color: 'var(--text-strong)', 
                                    cursor: 'pointer',
                                    fontWeight: '600'
                                  }}
                                >
                                  +
                                </button>
                                <button 
                                  onClick={() => removeFromCart(item.id)}
                                  style={{ 
                                    marginLeft: 'auto',
                                    padding: '0.375rem 0.75rem', 
                                    borderRadius: '0.375rem', 
                                    border: 'none', 
                                    background: '#ef4444', 
                                    color: 'white', 
                                    cursor: 'pointer',
                                    fontSize: '0.85rem',
                                    fontWeight: '600'
                                  }}
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <p style={{ margin: 0, fontWeight: '700', fontSize: '1.1rem', color: 'var(--text-strong)' }}>R{(item.price * item.quantity).toFixed(2)}</p>
                              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>R{item.price.toFixed(2)} each</p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Cart Summary */}
                      <div style={{ borderTop: '2px solid var(--border)', paddingTop: '1rem', marginBottom: '1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Subtotal ({cartItemCount} items):</span>
                          <span style={{ fontWeight: '600', color: 'var(--text-strong)' }}>R{cartTotal.toFixed(2)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Delivery:</span>
                          <span style={{ fontWeight: '600', color: 'var(--text-strong)' }}>R0.00</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                          <span style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--text-strong)' }}>Total:</span>
                          <span style={{ fontSize: '1.25rem', fontWeight: '700', color: '#10b981' }}>R{cartTotal.toFixed(2)}</span>
                        </div>
                      </div>

                      <button className="btn btn-primary" style={{ width: '100%', padding: '1rem', fontSize: '1rem' }} onClick={handleCheckout}>
                        Proceed to Checkout
                      </button>
                    </>
                  )}
                </>
              )}

              {/* Customer Details Step */}
              {checkoutStep === 'details' && (
                <>
                  {/* Saved Details Button */}
                  {savedCustomerDetails && (
                    <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <p style={{ margin: 0, color: '#0369a1', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span>💾</span> Saved Details Available
                        </p>
                        <button
                          onClick={() => {
                            setCustomerDetails(savedCustomerDetails)
                            showAlert('Details Loaded', 'Your saved information has been loaded.', 'success')
                          }}
                          style={{
                            padding: '0.5rem 1rem',
                            background: '#0284c7',
                            color: 'white',
                            border: 'none',
                            borderRadius: '0.375rem',
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            fontWeight: '600'
                          }}
                        >
                          Use Saved Details
                        </button>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.85rem', color: '#0369a1' }}>
                        {savedCustomerDetails.name} • {savedCustomerDetails.email}
                      </p>
                    </div>
                  )}
                  
                  {/* Delivery Method Selection */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <p style={{ marginBottom: '1rem', color: 'var(--text-strong)', fontWeight: '600' }}>How would you like to receive your order?</p>
                    
                    {/* Delivery Option */}
                    <div 
                      onClick={() => setDeliveryMethod('delivery')}
                      style={{ 
                        padding: '1rem', 
                        background: deliveryMethod === 'delivery' ? '#dbeafe' : 'var(--surface)', 
                        border: deliveryMethod === 'delivery' ? '2px solid #3b82f6' : '1px solid var(--border)', 
                        borderRadius: '0.5rem', 
                        marginBottom: '0.75rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontSize: '2rem' }}>🚚</div>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-strong)' }}>Delivery</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Get your order delivered to your address</p>
                      </div>
                      {deliveryMethod === 'delivery' && <span style={{ color: '#3b82f6', fontSize: '1.5rem' }}>✓</span>}
                    </div>

                    {/* Collection Option */}
                    <div 
                      onClick={() => setDeliveryMethod('collection')}
                      style={{ 
                        padding: '1rem', 
                        background: deliveryMethod === 'collection' ? '#d1fae5' : 'var(--surface)', 
                        border: deliveryMethod === 'collection' ? '2px solid #10b981' : '1px solid var(--border)', 
                        borderRadius: '0.5rem', 
                        marginBottom: '0.75rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontSize: '2rem' }}>🏪</div>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-strong)' }}>Collection</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Pick up your order in-store</p>
                      </div>
                      {deliveryMethod === 'collection' && <span style={{ color: '#10b981', fontSize: '1.5rem' }}>✓</span>}
                    </div>
                  </div>

                  <div style={{ marginBottom: '1.5rem' }}>
                    <div className="field" style={{ marginBottom: '1rem' }}>
                      <label><strong>Full Name</strong> <span style={{ color: '#ef4444' }}>*</span></label>
                      <input 
                        type="text" 
                        value={customerDetails.name}
                        onChange={(e) => setCustomerDetails({...customerDetails, name: e.target.value})}
                        placeholder="John Doe"
                        required
                        style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                      />
                    </div>
                    <div className="field" style={{ marginBottom: '1rem' }}>
                      <label><strong>Email</strong> <span style={{ color: '#ef4444' }}>*</span></label>
                      <input 
                        type="email" 
                        value={customerDetails.email}
                        onChange={(e) => setCustomerDetails({...customerDetails, email: e.target.value})}
                        placeholder="john@example.com"
                        required
                        style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                      />
                    </div>
                    <div className="field" style={{ marginBottom: '1rem' }}>
                      <label><strong>Phone</strong> <span style={{ color: '#ef4444' }}>*</span></label>
                      <input 
                        type="tel" 
                        value={customerDetails.phone}
                        onChange={(e) => setCustomerDetails({...customerDetails, phone: e.target.value})}
                        placeholder="+27 12 345 6789"
                        required
                        style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)' }}
                      />
                    </div>
                    {deliveryMethod === 'delivery' && (
                      <div className="field" style={{ marginBottom: '1rem' }}>
                        <label><strong>Delivery Address</strong> <span style={{ color: '#ef4444' }}>*</span></label>
                        <textarea 
                          value={customerDetails.address}
                          onChange={(e) => setCustomerDetails({...customerDetails, address: e.target.value})}
                          placeholder="123 Main Street, City, Province, Postal Code"
                          rows="3"
                          required
                          style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-strong)', fontFamily: 'inherit', resize: 'vertical' }}
                        />
                      </div>
                    )}
                    {deliveryMethod === 'collection' && (
                      <div style={{ padding: '1rem', background: '#fef3c7', borderRadius: '0.5rem', border: '1px solid #fbbf24' }}>
                        <p style={{ margin: 0, fontSize: '0.9rem', color: '#92400e' }}>
                          📍 <strong>Collection Address:</strong><br/>
                          {store.name}<br/>
                          Store location details will be provided in order confirmation
                        </p>
                      </div>
                    )}
                    
                    {/* Save Details Checkbox */}
                    {savedCustomerDetails ? (
                      <div style={{ padding: '1rem', background: '#dbeafe', borderRadius: '0.5rem', border: '1px solid #3b82f6', marginTop: '1rem' }}>
                        <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', color: '#1e40af', fontWeight: '600' }}>
                          ✓ Welcome back, {savedCustomerDetails.name}!
                        </p>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: '#1e40af' }}>
                          Using saved details. Want to update? Just edit the fields above.
                        </p>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', padding: '0.75rem', background: 'var(--surface)', borderRadius: '0.5rem' }}>
                        <input 
                          type="checkbox" 
                          id="saveDetails"
                          checked={saveDetailsForFuture}
                          onChange={(e) => setSaveDetailsForFuture(e.target.checked)}
                          style={{ cursor: 'pointer' }}
                        />
                        <label htmlFor="saveDetails" style={{ cursor: 'pointer', fontSize: '0.9rem', color: 'var(--text-strong)' }}>
                          💾 Save my details for future orders
                        </label>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ flex: 1, padding: '0.875rem' }} 
                      onClick={() => setCheckoutStep('cart')}
                    >
                      Back to Cart
                    </button>
                    <button 
                      className="btn btn-primary" 
                      style={{ flex: 1, padding: '0.875rem' }} 
                      onClick={handleCheckout}
                      disabled={!deliveryMethod || !customerDetails.name || !customerDetails.email || !customerDetails.phone || (deliveryMethod === 'delivery' && !customerDetails.address)}
                    >
                      Continue to Payment
                    </button>
                  </div>
                </>
              )}

              {/* Payment Method Step */}
              {checkoutStep === 'payment' && (
                <>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <p style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>Select your preferred payment method:</p>
                    
                    {/* PayPal */}
                    <div 
                      onClick={() => setPaymentMethod('PayPal')}
                      style={{ 
                        padding: '1rem', 
                        background: paymentMethod === 'PayPal' ? '#e0f2fe' : 'var(--surface)', 
                        border: paymentMethod === 'PayPal' ? '2px solid #0891b2' : '1px solid var(--border)', 
                        borderRadius: '0.5rem', 
                        marginBottom: '0.75rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontSize: '2rem' }}>💳</div>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-strong)' }}>PayPal</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Pay securely with your PayPal account</p>
                      </div>
                      {paymentMethod === 'PayPal' && <span style={{ color: '#0891b2', fontSize: '1.5rem' }}>✓</span>}
                    </div>

                    {/* CashSend */}
                    <div 
                      onClick={() => setPaymentMethod('CashSend')}
                      style={{ 
                        padding: '1rem', 
                        background: paymentMethod === 'CashSend' ? '#fef3c7' : 'var(--surface)', 
                        border: paymentMethod === 'CashSend' ? '2px solid #f59e0b' : '1px solid var(--border)', 
                        borderRadius: '0.5rem', 
                        marginBottom: '0.75rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontSize: '2rem' }}>💰</div>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-strong)' }}>CashSend</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Send cash via your mobile banking app</p>
                      </div>
                      {paymentMethod === 'CashSend' && <span style={{ color: '#f59e0b', fontSize: '1.5rem' }}>✓</span>}
                    </div>

                    {/* Cash on Delivery */}
                    <div 
                      onClick={() => setPaymentMethod('Cash on Delivery')}
                      style={{ 
                        padding: '1rem', 
                        background: paymentMethod === 'Cash on Delivery' ? '#d1fae5' : 'var(--surface)', 
                        border: paymentMethod === 'Cash on Delivery' ? '2px solid #10b981' : '1px solid var(--border)', 
                        borderRadius: '0.5rem', 
                        marginBottom: '0.75rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontSize: '2rem' }}>💵</div>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-strong)' }}>Cash on Delivery</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Pay with cash when your order arrives</p>
                      </div>
                      {paymentMethod === 'Cash on Delivery' && <span style={{ color: '#10b981', fontSize: '1.5rem' }}>✓</span>}
                    </div>

                    {/* Credit Card */}
                    <div 
                      onClick={() => setPaymentMethod('Credit Card')}
                      style={{ 
                        padding: '1rem', 
                        background: paymentMethod === 'Credit Card' ? '#e0e7ff' : 'var(--surface)', 
                        border: paymentMethod === 'Credit Card' ? '2px solid #667eea' : '1px solid var(--border)', 
                        borderRadius: '0.5rem', 
                        marginBottom: '0.75rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontSize: '2rem' }}>💳</div>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-strong)' }}>Credit Card</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Visa, Mastercard, American Express</p>
                      </div>
                      {paymentMethod === 'Credit Card' && <span style={{ color: '#667eea', fontSize: '1.5rem' }}>✓</span>}
                    </div>

                    {/* EFT */}
                    <div 
                      onClick={() => setPaymentMethod('EFT')}
                      style={{ 
                        padding: '1rem', 
                        background: paymentMethod === 'EFT' ? '#dbeafe' : 'var(--surface)', 
                        border: paymentMethod === 'EFT' ? '2px solid #3b82f6' : '1px solid var(--border)', 
                        borderRadius: '0.5rem', 
                        marginBottom: '0.75rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontSize: '2rem' }}>🏦</div>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-strong)' }}>EFT (Bank Transfer)</h4>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Direct electronic funds transfer</p>
                      </div>
                      {paymentMethod === 'EFT' && <span style={{ color: '#3b82f6', fontSize: '1.5rem' }}>✓</span>}
                    </div>
                  </div>

                  {/* Order Summary */}
                  <div style={{ padding: '1rem', background: 'var(--surface)', borderRadius: '0.5rem', border: '1px solid var(--border)', marginBottom: '1.5rem' }}>
                    <h4 style={{ margin: '0 0 0.75rem 0', color: 'var(--text-strong)' }}>Order Summary</h4>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Items ({cartItemCount}):</span>
                      <span style={{ fontWeight: '600', color: 'var(--text-strong)' }}>R{cartTotal.toFixed(2)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Delivery:</span>
                      <span style={{ fontWeight: '600', color: 'var(--text-strong)' }}>R0.00</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                      <span style={{ fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-strong)' }}>Total:</span>
                      <span style={{ fontSize: '1.2rem', fontWeight: '700', color: '#10b981' }}>R{cartTotal.toFixed(2)}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ flex: 1, padding: '0.875rem' }} 
                      onClick={() => setCheckoutStep('details')}
                    >
                      Back
                    </button>
                    <button 
                      className="btn btn-primary" 
                      style={{ flex: 1, padding: '0.875rem' }} 
                      onClick={handleCheckout}
                      disabled={!paymentMethod}
                    >
                      Place Order
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Order Tracking Modal */}
      {showTrackOrderModal && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowTrackOrderModal(false)}>
          <div className="modal" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>📦 Track Your Order</h3>
              <button className="icon-btn" onClick={() => {
                setShowTrackOrderModal(false)
                setTrackingOrderId('')
                setTrackedOrder(null)
              }}>✕</button>
            </div>

            <div style={{ padding: '1.5rem' }}>
              {!trackedOrder ? (
                <>
                  <p style={{ marginBottom: '1rem', color: 'var(--text-muted)' }}>Enter your order ID to track your order status</p>
                  
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                    <input 
                      type="text" 
                      value={trackingOrderId}
                      onChange={(e) => setTrackingOrderId(e.target.value)}
                      placeholder="e.g., ORD-1001"
                      onKeyPress={(e) => e.key === 'Enter' && handleTrackOrder()}
                      style={{ 
                        flex: 1,
                        padding: '0.75rem', 
                        borderRadius: '0.5rem', 
                        border: '1px solid var(--border)', 
                        background: 'var(--bg)', 
                        color: 'var(--text-strong)',
                        fontSize: '1rem'
                      }}
                    />
                    <button 
                      className="btn btn-primary" 
                      onClick={handleTrackOrder}
                      style={{ padding: '0.75rem 1.5rem' }}
                    >
                      Track
                    </button>
                  </div>

                  <div style={{ background: 'var(--surface)', borderRadius: '0.5rem', padding: '1rem', border: '1px solid var(--border)' }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      💡 <strong>Tip:</strong> Your order ID was sent to your email after purchase. It starts with "ORD-" followed by numbers.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  {/* Order Found - Display Details */}
                  <div style={{ marginBottom: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', padding: '1rem', background: 'var(--surface)', borderRadius: '0.5rem', border: '1px solid var(--border)' }}>
                      <div>
                        <h4 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-strong)' }}>Order {trackedOrder.id}</h4>
                        <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>Placed on {trackedOrder.date}</p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ margin: '0 0 0.25rem 0', fontSize: '1.25rem', fontWeight: '700', color: '#10b981' }}>R{trackedOrder.total.toFixed(2)}</p>
                        <span style={{ 
                          padding: '0.25rem 0.75rem', 
                          borderRadius: '999px', 
                          fontSize: '0.75rem', 
                          fontWeight: '600',
                          background: trackedOrder.status === 'Paid' ? '#d1fae5' : trackedOrder.status === 'Pending' ? '#fef3c7' : '#e0e7ff',
                          color: trackedOrder.status === 'Paid' ? '#065f46' : trackedOrder.status === 'Pending' ? '#92400e' : '#3730a3'
                        }}>
                          {trackedOrder.status}
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div style={{ marginBottom: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <span style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--text-strong)' }}>Order Progress</span>
                        <span style={{ fontSize: '0.9rem', fontWeight: '600', color: '#10b981' }}>{trackedOrder.progress}%</span>
                      </div>
                      <div style={{ width: '100%', height: '8px', background: '#e5e7eb', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ 
                          width: `${trackedOrder.progress}%`, 
                          height: '100%', 
                          background: 'linear-gradient(90deg, #10b981, #059669)',
                          transition: 'width 0.3s ease',
                          borderRadius: '999px'
                        }} />
                      </div>
                    </div>

                    {/* Order Details Grid */}
                    <div style={{ display: 'grid', gap: '0.75rem', marginBottom: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', background: 'var(--surface)', borderRadius: '0.5rem' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Customer:</span>
                        <span style={{ color: 'var(--text-strong)', fontWeight: '600', fontSize: '0.9rem' }}>{trackedOrder.customer}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', background: 'var(--surface)', borderRadius: '0.5rem' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Delivery Method:</span>
                        <span style={{ color: 'var(--text-strong)', fontWeight: '600', fontSize: '0.9rem' }}>{trackedOrder.deliveryMethod}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', background: 'var(--surface)', borderRadius: '0.5rem' }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Status:</span>
                        <span style={{ color: 'var(--text-strong)', fontWeight: '600', fontSize: '0.9rem' }}>{trackedOrder.collectionStatus}</span>
                      </div>
                      {trackedOrder.paymentMethod && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', background: 'var(--surface)', borderRadius: '0.5rem' }}>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Payment Method:</span>
                          <span style={{ color: 'var(--text-strong)', fontWeight: '600', fontSize: '0.9rem' }}>{trackedOrder.paymentMethod}</span>
                        </div>
                      )}
                    </div>

                    {/* Order Items */}
                    {trackedOrder.items && trackedOrder.items.length > 0 && (
                      <div>
                        <h4 style={{ margin: '0 0 0.75rem 0', color: 'var(--text-strong)' }}>Order Items</h4>
                        <div style={{ border: '1px solid var(--border)', borderRadius: '0.5rem', overflow: 'hidden' }}>
                          {trackedOrder.items.map((item, index) => (
                            <div key={index} style={{ 
                              display: 'flex', 
                              justifyContent: 'space-between', 
                              padding: '0.75rem 1rem', 
                              background: 'var(--surface)',
                              borderBottom: index < trackedOrder.items.length - 1 ? '1px solid var(--border)' : 'none'
                            }}>
                              <div>
                                <p style={{ margin: '0 0 0.25rem 0', fontWeight: '600', color: 'var(--text-strong)', fontSize: '0.9rem' }}>{item.name}</p>
                                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Quantity: {item.quantity}</p>
                              </div>
                              <p style={{ margin: 0, fontWeight: '700', color: 'var(--text-strong)' }}>R{(item.price * item.quantity).toFixed(2)}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ flex: 1, padding: '0.875rem' }} 
                      onClick={() => {
                        setTrackedOrder(null)
                        setTrackingOrderId('')
                      }}
                    >
                      Track Another Order
                    </button>
                    <button 
                      className="btn btn-primary" 
                      style={{ flex: 1, padding: '0.875rem' }} 
                      onClick={() => {
                        setShowTrackOrderModal(false)
                        setTrackingOrderId('')
                        setTrackedOrder(null)
                      }}
                    >
                      Close
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Info Modal for Quick Links */}
      {showInfoModal && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setShowInfoModal(false)}>
          <div className="modal" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>{infoModalContent.title}</h3>
              <button className="icon-btn" onClick={() => setShowInfoModal(false)}>✕</button>
            </div>

            <div style={{ padding: '1.5rem' }}>
              <p style={{ 
                color: 'var(--text)', 
                lineHeight: '1.8', 
                fontSize: '1rem',
                whiteSpace: 'pre-line',
                margin: '0 0 1.5rem 0'
              }}>
                {infoModalContent.content}
              </p>

              <button 
                className="btn btn-primary" 
                style={{ width: '100%', padding: '0.875rem' }} 
                onClick={() => setShowInfoModal(false)}
              >
                Got it!
              </button>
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

      {/* Toast Notification */}
      {toast.show && (
        <div style={{
          position: 'fixed',
          top: '2rem',
          right: '2rem',
          zIndex: 9999,
          background: toast.type === 'success' ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #ef4444, #dc2626)',
          color: 'white',
          padding: '1rem 1.5rem',
          borderRadius: '0.75rem',
          boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          fontSize: '0.95rem',
          fontWeight: '500',
          animation: 'slideInRight 0.3s ease-out',
          maxWidth: '20rem'
        }}>
          <span style={{ fontSize: '1.25rem' }}>
            {toast.type === 'success' ? '✓' : '✗'}
          </span>
          {toast.message}
        </div>
      )}
    </div>
  )
}

