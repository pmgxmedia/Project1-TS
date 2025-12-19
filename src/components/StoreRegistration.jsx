import { useEffect, useMemo, useRef, useState } from 'react'
import './StoreRegistration.css'

function fileToPreview(file) {
  if (!file) return ''
  try {
    return URL.createObjectURL(file)
  } catch {
    return ''
  }
}

function slugify(value) {
  return (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 48)
}

export default function StoreRegistration({ onCancel, onSubmit, onSuccess, checkPublicIdAvailability, checkEmailAvailability }) {
  const [form, setForm] = useState({
    // Store info
    storeName: '',
    publicId: '',
    logo: null,
    businessType: '',
    description: '',
    contactEmail: '',
    contactPhone: '',
    website: '',
    address1: '',
    address2: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
    // Owner info
    ownerFirstName: '',
    ownerLastName: '',
    ownerEmail: '',
    ownerPhone: '',
    ownerTitle: '',
    avatar: null,
    // Security
    password: '',
    confirmPassword: '',
  })

  const [logoPreview, setLogoPreview] = useState('')
  const [avatarPreview, setAvatarPreview] = useState('')

  useEffect(() => {
    setLogoPreview(prev => { if (prev) URL.revokeObjectURL(prev); return fileToPreview(form.logo) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.logo])
  useEffect(() => {
    setAvatarPreview(prev => { if (prev) URL.revokeObjectURL(prev); return fileToPreview(form.avatar) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.avatar])
  useEffect(() => () => {
    if (logoPreview) URL.revokeObjectURL(logoPreview)
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
  }, [logoPreview, avatarPreview])

  const required = useMemo(() => ({
    storeName: 'Store name is required',
    publicId: 'Public ID is required',
    businessType: 'Select a business type',
    contactEmail: 'Contact email is required',
    ownerFirstName: 'Owner first name is required',
    ownerLastName: 'Owner last name is required',
    ownerEmail: 'Owner email is required',
    password: 'Password is required',
    confirmPassword: 'Confirm your password',
  }), [])

  const [errors, setErrors] = useState({})

  // Availability checks (mockable via props in future)
  const [publicIdStatus, setPublicIdStatus] = useState({ state: 'idle', message: '' })
  const [emailStatus, setEmailStatus] = useState({ state: 'idle', message: '' })
  const debounceRef = useRef({ id: 0, email: 0 })

  async function defaultCheckPublicIdAvailability(value) {
    const reserved = new Set(['demo', 'test', 'my-store', 'acme', 'tradestack'])
    await new Promise(r => setTimeout(r, 500))
    return !reserved.has(value)
  }

  async function defaultCheckEmailAvailability(value) {
    const taken = new Set(['owner@demo.com', 'taken@demo.com'])
    await new Promise(r => setTimeout(r, 500))
    return !taken.has(value.toLowerCase())
  }

  function handleChange(e) {
    const { name, value, files, type } = e.target
    if (type === 'file') {
      setForm(f => ({ ...f, [name]: files && files[0] ? files[0] : null }))
    } else if (name === 'publicId') {
      setForm(f => ({ ...f, publicId: slugify(value) }))
    } else {
      setForm(f => ({ ...f, [name]: value }))
    }
  }

  function validate(baseOnly = false) {
    const next = {}
    for (const key of Object.keys(required)) {
      if (!String(form[key] || '').trim()) next[key] = required[key]
    }
    if (form.contactEmail && !/.+@.+\..+/.test(form.contactEmail)) next.contactEmail = 'Enter a valid email'
    if (form.ownerEmail && !/.+@.+\..+/.test(form.ownerEmail)) next.ownerEmail = 'Enter a valid email'
    if (form.publicId && !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(form.publicId)) next.publicId = 'Use lowercase letters, numbers, hyphens'
    if (form.password && form.password.length < 8) next.password = 'Use at least 8 characters'
    if (form.confirmPassword && form.password !== form.confirmPassword) next.confirmPassword = 'Passwords do not match'

    // When running full validation, also consider async statuses if present
    if (!baseOnly) {
      if (publicIdStatus.state === 'taken') next.publicId = 'This public ID is already taken'
      if (emailStatus.state === 'taken') next.ownerEmail = 'This email is already in use'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  // Debounced availability checks for publicId and ownerEmail
  useEffect(() => {
    if (!form.publicId) { setPublicIdStatus({ state: 'idle', message: '' }); return }
    if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(form.publicId)) { setPublicIdStatus({ state: 'idle', message: '' }); return }
    setPublicIdStatus({ state: 'checking', message: 'Checking…' })
    const h = setTimeout(async () => {
      try {
        const available = await defaultCheckPublicIdAvailability(form.publicId)
        setPublicIdStatus(available ? { state: 'available', message: 'Available' } : { state: 'taken', message: 'Already taken' })
      } catch (err) {
        setPublicIdStatus({ state: 'error', message: 'Could not verify' })
      }
    }, 400)
    return () => clearTimeout(h)
  }, [form.publicId])

  useEffect(() => {
    if (!form.ownerEmail) { setEmailStatus({ state: 'idle', message: '' }); return }
    if (!/.+@.+\..+/.test(form.ownerEmail)) { setEmailStatus({ state: 'idle', message: '' }); return }
    setEmailStatus({ state: 'checking', message: 'Checking…' })
    const h = setTimeout(async () => {
      try {
        const available = await defaultCheckEmailAvailability(form.ownerEmail)
        setEmailStatus(available ? { state: 'available', message: 'Available' } : { state: 'taken', message: 'Already in use' })
      } catch (err) {
        setEmailStatus({ state: 'error', message: 'Could not verify' })
      }
    }, 400)
    return () => clearTimeout(h)
  }, [form.ownerEmail])

  async function handleSubmit(e) {
    e.preventDefault()
    // Validate base fields first
    if (!validate(true)) return

    // Ensure availability checks completed; run immediate checks if needed
    try {
      if (form.publicId && publicIdStatus.state !== 'available') {
        setPublicIdStatus({ state: 'checking', message: 'Checking…' })
        const available = await defaultCheckPublicIdAvailability(form.publicId)
        setPublicIdStatus(available ? { state: 'available', message: 'Available' } : { state: 'taken', message: 'Already taken' })
      }
      if (form.ownerEmail && emailStatus.state !== 'available') {
        setEmailStatus({ state: 'checking', message: 'Checking…' })
        const available = await defaultCheckEmailAvailability(form.ownerEmail)
        setEmailStatus(available ? { state: 'available', message: 'Available' } : { state: 'taken', message: 'Already in use' })
      }
    } catch {
      // ignore errors, validation below will catch
    }

    if (!validate()) return
    const optionalUrls = ['website']
    const payload = {
      ...form,
      // Replace Files by placeholder metadata; real API would use multipart/form-data
      logo: form.logo ? { name: form.logo.name, size: form.logo.size, type: form.logo.type } : null,
      avatar: form.avatar ? { name: form.avatar.name, size: form.avatar.size, type: form.avatar.type } : null,
    }
    // Remove empty optional URL fields from payload
    for (const k of optionalUrls) {
      if (!payload[k] || String(payload[k]).trim() === '') delete payload[k]
    }
    
    console.log('Store registration payload', payload)
    
    // Navigate to management interface on success
    if (onSuccess) {
      onSuccess({
        name: form.storeName,
        publicId: form.publicId,
        ownerFirstName: form.ownerFirstName,
        ownerLastName: form.ownerLastName,
        email: form.ownerEmail,
        ownerEmail: form.ownerEmail,
        password: form.password,
        logo: logoPreview || null,
        description: form.description || ''
      })
    } else if (onSubmit) {
      onSubmit(payload)
    }
  }

  return (
    <div className="store-registration-container">
      <div className="form-card" role="region" aria-labelledby="regTitle">
        <div className="form-card-header">
          <div className="titles">
            <h2 id="regTitle">Create your store</h2>
            <p className="subtitle">Provide store details and owner information to get your unique storefront ID.</p>
          </div>
          {onCancel && (
            <button type="button" className="btn btn-ghost" onClick={onCancel} aria-label="Cancel and go back">Cancel</button>
          )}
        </div>

        <form className="form" onSubmit={handleSubmit} autoComplete="on">
          <fieldset className="section">
            <legend>Store Information</legend>

            <div className="grid">
              <div className="field">
                <label htmlFor="storeName">Store name <span className="req" aria-hidden>*</span></label>
                <input id="storeName" name="storeName" value={form.storeName} onChange={handleChange} placeholder="e.g., Acme Market" required aria-invalid={!!errors.storeName} />
                {errors.storeName && <p className="error" role="alert">{errors.storeName}</p>}
              </div>

              <div className="field">
                <label htmlFor="publicId">Preferred public ID <span className="req" aria-hidden>*</span></label>
                <div className="affix">
                  <span className="prefix">tradestack.app/</span>
                  <input id="publicId" name="publicId" value={form.publicId} onChange={handleChange} placeholder="your-store" required aria-invalid={!!errors.publicId} />
                </div>
                <div className="inline-status">
                  <p className="hint">Lowercase, numbers and hyphens only.</p>
                  {publicIdStatus.state !== 'idle' && (
                    <span className={`status ${publicIdStatus.state}`} aria-live="polite">{publicIdStatus.message}</span>
                  )}
                </div>
                {errors.publicId && <p className="error" role="alert">{errors.publicId}</p>}
              </div>

              <div className="field">
                <label htmlFor="businessType">Type of business <span className="req" aria-hidden>*</span></label>
                <select id="businessType" name="businessType" value={form.businessType} onChange={handleChange} required aria-invalid={!!errors.businessType}>
                  <option value="" disabled>Select one</option>
                  <option>Retail</option>
                  <option>Services</option>
                  <option>Restaurant & Food</option>
                  <option>Digital Goods</option>
                  <option>Non-profit</option>
                  <option>Other</option>
                </select>
                {errors.businessType && <p className="error" role="alert">{errors.businessType}</p>}
              </div>

              <div className="field span-2">
                <label htmlFor="description">Business description</label>
                <textarea id="description" name="description" rows={4} value={form.description} onChange={handleChange} placeholder="Briefly describe your products or services" />
              </div>

              <div className="field">
                <label htmlFor="contactEmail">Contact email <span className="req" aria-hidden>*</span></label>
                <input id="contactEmail" name="contactEmail" type="email" value={form.contactEmail} onChange={handleChange} placeholder="owner@yourstore.com" required aria-invalid={!!errors.contactEmail} />
                {errors.contactEmail && <p className="error" role="alert">{errors.contactEmail}</p>}
              </div>

              <div className="field">
                <label htmlFor="contactPhone">Contact phone</label>
                <input id="contactPhone" name="contactPhone" type="tel" value={form.contactPhone} onChange={handleChange} placeholder="+1 555 123 4567" />
              </div>

              <div className="field span-2">
                <label>Store logo</label>
                <div className="upload">
                  <input id="logo" name="logo" type="file" accept="image/*" onChange={handleChange} />
                  {logoPreview && <img src={logoPreview} alt="Store logo preview" className="preview logo" />}
                </div>
                <p className="hint">PNG, JPG, or SVG. Max 2MB.</p>
              </div>

              <div className="field span-2">
                <label htmlFor="website">Website</label>
                <input id="website" name="website" type="url" value={form.website} onChange={handleChange} placeholder="https://yourstore.com" />
              </div>

              <div className="field span-2">
                <label htmlFor="address1">Address line 1</label>
                <input id="address1" name="address1" value={form.address1} onChange={handleChange} placeholder="Street address" />
              </div>
              <div className="field span-2">
                <label htmlFor="address2">Address line 2</label>
                <input id="address2" name="address2" value={form.address2} onChange={handleChange} placeholder="Apt, suite, etc. (optional)" />
              </div>
              <div className="field">
                <label htmlFor="city">City</label>
                <input id="city" name="city" value={form.city} onChange={handleChange} />
              </div>
              <div className="field">
                <label htmlFor="state">State/Province</label>
                <input id="state" name="state" value={form.state} onChange={handleChange} />
              </div>
              <div className="field">
                <label htmlFor="postalCode">Postal code</label>
                <input id="postalCode" name="postalCode" value={form.postalCode} onChange={handleChange} />
              </div>
              <div className="field">
                <label htmlFor="country">Country</label>
                <input id="country" name="country" value={form.country} onChange={handleChange} />
              </div>
            </div>
          </fieldset>

          <fieldset className="section">
            <legend>Business Owner Information</legend>
            <div className="grid">
              <div className="field">
                <label htmlFor="ownerFirstName">First name <span className="req" aria-hidden>*</span></label>
                <input id="ownerFirstName" name="ownerFirstName" value={form.ownerFirstName} onChange={handleChange} required aria-invalid={!!errors.ownerFirstName} />
                {errors.ownerFirstName && <p className="error" role="alert">{errors.ownerFirstName}</p>}
              </div>
              <div className="field">
                <label htmlFor="ownerLastName">Last name <span className="req" aria-hidden>*</span></label>
                <input id="ownerLastName" name="ownerLastName" value={form.ownerLastName} onChange={handleChange} required aria-invalid={!!errors.ownerLastName} />
                {errors.ownerLastName && <p className="error" role="alert">{errors.ownerLastName}</p>}
              </div>
              <div className="field">
                <label htmlFor="ownerEmail">Owner email <span className="req" aria-hidden>*</span></label>
                <input id="ownerEmail" name="ownerEmail" type="email" value={form.ownerEmail} onChange={handleChange} required aria-invalid={!!errors.ownerEmail} placeholder="owner@domain.com" />
                <div className="inline-status">
                  {emailStatus.state !== 'idle' && (
                    <span className={`status ${emailStatus.state}`} aria-live="polite">{emailStatus.message}</span>
                  )}
                </div>
                {errors.ownerEmail && <p className="error" role="alert">{errors.ownerEmail}</p>}
              </div>
              <div className="field">
                <label htmlFor="ownerPhone">Owner phone</label>
                <input id="ownerPhone" name="ownerPhone" type="tel" value={form.ownerPhone} onChange={handleChange} placeholder="+1 555 123 4567" />
              </div>

              <div className="field">
                <label htmlFor="ownerTitle">Role/Title</label>
                <input id="ownerTitle" name="ownerTitle" value={form.ownerTitle} onChange={handleChange} placeholder="Founder, Owner, Manager, etc." />
              </div>

              <div className="field span-2">
                <label>Owner avatar</label>
                <div className="upload">
                  <input id="avatar" name="avatar" type="file" accept="image/*" onChange={handleChange} />
                  {avatarPreview && <img src={avatarPreview} alt="Owner avatar preview" className="preview avatar" />}
                </div>
                <p className="hint">Square image recommended. PNG or JPG up to 2MB.</p>
              </div>
            </div>
          </fieldset>

          <fieldset className="section">
            <legend>Security</legend>
            <div className="grid">
              <div className="field">
                <label htmlFor="password">Create password <span className="req" aria-hidden>*</span></label>
                <input id="password" name="password" type="password" value={form.password} onChange={handleChange} placeholder="At least 8 characters" required aria-invalid={!!errors.password} />
                {errors.password && <p className="error" role="alert">{errors.password}</p>}
              </div>
              <div className="field">
                <label htmlFor="confirmPassword">Confirm password <span className="req" aria-hidden>*</span></label>
                <input id="confirmPassword" name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} required aria-invalid={!!errors.confirmPassword} />
                {errors.confirmPassword && <p className="error" role="alert">{errors.confirmPassword}</p>}
              </div>
            </div>
          </fieldset>

          <div className="actions">
            {onCancel && (
              <button type="button" className="btn" onClick={onCancel}>Back</button>
            )}
            <button type="submit" className="btn btn-primary">Submit Registration</button>
          </div>
        </form>
      </div>
    </div>
  )
}
