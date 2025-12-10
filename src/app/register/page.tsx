'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Mail, Lock, User, Phone, Globe, Eye, EyeOff, Shield, CheckCircle, RefreshCw } from 'lucide-react'

export default function RegisterPage() {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [step, setStep] = useState<'register' | 'verify'>('register')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const [resendTimer, setResendTimer] = useState(0)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    phone: '',
    country: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Timer for resend OTP
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendTimer])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess('')

    // Validate password confirmation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      setIsLoading(false)
      return
    }

    // Validate password strength
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long')
      setIsLoading(false)
      return
    }
    
    try {
      const response = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess('Verification code sent to your email!')
        setStep('verify')
        setResendTimer(60) // 60 seconds before resend
      } else {
        setError(data.error || 'Registration failed')
      }
    } catch (error) {
      console.error('Registration failed:', error)
      setError('Network error. Please check if the server is running.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      value = value.slice(-1)
    }
    
    if (!/^\d*$/.test(value)) return // Only allow digits

    const newOtp = [...otp]
    newOtp[index] = value
    setOtp(newOtp)

    // Auto-focus next input
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus()
    }
  }

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData('text').slice(0, 6)
    if (!/^\d+$/.test(pastedData)) return

    const newOtp = [...otp]
    for (let i = 0; i < pastedData.length && i < 6; i++) {
      newOtp[i] = pastedData[i]
    }
    setOtp(newOtp)
    
    // Focus the next empty input or the last one
    const nextIndex = Math.min(pastedData.length, 5)
    otpRefs.current[nextIndex]?.focus()
  }

  const handleVerifyOtp = async () => {
    const otpCode = otp.join('')
    if (otpCode.length !== 6) {
      setError('Please enter the complete 6-digit code')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('http://localhost:5000/api/auth/verify-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          otp: otpCode
        }),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess('Account verified successfully!')
        // Auto redirect to login after 2 seconds
        setTimeout(() => {
          router.push('/login')
        }, 2000)
      } else {
        setError(data.error || 'Verification failed')
        setOtp(['', '', '', '', '', ''])
      }
    } catch (error) {
      console.error('Verification failed:', error)
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleResendOtp = async () => {
    if (resendTimer > 0) return

    setIsLoading(true)
    setError('')

    try {
      const response = await fetch('http://localhost:5000/api/auth/resend-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: formData.email }),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess('New verification code sent!')
        setResendTimer(60)
        setOtp(['', '', '', '', '', ''])
      } else {
        setError(data.error || 'Failed to resend code')
      }
    } catch (error) {
      console.error('Resend failed:', error)
      setError('Network error. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  // OTP Verification Step
  if (step === 'verify') {
    return (
      <div className="container auth-page">
        <div className="form-card auth-center otp-verify-card">
          <button onClick={() => setStep('register')} className="link-back">
            <ArrowLeft /> <span>Back to registration</span>
          </button>

          <div>
            <div className="text-center form-header">
              <div className="otp-icon-wrapper">
                <Shield size={48} />
              </div>
              <div className="form-title">Verify your email</div>
              <div className="small-muted">We've sent a 6-digit code to</div>
              <div className="otp-email">{formData.email}</div>
            </div>

            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success"><CheckCircle size={16} /> {success}</div>}

            <div className="otp-container">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { otpRefs.current[index] = el }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  onPaste={handleOtpPaste}
                  className="otp-input"
                  autoFocus={index === 0}
                  aria-label={`Digit ${index + 1} of verification code`}
                  placeholder="•"
                />
              ))}
            </div>

            <button
              onClick={handleVerifyOtp}
              disabled={isLoading || otp.join('').length !== 6}
              className="btn btn-primary btn-full otp-verify-btn"
            >
              {isLoading ? 'Verifying...' : 'Verify & Create Account'}
            </button>

            <div className="otp-resend">
              <span className="small-muted">Didn't receive the code? </span>
              {resendTimer > 0 ? (
                <span className="resend-timer">Resend in {resendTimer}s</span>
              ) : (
                <button
                  onClick={handleResendOtp}
                  disabled={isLoading}
                  className="resend-btn"
                >
                  <RefreshCw size={14} /> Resend Code
                </button>
              )}
            </div>

            <div className="otp-note">
              <p className="small-muted">💡 Check your spam folder if you don't see the email.</p>
              <p className="small-muted">The code expires in 10 minutes.</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container auth-page">
      <div className="form-card auth-center">
        <Link href="/" className="link-back">
          <ArrowLeft /> <span>Back to home</span>
        </Link>

        <div>
          <div className="text-center form-header">
            <div className="form-title">Create your account</div>
            <div className="small-muted">Join Easy Shopping today</div>
          </div>

          <form onSubmit={handleSubmit}>
            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            <div className="two-cols">
              <div>
                <label htmlFor="firstName">First Name</label>
                <div className="field input-with-icon">
                  <User />
                  <input id="firstName" name="firstName" type="text" required value={formData.firstName} onChange={handleChange} className="input" placeholder="First name" />
                </div>
              </div>

              <div>
                <label htmlFor="lastName">Last Name</label>
                <div className="field input-with-icon">
                  <User />
                  <input id="lastName" name="lastName" type="text" required value={formData.lastName} onChange={handleChange} className="input" placeholder="Last name" />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="email">Email address</label>
              <div className="field input-with-icon">
                <Mail />
                <input id="email" name="email" type="email" autoComplete="email" required value={formData.email} onChange={handleChange} className="input" placeholder="Enter your email" />
              </div>
            </div>

            <div>
              <label htmlFor="password">Password</label>
              <div className="field input-with-icon">
                <Lock />
                <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={formData.password} onChange={handleChange} className="input input-with-right" placeholder="Create a password (min 6 characters)" />
                <button type="button" className="icon-right" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff /> : <Eye />}</button>
              </div>
            </div>

            <div>
              <label htmlFor="confirmPassword">Confirm Password</label>
              <div className="field input-with-icon">
                <Lock />
                <input id="confirmPassword" name="confirmPassword" type={showConfirmPassword ? 'text' : 'password'} autoComplete="new-password" required value={formData.confirmPassword} onChange={handleChange} className="input input-with-right" placeholder="Confirm your password" />
                <button type="button" className="icon-right" onClick={() => setShowConfirmPassword(!showConfirmPassword)}>{showConfirmPassword ? <EyeOff /> : <Eye />}</button>
              </div>
              {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                <p className="password-mismatch">Passwords do not match</p>
              )}
              {formData.confirmPassword && formData.password === formData.confirmPassword && formData.password.length >= 6 && (
                <p className="password-match"><CheckCircle size={14} /> Passwords match</p>
              )}
            </div>

            <div>
              <label htmlFor="phone">Phone (optional)</label>
              <div className="field input-with-icon">
                <Phone />
                <input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleChange} className="input" placeholder="Your phone number" />
              </div>
            </div>

            <div>
              <label htmlFor="country">Country Code</label>
              <div className="field input-with-icon">
                <Globe />
                <input id="country" name="country" type="text" required value={formData.country} onChange={handleChange} className="input" placeholder="e.g., US, GB, CA" maxLength={2} />
              </div>
              <p className="small-muted">⚠️ Note: Service is not available in African countries</p>
            </div>

            <div className="field">
              <button type="submit" disabled={isLoading} className="btn btn-primary btn-full">{isLoading ? 'Sending verification code...' : 'Continue'}</button>
            </div>

            <div className="text-center">
              <span className="small-muted">Already have an account? <Link href="/login" className="link-back">Sign in here</Link></span>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}