import { useState } from 'react'
import './GetStarted.css'
import StoreRegistration from './StoreRegistration'
import LoginModal from './LoginModal'
import DeliveryProviderAuth from './DeliveryProviderAuth'

export default function GetStarted({ onCancel, onRegisterSuccess, onLoginSuccess, onDeliveryProviderSuccess, checkPublicIdAvailability, checkEmailAvailability }) {
  const [activeTab, setActiveTab] = useState('register') // 'register' | 'login' | 'delivery'

  const handleDeliveryProviderSuccess = (result) => {
    console.log('Delivery provider auth success:', result)
    if (onDeliveryProviderSuccess) {
      onDeliveryProviderSuccess(result)
    }
  }

  return (
    <div className="get-started-container">
      <div className="get-started-wrapper">
        <div className="get-started-header">
          <h2>Get Started with TradeStack</h2>
          <p className="subtitle">Create a store, login, or join as a delivery provider</p>
        </div>

        <div className="tab-navigation" role="tablist" aria-label="Get Started options">
          <button 
            role="tab" 
            aria-selected={activeTab === 'register'} 
            className={`tab-btn ${activeTab === 'register' ? 'active' : ''}`} 
            onClick={() => setActiveTab('register')}
          >
            <span className="tab-icon">🏪</span>
            Create Store
          </button>
          <button 
            role="tab" 
            aria-selected={activeTab === 'login'} 
            className={`tab-btn ${activeTab === 'login' ? 'active' : ''}`} 
            onClick={() => setActiveTab('login')}
          >
            <span className="tab-icon">🔐</span>
            Login
          </button>
          <button 
            role="tab" 
            aria-selected={activeTab === 'delivery'} 
            className={`tab-btn tab-btn-delivery ${activeTab === 'delivery' ? 'active' : ''}`} 
            onClick={() => setActiveTab('delivery')}
          >
            <span className="tab-icon">🚚</span>
            Delivery Provider
          </button>
        </div>

        <div className="tab-content">
          {activeTab === 'register' ? (
            <StoreRegistration
              onCancel={onCancel}
              onSuccess={onRegisterSuccess}
              checkPublicIdAvailability={checkPublicIdAvailability}
              checkEmailAvailability={checkEmailAvailability}
            />
          ) : activeTab === 'login' ? (
            <div className="login-tab-content">
              <LoginModal
                open={true}
                onClose={onCancel}
                onLoginSuccess={onLoginSuccess}
              />
            </div>
          ) : (
            <DeliveryProviderAuth
              onCancel={onCancel}
              onSuccess={handleDeliveryProviderSuccess}
            />
          )}
        </div>
      </div>
    </div>
  )
}
