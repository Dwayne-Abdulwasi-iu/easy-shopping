'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { useToast } from '@/contexts/ToastContext'
import { useCart } from '@/contexts/CartContext'

export default function LoginPage() {
  const toast = useToast()
  const { syncCartOnLogin } = useCart()
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()
      if (response.ok) {
        localStorage.setItem('token', data.token)
        localStorage.setItem('user', JSON.stringify(data.user))
        try { document.cookie = `token=${data.token}; Path=/; max-age=3600`; } catch(e){}
        
        // Sync cart from localStorage to API
        await syncCartOnLogin()
        
        // Redirect based on user role
        if (data.user.role === 'admin') {
          window.location.href = '/admin/dashboard'
        } else {
          window.location.href = '/'
        }
      } else {
        toast.error(data.error || 'Login failed')
      }
    } catch (error) {
      console.error('Login failed:', error)
      toast.error('Network error. Is the backend running?')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="container auth-page">
      <div className="form-card auth-center">
        <Link href="/" className="link-back">
          <ArrowLeft /> <span>Back to home</span>
        </Link>

        <div>
          <div className="text-center form-header">
            <div className="form-title">Sign in to your account</div>
            <div className="small-muted">Access your Easy Shopping account</div>
          </div>

          <form onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email">Email address</label>
              <div className="field input-with-icon">
                <Mail />
                <input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(e)=>setEmail(e.target.value)} className="input" placeholder="Enter your email" />
              </div>
            </div>

            <div>
              <label htmlFor="password">Password</label>
              <div className="field input-with-icon">
                <Lock />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input input-with-right"
                  placeholder="Enter your password"
                />
                <button type="button" className="icon-right" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </div>

            <div className="field row-between">
              <label className="checkbox-label"><input id="remember-me" name="remember-me" type="checkbox" /> Remember me</label>
              <div><Link href="/forgot-password" className="small-muted">Forgot your password?</Link></div>
            </div>

            <div className="field">
              <button type="submit" disabled={isLoading} className="btn btn-primary btn-full">{isLoading ? 'Signing in...' : 'Sign in'}</button>
            </div>

            <div className="text-center">
              <span className="small-muted">
                Don't have an account?{' '}
                <Link href="/register" className="link-back">
                  Sign up here
                </Link>
              </span>
            </div>
          </form>
          <div className="demo-box">
            <div className="demo-title">Demo Credentials</div>
            <div>Admin: <span className="mono">admin@easyshopping.com</span> / <span className="mono">admin123</span></div>
            <div>User: <span className="mono">user@example.com</span> / <span className="mono">user123</span></div>
          </div>
        </div>
      </div>
    </div>
  )
}
