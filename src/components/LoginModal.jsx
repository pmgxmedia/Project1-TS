import { useEffect, useMemo, useRef, useState } from 'react'
import './LoginModal.css'

export default function LoginModal({ open, onClose, onSubmit, onLoginSuccess }) {
  const dialogRef = useRef(null)
  const [mode, setMode] = useState('email') // 'email' | 'storeId'
  const [form, setForm] = useState({ email: '', storeId: '', password: '' })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      setTimeout(() => {
        const first = dialogRef.current?.querySelector('input')
        first?.focus()
      }, 0)
    } else {
      setForm({ email: '', storeId: '', password: '' })
      setErrors({})
      setSubmitting(false)
    }
  }, [open])

  const validators = useMemo(() => ({
    email: v => /.+@.+\..+/.test(v) || 'Enter a valid email',
    storeId: v => /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(v) || 'Use lowercase letters, numbers, hyphens',
    password: v => (v && v.length >= 8) || 'Use at least 8 characters'
  }), [])

  function validate() {
    const next = {}
    if (mode === 'email') {
      if (!form.email) next.email = 'Email is required'
      else if (validators.email(form.email) !== true) next.email = validators.email(form.email)
    } else {
      if (!form.storeId) next.storeId = 'Store ID is required'
      else if (validators.storeId(form.storeId) !== true) next.storeId = validators.storeId(form.storeId)
    }
    if (!form.password) next.password = 'Password is required'
    else if (validators.password(form.password) !== true) next.password = validators.password(form.password)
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
    try {
      const payload = mode === 'email'
        ? { email: form.email, password: form.password }
        : { publicId: form.storeId, password: form.password }

      if (onSubmit) {
        const result = await onSubmit(payload)
        if (result && onLoginSuccess) {
          onLoginSuccess(result)
        }
      } else {
        // Mock login - pass payload to success handler
        console.log('Login payload', payload)
        if (onLoginSuccess) {
          onLoginSuccess(payload)
        }
      }
      if (onClose) onClose()
    } catch (err) {
      setErrors({ form: 'Login failed. Please check your credentials and try again.' })
    } finally {
      setSubmitting(false)
    }
  }

  function onBackdropClick(e) {
    if (e.target === e.currentTarget && onClose) onClose()
  }

  if (!open) return null

  return (
    <div className="modal-backdrop" onMouseDown={onBackdropClick}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="loginTitle" ref={dialogRef}>
        <div className="modal-header">
          <div className="brand">
            <span className="brand-mark" aria-hidden>◆</span>
            <h3 id="loginTitle">Login to your store</h3>
          </div>
          <button className="icon-btn" aria-label="Close" onClick={onClose}>✕</button>
        </div>

        <div className="mode-toggle" role="tablist" aria-label="Login method">
          <button role="tab" aria-selected={mode==='email'} className={`tab ${mode==='email'?'active':''}`} onClick={() => setMode('email')}>Email</button>
          <button role="tab" aria-selected={mode==='storeId'} className={`tab ${mode==='storeId'?'active':''}`} onClick={() => setMode('storeId')}>Store ID</button>
        </div>

        {errors.form && <div className="form-error" role="alert">{errors.form}</div>}

        <form className="form" onSubmit={handleSubmit}>
          {mode === 'email' ? (
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="owner@domain.com" aria-invalid={!!errors.email} />
              {errors.email && <p className="error" role="alert">{errors.email}</p>}
            </div>
          ) : (
            <div className="field">
              <label htmlFor="storeId">Store public ID</label>
              <div className="affix">
                <span className="prefix">tradestack.app/</span>
                <input id="storeId" name="storeId" value={form.storeId} onChange={handleChange} placeholder="your-store" aria-invalid={!!errors.storeId} />
              </div>
              {errors.storeId && <p className="error" role="alert">{errors.storeId}</p>}
            </div>
          )}

          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="password-wrap">
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={handleChange} placeholder="••••••••" aria-invalid={!!errors.password} />
              <button type="button" className="icon-btn" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            {errors.password && <p className="error" role="alert">{errors.password}</p>}
          </div>

          <div className="actions">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </div>

          <div className="hint-row">
            <a className="muted" href="#forgot">Forgot password?</a>
          </div>
        </form>
      </div>
    </div>
  )
}
