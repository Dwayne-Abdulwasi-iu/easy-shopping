"use client"

import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ShoppingCart, CheckCircle, Loader2, CreditCard, Home, ArrowLeft } from 'lucide-react'

interface PaymentConfig {
  paystack: {
    publicKey: string | null
    enabled: boolean
  }
  paypal: {
    clientId: string | null
    enabled: boolean
    mode: 'sandbox' | 'live'
  }
}

interface CurrencyInfo {
  userCurrency: string
  rate: number
  symbol: string
}

function CheckoutContent() {
  const { items, getTotalPrice, clearCart, updateQuantity, removeItem } = useCart()
  const { user } = useAuth()
  const searchParams = useSearchParams()
  
  const [step, setStep] = useState<'cart' | 'payment' | 'processing' | 'complete'>('cart')
  const [orderId, setOrderId] = useState<string | null>(null)
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null)
  const [currencyInfo, setCurrencyInfo] = useState<CurrencyInfo>({ userCurrency: 'USD', rate: 1, symbol: '$' })
  const [shippingAddress, setShippingAddress] = useState({
    fullName: '',
    address: '',
    city: '',
    state: '',
    country: '',
    postalCode: '',
    phone: ''
  })
  const [paymentMethod, setPaymentMethod] = useState('paystack')
  const [paymentError, setPaymentError] = useState<string | null>(null)

  // Load payment configuration
  useEffect(() => {
    fetch('/api/payments/config')
      .then(res => res.json())
      .then(data => setPaymentConfig(data))
      .catch(err => console.error('Failed to load payment config:', err))
  }, [])

  // Fetch currency info when country changes
  useEffect(() => {
    if (shippingAddress.country) {
      fetch(`/api/payments/exchange-rates?country=${shippingAddress.country}`)
        .then(res => res.json())
        .then(data => setCurrencyInfo({
          userCurrency: data.userCurrency,
          rate: data.rate,
          symbol: data.symbol
        }))
        .catch(err => console.error('Failed to load currency info:', err))
    }
  }, [shippingAddress.country])

  // Get price in local currency
  const getLocalPrice = (usdPrice: number) => {
    return usdPrice * currencyInfo.rate
  }

  const formatLocalPrice = (usdPrice: number) => {
    const localPrice = getLocalPrice(usdPrice)
    return `${currencyInfo.symbol}${localPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  // Handle payment verification from redirects
  useEffect(() => {
    const verify = searchParams.get('verify')
    const reference = searchParams.get('reference')
    const success = searchParams.get('success')
    const paypalOrderId = searchParams.get('token')

    if (verify === 'paystack' && reference) {
      verifyPaystackPayment(reference)
    } else if (verify === 'paypal' && success === 'true' && paypalOrderId) {
      capturePayPalPayment(paypalOrderId)
    } else if (verify === 'paypal' && searchParams.get('cancelled') === 'true') {
      setPaymentError('Payment was cancelled')
      setStep('payment')
    }
  }, [searchParams])

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setShippingAddress(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const isAddressValid = () => {
    return shippingAddress.fullName && 
           shippingAddress.address && 
           shippingAddress.city && 
           shippingAddress.state && 
           shippingAddress.country && 
           shippingAddress.phone
  }

  // Create order first, then process payment
  async function createOrder() {
    const token = localStorage.getItem('token')
    // Always use USD as base currency for order creation
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({
        items: items.map(i => ({ productId: i.id, quantity: i.quantity })),
        paymentMethod,
        shippingAddress,
        currency: 'USD',
        currencySymbol: '$'
      })
    })

    if (!res.ok) {
      const error = await res.json()
      throw new Error(error.error || 'Failed to create order')
    }

    const data = await res.json()
    return data.order
  }

  // ============================================
  // PAYSTACK PAYMENT
  // ============================================
  async function processPaystackPayment() {
    if (!isAddressValid()) {
      alert('Please fill in all shipping details')
      return
    }

    setStep('processing')
    setPaymentError(null)
    const token = localStorage.getItem('token')

    try {
      // Create order first
      const order = await createOrder()
      setOrderId(order.id)

      // Initialize Paystack payment
      const res = await fetch('/api/payments/paystack/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          email: user?.email,
          amount: getTotalPrice(), // Always send USD base price
          currency: 'USD',
          country: shippingAddress.country, // User's country for currency conversion
          orderId: order.id,
          callbackUrl: `${window.location.origin}/checkout?verify=paystack`
        })
      })

      const data = await res.json()

      if (data.success && data.authorizationUrl) {
        // Redirect to Paystack payment page
        window.location.href = data.authorizationUrl
      } else {
        throw new Error(data.error || 'Failed to initialize payment')
      }
    } catch (error: any) {
      console.error('Paystack error:', error)
      setPaymentError(error.message || 'Payment initialization failed')
      setStep('payment')
    }
  }

  async function verifyPaystackPayment(reference: string) {
    setStep('processing')
    const token = localStorage.getItem('token')

    try {
      const res = await fetch(`/api/payments/paystack/verify/${reference}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })

      const data = await res.json()

      if (data.success) {
        clearCart()
        setStep('complete')
      } else {
        setPaymentError('Payment verification failed')
        setStep('payment')
      }
    } catch (error) {
      setPaymentError('Failed to verify payment')
      setStep('payment')
    }
  }

  // ============================================
  // PAYPAL PAYMENT
  // ============================================
  async function processPayPalPayment() {
    if (!isAddressValid()) {
      alert('Please fill in all shipping details')
      return
    }

    setStep('processing')
    setPaymentError(null)
    const token = localStorage.getItem('token')

    try {
      // Create order first
      const order = await createOrder()
      setOrderId(order.id)

      // Create PayPal order
      const res = await fetch('/api/payments/paypal/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          amount: getTotalPrice(),
          currency: 'USD',
          orderId: order.id
        })
      })

      const data = await res.json()

      if (data.success && data.approvalUrl) {
        // Redirect to PayPal for approval
        window.location.href = data.approvalUrl
      } else {
        throw new Error(data.error || 'Failed to create PayPal order')
      }
    } catch (error: any) {
      console.error('PayPal error:', error)
      setPaymentError(error.message || 'PayPal payment failed')
      setStep('payment')
    }
  }

  async function capturePayPalPayment(paypalOrderId: string) {
    setStep('processing')
    const token = localStorage.getItem('token')

    try {
      const res = await fetch(`/api/payments/paypal/capture-order/${paypalOrderId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      })

      const data = await res.json()

      if (data.success) {
        clearCart()
        setStep('complete')
      } else {
        setPaymentError('PayPal payment capture failed')
        setStep('payment')
      }
    } catch (error) {
      setPaymentError('Failed to complete PayPal payment')
      setStep('payment')
    }
  }

  // ============================================
  // CARD PAYMENT (Demo)
  // ============================================
  async function processCardPayment() {
    if (!isAddressValid()) {
      alert('Please fill in all shipping details')
      return
    }

    setStep('processing')
    setPaymentError(null)

    try {
      const order = await createOrder()
      setOrderId(order.id)
      
      // Simulate card processing delay
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      clearCart()
      setStep('complete')
    } catch (error: any) {
      setPaymentError(error.message || 'Card payment failed')
      setStep('payment')
    }
  }

  // Handle payment based on selected method
  function handlePayment() {
    switch (paymentMethod) {
      case 'paystack':
        processPaystackPayment()
        break
      case 'paypal':
        processPayPalPayment()
        break
      case 'card':
        processCardPayment()
        break
      default:
        processCardPayment()
    }
  }

  return (
    <div className="checkout-page">
      <div className="checkout-container">
        <div className="checkout-header">
          <Link href="/" className="home-link">
            <Home size={20} />
          </Link>
          <h1>Checkout</h1>
        </div>

        {/* Progress Steps */}
        <div className="checkout-progress">
          <div className={`progress-step ${step === 'cart' ? 'active' : ''} ${['payment', 'processing', 'complete'].includes(step) ? 'completed' : ''}`}>
            <div className="step-icon"><ShoppingCart size={18} /></div>
            <span>Cart</span>
          </div>
          <div className="progress-line"></div>
          <div className={`progress-step ${step === 'payment' ? 'active' : ''} ${['processing', 'complete'].includes(step) ? 'completed' : ''}`}>
            <div className="step-icon"><CreditCard size={18} /></div>
            <span>Payment</span>
          </div>
          <div className="progress-line"></div>
          <div className={`progress-step ${step === 'complete' ? 'active completed' : ''}`}>
            <div className="step-icon"><CheckCircle size={18} /></div>
            <span>Complete</span>
          </div>
        </div>

        {/* Cart Step */}
        {step === 'cart' && (
          <div className="checkout-step-content">
            <h2>Your Cart</h2>
            {items.length === 0 ? (
              <div className="empty-cart">
                <ShoppingCart size={64} />
                <p>Your cart is empty</p>
                <Link href="/products" className="btn-primary">Browse Products</Link>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {items.map(item => (
                    <div key={item.id} className="cart-item">
                      <img src={item.image} alt={item.name} />
                      <div className="item-details">
                        <h4>{item.name}</h4>
                        <div className="quantity-controls">
                          <button 
                            className="qty-btn"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                          >
                            −
                          </button>
                          <span className="qty-display">{item.quantity}</span>
                          <button 
                            className="qty-btn"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="item-price-section">
                        <div className="item-price">{formatLocalPrice(item.price * item.quantity)}</div>
                        <button 
                          className="remove-btn"
                          onClick={() => removeItem(item.id)}
                          title="Remove from cart"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-summary">
                  <div className="summary-row">
                    <span>Subtotal</span>
                    <span>{formatLocalPrice(getTotalPrice())}</span>
                  </div>
                  <div className="summary-row">
                    <span>Shipping</span>
                    <span className="free-shipping">FREE</span>
                  </div>
                  <div className="summary-row total">
                    <span>Total</span>
                    <span>{formatLocalPrice(getTotalPrice())}</span>
                  </div>
                </div>

                <button 
                  className="btn-primary btn-full" 
                  onClick={() => setStep('payment')}
                  disabled={!user}
                >
                  {user ? 'Proceed to Payment' : 'Login to Continue'}
                </button>

                {!user && (
                  <p className="login-prompt">
                    <Link href="/login">Login</Link> or <Link href="/register">Register</Link> to continue
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* Payment Step */}
        {step === 'payment' && (
          <div className="checkout-step-content">
            <button className="btn-back" onClick={() => setStep('cart')}>
              <ArrowLeft size={16} /> Back to Cart
            </button>

            {paymentError && (
              <div className="payment-error">
                <span>⚠️ {paymentError}</span>
                <button onClick={() => setPaymentError(null)}>×</button>
              </div>
            )}

            <h2>Shipping Details</h2>
            <div className="shipping-form">
              <div className="form-row">
                <input 
                  type="text" 
                  name="fullName" 
                  placeholder="Full Name *" 
                  value={shippingAddress.fullName} 
                  onChange={handleAddressChange} 
                  required 
                />
              </div>
              <div className="form-row">
                <input 
                  type="text" 
                  name="address" 
                  placeholder="Street Address *" 
                  value={shippingAddress.address} 
                  onChange={handleAddressChange} 
                  required 
                />
              </div>
              <div className="form-row two-col">
                <input 
                  type="text" 
                  name="city" 
                  placeholder="City *" 
                  value={shippingAddress.city} 
                  onChange={handleAddressChange} 
                  required 
                />
                <input 
                  type="text" 
                  name="state" 
                  placeholder="State/Province *" 
                  value={shippingAddress.state} 
                  onChange={handleAddressChange} 
                  required 
                />
              </div>
              <div className="form-row two-col">
                <input 
                  type="text" 
                  name="postalCode" 
                  placeholder="Postal Code *" 
                  value={shippingAddress.postalCode} 
                  onChange={handleAddressChange} 
                  required 
                />
                <input 
                  type="tel" 
                  name="phone" 
                  placeholder="Phone Number *" 
                  value={shippingAddress.phone} 
                  onChange={handleAddressChange} 
                  required 
                />
              </div>
              <div className="form-row">
                <select 
                  name="country" 
                  value={shippingAddress.country} 
                  onChange={handleAddressChange}
                  required
                  className="country-select"
                >
                  <option value="">Select Country *</option>
                  <option value="NG">Nigeria</option>
                  <option value="GH">Ghana</option>
                  <option value="KE">Kenya</option>
                  <option value="ZA">South Africa</option>
                  <option value="EG">Egypt</option>
                  <option value="US">United States</option>
                  <option value="GB">United Kingdom</option>
                  <option value="CA">Canada</option>
                  <option value="DE">Germany</option>
                  <option value="FR">France</option>
                </select>
              </div>
            </div>

            <h2>Payment Method</h2>
            <div className="payment-methods">
              {/* Paystack Option */}
              {paymentConfig?.paystack?.enabled && (
                <label className={`payment-option ${paymentMethod === 'paystack' ? 'selected' : ''}`}>
                  <input 
                    type="radio" 
                    name="paymentMethod" 
                    value="paystack" 
                    checked={paymentMethod === 'paystack'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div className="payment-logo paystack-logo">
                    <svg viewBox="0 0 100 24" width="80" height="20">
                      <text x="0" y="18" fill="#00C3F7" fontWeight="bold" fontSize="16">Paystack</text>
                    </svg>
                  </div>
                  <div className="payment-info">
                    <span className="payment-name">Paystack</span>
                    <span className="payment-desc">Card, Bank Transfer, USSD</span>
                  </div>
                </label>
              )}

              {/* PayPal Option */}
              {paymentConfig?.paypal?.enabled && (
                <label className={`payment-option ${paymentMethod === 'paypal' ? 'selected' : ''}`}>
                  <input 
                    type="radio" 
                    name="paymentMethod" 
                    value="paypal" 
                    checked={paymentMethod === 'paypal'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div className="payment-logo paypal-logo">
                    <svg viewBox="0 0 100 24" width="70" height="20">
                      <text x="0" y="18" fill="#003087" fontWeight="bold" fontSize="16">Pay</text>
                      <text x="32" y="18" fill="#009cde" fontWeight="bold" fontSize="16">Pal</text>
                    </svg>
                  </div>
                  <div className="payment-info">
                    <span className="payment-name">PayPal</span>
                    <span className="payment-desc">Pay with PayPal account</span>
                  </div>
                </label>
              )}

              {/* Credit Card Option */}
              <label className={`payment-option ${paymentMethod === 'card' ? 'selected' : ''}`}>
                <input 
                  type="radio" 
                  name="paymentMethod" 
                  value="card" 
                  checked={paymentMethod === 'card'}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                />
                <div className="payment-logo card-logo">
                  <CreditCard size={24} />
                </div>
                <div className="payment-info">
                  <span className="payment-name">Credit/Debit Card</span>
                  <span className="payment-desc">Visa, Mastercard, Amex</span>
                </div>
              </label>
            </div>

            <div className="order-summary-box">
              <h3>Order Summary</h3>
              <div className="summary-items">
                {items.map(item => (
                  <div key={item.id} className="summary-item">
                    <span>{item.name} × {item.quantity}</span>
                    <span>{formatLocalPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="summary-total">
                <span>Total to Pay</span>
                <span className="total-amount">{formatLocalPrice(getTotalPrice())}</span>
              </div>
            </div>

            <button 
              className={`btn-primary btn-full btn-pay ${paymentMethod === 'paystack' ? 'btn-paystack' : ''} ${paymentMethod === 'paypal' ? 'btn-paypal' : ''}`}
              onClick={handlePayment}
              disabled={!isAddressValid()}
            >
              {paymentMethod === 'paystack' && `💳 Pay ${formatLocalPrice(getTotalPrice())} with Paystack`}
              {paymentMethod === 'paypal' && '🅿️ Pay with PayPal'}
              {paymentMethod === 'card' && `Pay ${formatLocalPrice(getTotalPrice())}`}
            </button>

            <p className="secure-payment-note">
              🔒 Your payment information is secure and encrypted
            </p>
          </div>
        )}

        {/* Processing Step */}
        {step === 'processing' && (
          <div className="checkout-step-content processing-step">
            <div className="processing-animation">
              <Loader2 className="spin" size={64} />
            </div>
            <h2>Processing Your Payment</h2>
            <p>Please wait while we process your payment...</p>
            <p className="processing-note">Do not close this window</p>
          </div>
        )}

        {/* Complete Step */}
        {step === 'complete' && (
          <div className="checkout-step-content complete-step">
            <div className="success-icon">
              <CheckCircle size={80} />
            </div>
            <h2>Payment Successful!</h2>
            <p>Thank you for your purchase</p>
            
            <div className="order-confirmation">
              <div className="confirmation-row">
                <span>Order ID</span>
                <span className="order-id">{orderId || 'Processing...'}</span>
              </div>
              <div className="confirmation-row">
                <span>Payment Method</span>
                <span className="payment-method-name">
                  {paymentMethod === 'paystack' && 'Paystack'}
                  {paymentMethod === 'paypal' && 'PayPal'}
                  {paymentMethod === 'card' && 'Credit Card'}
                </span>
              </div>
              <div className="confirmation-row">
                <span>Shipping To</span>
                <span>{shippingAddress.city}, {shippingAddress.country}</span>
              </div>
            </div>

            <p className="confirmation-note">
              A confirmation email has been sent to your registered email address.
            </p>

            <div className="complete-actions">
              <Link href="/dashboard" className="btn-primary">View Orders</Link>
              <Link href="/products" className="btn-secondary">Continue Shopping</Link>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .payment-error {
          background: #fee2e2;
          border: 1px solid #ef4444;
          color: #dc2626;
          padding: 12px 16px;
          border-radius: 8px;
          margin-bottom: 20px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .payment-error button {
          background: none;
          border: none;
          font-size: 20px;
          cursor: pointer;
          color: #dc2626;
        }
        .payment-methods {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-bottom: 24px;
        }
        .payment-option {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px;
          border: 2px solid #e5e7eb;
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .payment-option:hover {
          border-color: #9ca3af;
        }
        .payment-option.selected {
          border-color: #3b82f6;
          background: #eff6ff;
        }
        .payment-option input {
          width: 20px;
          height: 20px;
        }
        .payment-logo {
          width: 60px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .payment-info {
          display: flex;
          flex-direction: column;
        }
        .payment-name {
          font-weight: 600;
          color: #1f2937;
        }
        .payment-desc {
          font-size: 12px;
          color: #6b7280;
        }
        .btn-paystack {
          background: linear-gradient(135deg, #00C3F7, #0099cc) !important;
        }
        .btn-paypal {
          background: linear-gradient(135deg, #003087, #009cde) !important;
        }
        .secure-payment-note {
          text-align: center;
          color: #6b7280;
          font-size: 14px;
          margin-top: 16px;
        }
        .processing-note {
          color: #6b7280;
          font-size: 14px;
        }
        .payment-method-name {
          text-transform: capitalize;
          font-weight: 500;
        }
        .country-select {
          padding: 12px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-size: 14px;
          background: white;
        }
      `}</style>
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <Loader2 size={48} className="animate-spin" />
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  )
}
