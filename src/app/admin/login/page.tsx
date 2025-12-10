'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Mail, Lock, Eye, EyeOff, Shield } from 'lucide-react'

export default function AdminLoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    
    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (response.ok) {
        // Store the token
        localStorage.setItem('token', data.token)
        localStorage.setItem('user', JSON.stringify(data.user))
        // Also set a cookie so server-side pages can access the token
        try {
          document.cookie = `token=${data.token}; Path=/; max-age=3600`;
        } catch (e) {
          // ignore if cookies aren't available
        }
        
        // Check if user is admin
        if (data.user.role === 'admin' || data.user.role === 'ADMIN' || data.user.role === 'SUPER_ADMIN') {
          window.location.href = '/admin/dashboard'
        } else {
          setError('Access denied. Admin privileges required.')
        }
      } else {
        setError(data.error || 'Login failed')
      }
    } catch (error) {
      console.error('Login failed:', error)
      setError('Network error. Please check if the server is running.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="admin-login-page">
      <div className="admin-login-center">
        <div className="text-left mb-8">
          <Link href="/" className="link-back"> <ArrowLeft /> Back to home</Link>
        </div>

  <div className="admin-avatar"><Shield className="icon-white" /></div>

        <div className="admin-head-title">
          <h2>Admin Portal</h2>
          <p className="small-muted">Sign in to access the admin dashboard</p>
        </div>

        <div className="admin-panel">
          <form onSubmit={handleSubmit}>
            {error && <div className="alert alert-error">{error}</div>}

            <div>
              <label htmlFor="email">Admin Email</label>
              <div className="field input-with-icon">
                <Mail />
                <input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(e)=>setEmail(e.target.value)} className="input" placeholder="Enter admin email" />
              </div>
            </div>

            <div>
              <label htmlFor="password">Password</label>
              <div className="field input-with-icon">
                <Lock />
                <input id="password" name="password" type={showPassword? 'text':'password'} autoComplete="current-password" required value={password} onChange={(e)=>setPassword(e.target.value)} className="input input-with-right" placeholder="Enter password" />
                <button type="button" className="icon-right" onClick={()=>setShowPassword(!showPassword)}>{showPassword? <EyeOff /> : <Eye />}</button>
              </div>
            </div>

            <div className="field">
              <button type="submit" disabled={isLoading} className="btn btn-primary btn-full">
                <Shield style={{marginRight:8}} /> {isLoading ? 'Signing in...' : 'Access Admin Portal'}
              </button>
            </div>

            <div className="text-center">
              <span className="small-muted">Not an admin? <Link href="/login" className="link-back">User login here</Link></span>
            </div>
          </form>

          <div className="admin-demo">
            <div className="demo-title">Demo Admin Credentials:</div>
            <div className="mono">admin@easyshopping.com</div>
            <div className="mono">admin123</div>
            <p className="small-muted demo-note">⚠️ Admin accounts can access from any location (including restricted regions)</p>
          </div>
        </div>
      </div>
    </div>
  )
}