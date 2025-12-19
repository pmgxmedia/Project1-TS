import { useState, useEffect, useMemo } from 'react'
import './DeliveryProviderAuth.css'

export default function DeliveryProviderAuth({ onCancel, onSuccess }) {
  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [form, setForm] = useState({
    // Login fields
    email: '',
    phone: '',
    password: '',
    // Registration fields
    name: '',
    vehicleType: 'motorcycle',
    vehiclePlate: '',
    vehicleModel: '',
    vehicleColor: '',
    confirmPassword: ''
  })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const vehicleTypes = [
    { value: 'foot', label: '🚶 On Foot', icon: '🚶' },
    { value: 'bike', label: '🚲 Bicycle', icon: '🚲' },
    { value: 'motorcycle', label: '🏍️ Motorcycle', icon: '🏍️' },
    { value: 'car', label: '🚗 Car', icon: '🚗' },
    { value: 'van', label: '🚐 Van', icon: '🚐' },
    { value: 'truck', label: '🚚 Truck', icon: '🚚' }
  ]

  useEffect(() => {
    // Reset errors when switching modes
    setErrors({})
  }, [mode])

  const validators = useMemo(() => ({
    email: v => /.+@.+\..+/.test(v) || 'Enter a valid email',
    phone: v => /^[0-9+\-\s()]{10,}$/.test(v) || 'Enter a valid phone number',
    password: v => (v && v.length >= 8) || 'Use at least 8 characters',
    name: v => (v && v.length >= 3) || 'Name must be at least 3 characters',
    vehiclePlate: v => !v || v.length >= 3 || 'Enter a valid plate number'
  }), [])

  function validate() {
    const next = {}
    
    if (mode === 'login') {
      // Login validation
      if (!form.email && !form.phone) {
        next.email = 'Email or phone is required'
        next.phone = 'Email or phone is required'
      } else {
        if (form.email && validators.email(form.email) !== true) {
          next.email = validators.email(form.email)
        }
        if (form.phone && validators.phone(form.phone) !== true) {
          next.phone = validators.phone(form.phone)
        }
      }
      if (!form.password) {
        next.password = 'Password is required'
      } else if (validators.password(form.password) !== true) {
        next.password = validators.password(form.password)
      }
    } else {
      // Registration validation
      if (!form.name) next.name = 'Name is required'
      else if (validators.name(form.name) !== true) next.name = validators.name(form.name)
      
      if (!form.email) next.email = 'Email is required'
      else if (validators.email(form.email) !== true) next.email = validators.email(form.email)
      
      if (!form.phone) next.phone = 'Phone is required'
      else if (validators.phone(form.phone) !== true) next.phone = validators.phone(form.phone)
      
      if (!form.password) next.password = 'Password is required'
      else if (validators.password(form.password) !== true) next.password = validators.password(form.password)
      
      if (!form.confirmPassword) next.confirmPassword = 'Confirm your password'
      else if (form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match'
      
      if (!form.vehicleType) next.vehicleType = 'Select a vehicle type'
      
      if (form.vehiclePlate && validators.vehiclePlate(form.vehiclePlate) !== true) {
        next.vehiclePlate = validators.vehiclePlate(form.vehiclePlate)
      }
    }
    
    setErrors(next)
    return Object.keys(next).length === 0
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!validate()) return
    
    setSubmitting(true)
    const API_BASE = import.meta.env.VITE_API_BASE || `${window.location.origin.replace(/\/$/, '')}/api`;
    
    try {
      if (mode === 'login') {
        console.log('Delivery provider login:', { 
          email: form.email,
          password: '***' 
        })
        
        const res = await fetch(`${API_BASE}/service-delivery/providers/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: form.email,
            password: form.password
          })
        })
        
        const data = await res.json()
        
        if (!res.ok) {
          throw new Error(data.error || 'Login failed')
        }
        
        if (onSuccess) {
          onSuccess({ type: 'login', data: data.provider })
        }
      } else {
        console.log('Delivery provider registration:', {
          ...form,
          password: '***',
          confirmPassword: '***'
        })
        
        const res = await fetch(`${API_BASE}/service-delivery/providers/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: form.name,
            email: form.email,
            phone: form.phone,
            password: form.password,
            vehicle_type: form.vehicleType,
            service_area: []
          })
        })
        
        const data = await res.json()
        
        if (!res.ok) {
          throw new Error(data.error || 'Registration failed')
        }
        
        if (onSuccess) {
          onSuccess({ 
            type: 'register', 
            data: data.provider,
            message: 'Registration successful! Your account is pending admin approval. You will be notified once approved.'
          })
        }
      }
    } catch (err) {
      console.error('Auth error:', err)
      setErrors({ form: err.message || 'Operation failed. Please try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="delivery-provider-auth">
      <div className="auth-header">
        <div className="icon-badge">🚚</div>
        <h3>Delivery Service Provider</h3>
        <p className="subtitle">Join our delivery network and start earning</p>
      </div>

      <div className="mode-toggle" role="tablist" aria-label="Authentication method">
        <button 
          role="tab" 
          aria-selected={mode === 'login'} 
          className={`tab ${mode === 'login' ? 'active' : ''}`} 
          onClick={() => setMode('login')}
        >
          Login
        </button>
        <button 
          role="tab" 
          aria-selected={mode === 'register'} 
          className={`tab ${mode === 'register' ? 'active' : ''}`} 
          onClick={() => setMode('register')}
        >
          Register
        </button>
      </div>

      {errors.form && <div className="form-error" role="alert">{errors.form}</div>}

      <form className="form" onSubmit={handleSubmit}>
        {mode === 'login' ? (
          // Login Form
          <>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input 
                id="email" 
                name="email" 
                type="email" 
                value={form.email} 
                onChange={handleChange} 
                placeholder="provider@domain.com" 
                aria-invalid={!!errors.email}
              />
              {errors.email && <p className="error" role="alert">{errors.email}</p>}
            </div>

            <div className="field">
              <label htmlFor="phone">Phone</label>
              <input 
                id="phone" 
                name="phone" 
                type="tel" 
                value={form.phone} 
                onChange={handleChange} 
                placeholder="+27 123 456 789" 
                aria-invalid={!!errors.phone}
              />
              {errors.phone && <p className="error" role="alert">{errors.phone}</p>}
              <p className="hint">Use email or phone to login</p>
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="password-wrap">
                <input 
                  id="password" 
                  name="password" 
                  type={showPassword ? 'text' : 'password'} 
                  value={form.password} 
                  onChange={handleChange} 
                  placeholder="••••••••" 
                  aria-invalid={!!errors.password}
                />
                <button 
                  type="button" 
                  className="icon-btn" 
                  onClick={() => setShowPassword(v => !v)} 
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.password && <p className="error" role="alert">{errors.password}</p>}
            </div>
          </>
        ) : (
          // Registration Form
          <>
            <div className="field">
              <label htmlFor="name">Full Name <span className="req">*</span></label>
              <input 
                id="name" 
                name="name" 
                value={form.name} 
                onChange={handleChange} 
                placeholder="John Doe" 
                required
                aria-invalid={!!errors.name}
              />
              {errors.name && <p className="error" role="alert">{errors.name}</p>}
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="email">Email <span className="req">*</span></label>
                <input 
                  id="email" 
                  name="email" 
                  type="email" 
                  value={form.email} 
                  onChange={handleChange} 
                  placeholder="provider@domain.com" 
                  required
                  aria-invalid={!!errors.email}
                />
                {errors.email && <p className="error" role="alert">{errors.email}</p>}
              </div>

              <div className="field">
                <label htmlFor="phone">Phone <span className="req">*</span></label>
                <input 
                  id="phone" 
                  name="phone" 
                  type="tel" 
                  value={form.phone} 
                  onChange={handleChange} 
                  placeholder="+27 123 456 789" 
                  required
                  aria-invalid={!!errors.phone}
                />
                {errors.phone && <p className="error" role="alert">{errors.phone}</p>}
              </div>
            </div>

            <div className="field">
              <label htmlFor="vehicleType">Vehicle Type <span className="req">*</span></label>
              <select 
                id="vehicleType" 
                name="vehicleType" 
                value={form.vehicleType} 
                onChange={handleChange}
                required
                aria-invalid={!!errors.vehicleType}
              >
                {vehicleTypes.map(type => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
              {errors.vehicleType && <p className="error" role="alert">{errors.vehicleType}</p>}
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="vehiclePlate">Vehicle Plate</label>
                <input 
                  id="vehiclePlate" 
                  name="vehiclePlate" 
                  value={form.vehiclePlate} 
                  onChange={handleChange} 
                  placeholder="ABC 123 GP" 
                  aria-invalid={!!errors.vehiclePlate}
                />
                {errors.vehiclePlate && <p className="error" role="alert">{errors.vehiclePlate}</p>}
              </div>

              <div className="field">
                <label htmlFor="vehicleModel">Vehicle Model</label>
                <input 
                  id="vehicleModel" 
                  name="vehicleModel" 
                  value={form.vehicleModel} 
                  onChange={handleChange} 
                  placeholder="Honda CB500X" 
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="vehicleColor">Vehicle Color</label>
              <input 
                id="vehicleColor" 
                name="vehicleColor" 
                value={form.vehicleColor} 
                onChange={handleChange} 
                placeholder="Red" 
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password <span className="req">*</span></label>
              <div className="password-wrap">
                <input 
                  id="password" 
                  name="password" 
                  type={showPassword ? 'text' : 'password'} 
                  value={form.password} 
                  onChange={handleChange} 
                  placeholder="••••••••" 
                  required
                  aria-invalid={!!errors.password}
                />
                <button 
                  type="button" 
                  className="icon-btn" 
                  onClick={() => setShowPassword(v => !v)} 
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? '🙈' : '👁️'}
                </button>
              </div>
              {errors.password && <p className="error" role="alert">{errors.password}</p>}
            </div>

            <div className="field">
              <label htmlFor="confirmPassword">Confirm Password <span className="req">*</span></label>
              <input 
                id="confirmPassword" 
                name="confirmPassword" 
                type={showPassword ? 'text' : 'password'} 
                value={form.confirmPassword} 
                onChange={handleChange} 
                placeholder="••••••••" 
                required
                aria-invalid={!!errors.confirmPassword}
              />
              {errors.confirmPassword && <p className="error" role="alert">{errors.confirmPassword}</p>}
            </div>
          </>
        )}

        <div className="actions">
          <button type="button" className="btn" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? (mode === 'login' ? 'Signing in…' : 'Registering…') : (mode === 'login' ? 'Sign In' : 'Register')}
          </button>
        </div>

        {mode === 'login' && (
          <div className="hint-row">
            <a className="muted" href="#forgot">Forgot password?</a>
          </div>
        )}
      </form>
    </div>
  )
}
