'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { ShoppingBag, Lock, Eye, EyeOff, Loader2, CheckCircle, XCircle } from 'lucide-react'

function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const token = searchParams.get('token')

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState<'form' | 'success' | 'error'>('form')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!token) {
      setStatus('error')
      setError('Invalid or missing reset token. Please request a new password reset.')
    }
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const res = await fetch('http://localhost:5000/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password, confirmPassword })
      })

      const data = await res.json()

      if (res.ok) {
        setStatus('success')
        // Redirect to login after 3 seconds
        setTimeout(() => {
          router.push('/login')
        }, 3000)
      } else {
        setError(data.error || 'Failed to reset password')
      }
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const passwordStrength = () => {
    if (!password) return null
    if (password.length < 8) return { level: 'weak', text: 'Too short' }
    if (password.length < 12) return { level: 'medium', text: 'Medium' }
    if (/[A-Z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password)) {
      return { level: 'strong', text: 'Strong' }
    }
    return { level: 'medium', text: 'Medium' }
  }

  const strength = passwordStrength()

  return (
    <div className="auth-page">
      <div className="auth-bg-shapes">
        <div className="auth-blob auth-blob-1"></div>
        <div className="auth-blob auth-blob-2"></div>
      </div>

      <div className="auth-container">
        <div className="auth-card">
          {/* Logo */}
          <Link href="/" className="auth-brand">
            <div className="brand-icon-wrap">
              <ShoppingBag size={28} />
            </div>
            <span className="brand-name">Easy Shopping</span>
          </Link>

          {status === 'form' && (
            <>
              <h1 className="auth-title">Reset Password</h1>
              <p className="auth-subtitle">
                Enter your new password below.
              </p>

              <form onSubmit={handleSubmit} className="auth-form">
                {error && (
                  <div className="auth-error">
                    <span>⚠️ {error}</span>
                  </div>
                )}

                <div className="form-group">
                  <label htmlFor="password">New Password</label>
                  <div className="input-with-icon">
                    <Lock size={18} className="input-icon" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter new password"
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {strength && (
                    <div className={`password-strength strength-${strength.level}`}>
                      <div className="strength-bar"></div>
                      <span>{strength.text}</span>
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm Password</label>
                  <div className="input-with-icon">
                    <Lock size={18} className="input-icon" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id="confirmPassword"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <span className="field-error">Passwords do not match</span>
                  )}
                </div>

                <button 
                  type="submit" 
                  className="btn btn-primary btn-full btn-lg"
                  disabled={isLoading || !password || password !== confirmPassword}
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={18} className="spin" />
                      Resetting...
                    </>
                  ) : (
                    'Reset Password'
                  )}
                </button>
              </form>
            </>
          )}

          {status === 'success' && (
            <div className="auth-success">
              <div className="success-icon">
                <CheckCircle size={64} />
              </div>
              <h2>Password Reset!</h2>
              <p>Your password has been successfully reset.</p>
              <p className="small-muted">Redirecting to login...</p>
              <Link href="/login" className="btn btn-primary btn-full">
                Go to Login
              </Link>
            </div>
          )}

          {status === 'error' && !token && (
            <div className="auth-error-state">
              <div className="error-icon">
                <XCircle size={64} />
              </div>
              <h2>Invalid Link</h2>
              <p>{error}</p>
              <Link href="/forgot-password" className="btn btn-primary btn-full">
                Request New Reset Link
              </Link>
            </div>
          )}

          <Link href="/login" className="auth-link">
            Remember your password? <span>Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="auth-page">
        <div className="auth-container">
          <div className="auth-card">
            <Loader2 size={32} className="spin" />
            <p>Loading...</p>
          </div>
        </div>
      </div>
    }>
      <ResetPasswordForm />
    </Suspense>
  )
}
