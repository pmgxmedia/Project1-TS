import { useEffect, useState } from 'react'
import './LoadingScreen.css'

export default function LoadingScreen({ message = 'Loading...' }) {
  const [dots, setDots] = useState('')

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.')
    }, 400)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="loading-screen">
      <div className="loading-content">
        {/* Animated Logo */}
        <div className="loading-logo">
          <div className="logo-circle">
            <div className="logo-inner">
              <svg viewBox="0 0 100 100" className="logo-svg">
                <circle cx="50" cy="50" r="45" className="circle-bg" />
                <circle cx="50" cy="50" r="45" className="circle-progress" />
              </svg>
              <div className="logo-text">TS</div>
            </div>
          </div>
          
          {/* Orbiting particles */}
          <div className="particle particle-1"></div>
          <div className="particle particle-2"></div>
          <div className="particle particle-3"></div>
        </div>

        {/* Brand Name with shimmer effect */}
        <h1 className="loading-brand">
          <span className="brand-text">Trade</span>
          <span className="brand-text brand-accent">Stack</span>
        </h1>

        {/* Loading message */}
        <p className="loading-message">
          {message}
          <span className="loading-dots">{dots}</span>
        </p>

        {/* Progress bar */}
        <div className="loading-bar">
          <div className="loading-bar-fill"></div>
        </div>
      </div>
    </div>
  )
}
