"use client"

import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import { ShoppingCart, CheckCircle, Loader2, CreditCard, Home, ArrowLeft, MapPin } from 'lucide-react'
import { API_URL } from '@/config/api'
import { COUNTRIES } from '@/utils/countries'
import { useToast } from '@/contexts/ToastContext'

interface PaymentConfig {
  paystack: {
    publicKey: string | null
    enabled: boolean
  }
  flutterwave: {
    enabled: boolean
  }
  paypal: {
    clientId: string | null
    enabled: boolean
    mode: 'sandbox' | 'live'
  }
}

interface CurrencyInfo {
  paystackRate: number
}

interface SavedAddress {
  _id: string
  fullName: string
  phone: string
  address: string
  city: string
  state: string
  country: string
  postalCode: string
  isDefault: boolean
}

function CheckoutContent() {
  const toast = useToast()
  const { items, getTotalPrice, clearCart, updateQuantity, removeItem } = useCart()
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const router = useRouter()
  
  const [step, setStep] = useState<'cart' | 'payment' | 'processing' | 'complete'>('cart')
  const [orderId, setOrderId] = useState<string | null>(null)
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null)
  const [currencyInfo, setCurrencyInfo] = useState<CurrencyInfo | null>(null)
  const [currencyRateLoading, setCurrencyRateLoading] = useState(false)
  const [currencyRateError, setCurrencyRateError] = useState<string | null>(null)
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null)
  const [useNewAddress, setUseNewAddress] = useState(false)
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

  // Load saved addresses
  useEffect(() => {
    if (user) {
      fetchSavedAddresses()
    }
  }, [user])

  const fetchSavedAddresses = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/addresses`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      const data = await res.json()
      setSavedAddresses(data.addresses || [])
      
      // Auto-select default address
      const defaultAddr = data.addresses?.find((addr: SavedAddress) => addr.isDefault)
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr._id)
      } else if (data.addresses?.length === 0) {
        setUseNewAddress(true)
      }
    } catch (error) {
      console.error('Failed to fetch addresses:', error)
    }
  }

  // Load payment configuration
  useEffect(() => {
    fetch('/api/payments/config')
      .then(res => res.json())
      .then((data: PaymentConfig) => {
        setPaymentConfig(data)
        if (!data.paystack?.enabled && data.flutterwave?.enabled) {
          setPaymentMethod('flutterwave')
        }
      })
      .catch(err => console.error('Failed to load payment config:', err))
  }, [])

  // Handle payment verification from redirects
  useEffect(() => {
    const verify = searchParams.get('verify')
    const reference = searchParams.get('reference')
    const success = searchParams.get('success')
    const paypalOrderId = searchParams.get('token')
    const flutterwaveTransactionId = searchParams.get('transaction_id')
    const flutterwaveReference = searchParams.get('tx_ref')
    const flutterwaveStatus = searchParams.get('status')

    if (verify === 'paystack' && reference) {
      verifyPaystackPayment(reference)
    } else if (verify === 'paypal' && success === 'true' && paypalOrderId) {
      capturePayPalPayment(paypalOrderId)
    } else if (verify === 'paypal' && searchParams.get('cancelled') === 'true') {
      setPaymentError('Payment was cancelled')
      setStep('payment')
    } else if (verify === 'flutterwave') {
      if (flutterwaveStatus && flutterwaveStatus !== 'successful') {
        setPaymentError('Flutterwave payment was not completed')
        setStep('payment')
      } else if (flutterwaveTransactionId && flutterwaveReference) {
        verifyFlutterwavePayment(flutterwaveTransactionId, flutterwaveReference)
      } else if (flutterwaveStatus === 'successful') {
        setPaymentError('Flutterwave did not return transaction details')
        setStep('payment')
      }
    }
  }, [searchParams])

  const handleAddressChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setShippingAddress(prev => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const getSelectedAddress = (): typeof shippingAddress | null => {
    if (useNewAddress) {
      return shippingAddress
    }
    
    const selected = savedAddresses.find(addr => addr._id === selectedAddressId)
    if (selected) {
      return {
        fullName: selected.fullName,
        phone: selected.phone,
        address: selected.address,
        city: selected.city,
        state: selected.state,
        country: selected.country,
        postalCode: selected.postalCode
      }
    }
    
    return null
  }

  const selectedCountry = useNewAddress || !selectedAddressId
    ? shippingAddress.country
    : savedAddresses.find(address => address._id === selectedAddressId)?.country || ''

  const isNigerianCheckout = selectedCountry.toUpperCase() === 'NG'

  // Only fetch a conversion rate for Nigerian checkout display. International display prices stay in USD.
  useEffect(() => {
    if (!isNigerianCheckout) {
      setCurrencyInfo(null)
      setCurrencyRateError(null)
      setCurrencyRateLoading(false)
      return
    }

    const controller = new AbortController()
    setCurrencyInfo(null)
    setCurrencyRateLoading(true)
    setCurrencyRateError(null)

    fetch(`/api/payments/exchange-rates?country=${encodeURIComponent(selectedCountry)}`, {
      signal: controller.signal
    })
      .then(async response => {
        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.error || 'Unable to load current exchange rates')
        }
        if (
          typeof data.paystackRate !== 'number' || !Number.isFinite(data.paystackRate) || data.paystackRate <= 0 ||
          data.paystackCurrency !== 'NGN'
        ) {
          throw new Error('Current NGN payment conversion is unavailable')
        }
        setCurrencyInfo({
          paystackRate: data.paystackRate
        })
      })
      .catch(error => {
        if (error.name !== 'AbortError') {
          setCurrencyInfo(null)
          setCurrencyRateError(error.message || 'Unable to load current exchange rates')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setCurrencyRateLoading(false)
        }
      })

    return () => controller.abort()
  }, [isNigerianCheckout, selectedCountry])

  const formatUsdPrice = (usdPrice: number) =>
    `$${usdPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const formatLocalPrice = (usdPrice: number) => {
    if (!isNigerianCheckout) return formatUsdPrice(usdPrice)
    if (!currencyInfo) return currencyRateLoading ? 'Loading NGN amount…' : 'NGN amount unavailable'
    return formatNgnPrice(usdPrice)
  }

  const formatNgnPrice = (usdPrice: number) => {
    const ngnAmount = usdPrice * (currencyInfo?.paystackRate || 0)
    return `₦${ngnAmount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  const isAddressValid = () => {
    if (useNewAddress) {
      return shippingAddress.fullName && 
             shippingAddress.address && 
             shippingAddress.city && 
             shippingAddress.state && 
             shippingAddress.country && 
             shippingAddress.phone
    }
    return selectedAddressId !== null
  }

  // Create order first, then process payment
  async function createOrder() {
    const token = localStorage.getItem('token')
    const addressToUse = getSelectedAddress()
    
    if (!addressToUse) {
      throw new Error('Please select or enter a shipping address')
    }
    
    // Always use USD as base currency for order creation
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify({
        items: items.map(i => ({ productId: i.id, quantity: i.quantity, size: i.size })),
        paymentMethod,
        shippingAddress: addressToUse,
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
      toast.warning('Please fill in all shipping details')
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

  async function processFlutterwavePayment() {
    if (!isAddressValid()) {
      toast.warning('Please fill in all shipping details')
      return
    }

    setStep('processing')
    setPaymentError(null)
    const token = localStorage.getItem('token')

    try {
      const order = await createOrder()
      setOrderId(order.id)

      const res = await fetch('/api/payments/flutterwave/initialize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          orderId: order.id,
          callbackUrl: `${window.location.origin}/checkout?verify=flutterwave`
        })
      })
      const data = await res.json()

      if (data.success && data.paymentLink) {
        window.location.href = data.paymentLink
      } else {
        throw new Error(data.error || 'Failed to initialize Flutterwave payment')
      }
    } catch (error: any) {
      console.error('Flutterwave error:', error)
      setPaymentError(error.message || 'Flutterwave payment initialization failed')
      setStep('payment')
    }
  }

  async function verifyFlutterwavePayment(transactionId: string, reference: string) {
    setStep('processing')
    const token = localStorage.getItem('token')

    try {
      const res = await fetch(
        `/api/payments/flutterwave/verify/${encodeURIComponent(transactionId)}?tx_ref=${encodeURIComponent(reference)}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      )
      const data = await res.json()

      if (data.success) {
        setOrderId(data.orderId)
        clearCart()
        setStep('complete')
      } else {
        setPaymentError(data.error || 'Flutterwave payment verification failed')
        setStep('payment')
      }
    } catch (error) {
      console.error('Flutterwave verification error:', error)
      setPaymentError('Failed to verify Flutterwave payment')
      setStep('payment')
    }
  }

  // ============================================
  // PAYPAL PAYMENT
  // ============================================
  async function processPayPalPayment() {
    if (!isAddressValid()) {
      toast.warning('Please fill in all shipping details')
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

  // Handle payment based on selected method
  function handlePayment() {
    switch (paymentMethod) {
      case 'paystack':
        processPaystackPayment()
        break
      case 'flutterwave':
        processFlutterwavePayment()
        break
      case 'paypal':
        processPayPalPayment()
        break
      default:
        setPaymentError('Please choose an available payment method')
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
                    <div key={`${item.id}-${item.size || 'default'}`} className="cart-item">
                      <img src={item.image} alt={item.name} />
                      <div className="item-details">
                        <h4>{item.name}</h4>
                        {item.size && <div className="cart-item-size">Size: {item.size}</div>}
                        <div className="quantity-controls">
                          <button 
                            className="qty-btn"
                            onClick={() => updateQuantity(item.id, item.quantity - 1, item.size)}
                            disabled={item.quantity <= 1}
                          >
                            −
                          </button>
                          <span className="qty-display">{item.quantity}</span>
                          <button 
                            className="qty-btn"
                            onClick={() => updateQuantity(item.id, item.quantity + 1, item.size)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="item-price-section">
                        <div className="item-price">{formatLocalPrice(item.price * item.quantity)}</div>
                        <button 
                          className="remove-btn"
                          onClick={() => removeItem(item.id, item.size)}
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

            <h2><MapPin size={24} /> Shipping Address</h2>

            {savedAddresses.length > 0 && (
              <div className="address-selection">
                <div className="saved-addresses-header">
                  <h3>Select Delivery Address</h3>
                  <Link href="/dashboard?tab=addresses" className="manage-addresses-link">
                    Manage Addresses
                  </Link>
                </div>

                <div className="saved-addresses-list">
                  {savedAddresses.map((addr) => (
                    <label key={addr._id} className={`saved-address-card ${selectedAddressId === addr._id && !useNewAddress ? 'selected' : ''}`}>
                      <input
                        type="radio"
                        name="addressSelection"
                        value={addr._id}
                        checked={selectedAddressId === addr._id && !useNewAddress}
                        onChange={() => {
                          setSelectedAddressId(addr._id)
                          setUseNewAddress(false)
                        }}
                      />
                      <div className="address-info">
                        {addr.isDefault && <span className="default-badge">Default</span>}
                        <p className="address-name">{addr.fullName}</p>
                        <p className="address-details">{addr.address}</p>
                        <p className="address-details">{addr.city}, {addr.state} {addr.postalCode}</p>
                        <p className="address-details">{addr.country}</p>
                        <p className="address-phone">📞 {addr.phone}</p>
                      </div>
                    </label>
                  ))}

                  <label className={`saved-address-card new-address ${useNewAddress ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="addressSelection"
                      checked={useNewAddress}
                      onChange={() => setUseNewAddress(true)}
                    />
                    <div className="address-info">
                      <p className="address-name">+ Use a new address</p>
                      <p className="address-details">Enter a different delivery address</p>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {(useNewAddress || savedAddresses.length === 0) && (
              <>
                {savedAddresses.length === 0 && (
                  <div className="no-address-notice">
                    <p>You don't have any saved addresses yet.</p>
                    <Link href="/dashboard?tab=addresses" className="btn-secondary">
                      Go to Address Book
                    </Link>
                    <span className="divider-text">or enter address below</span>
                  </div>
                )}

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
                  {COUNTRIES.map(country => (
                    <option key={country.code} value={country.code}>
                      {country.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
              </>
            )}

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

              {paymentConfig?.flutterwave?.enabled && (
                <label className={`payment-option ${paymentMethod === 'flutterwave' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="flutterwave"
                    checked={paymentMethod === 'flutterwave'}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                  <div className="payment-logo flutterwave-logo">Flutterwave</div>
                  <div className="payment-info">
                    <span className="payment-name">Flutterwave</span>
                    <span className="payment-desc">Card and local payment options</span>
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

            </div>

            <div className="order-summary-box">
              <h3>Order Summary</h3>
              <div className="summary-items">
                {items.map(item => (
                  <div key={item.id} className="summary-item">
                    <span>{item.name}{item.size ? ` (Size: ${item.size})` : ''} × {item.quantity}</span>
                    <span>{formatLocalPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="summary-total">
                <span>Total ({isNigerianCheckout ? 'NGN' : 'USD'})</span>
                <span className="total-amount">{formatLocalPrice(getTotalPrice())}</span>
              </div>
              {isNigerianCheckout && currencyRateError && (
                <p className="payment-error" role="alert">{currencyRateError}</p>
              )}
            </div>

            <button 
              className={`btn-primary btn-full btn-pay ${paymentMethod === 'paystack' ? 'btn-paystack' : ''} ${paymentMethod === 'flutterwave' ? 'btn-flutterwave' : ''} ${paymentMethod === 'paypal' ? 'btn-paypal' : ''}`}
              onClick={handlePayment}
              disabled={
                !isAddressValid() ||
                (paymentMethod === 'paystack' && (
                  !paymentConfig?.paystack?.enabled ||
                  (isNigerianCheckout && (currencyRateLoading || !currencyInfo || !!currencyRateError))
                )) ||
                (paymentMethod === 'flutterwave' && (
                  !paymentConfig?.flutterwave?.enabled ||
                  (isNigerianCheckout && (currencyRateLoading || !currencyInfo || !!currencyRateError))
                ))
              }
            >
              {paymentMethod === 'paystack' && (
                paymentConfig?.paystack?.enabled
                  ? `💳 Pay ${formatLocalPrice(getTotalPrice())} with Paystack`
                  : '💳 Paystack is unavailable'
              )}
              {paymentMethod === 'flutterwave' && (
                paymentConfig?.flutterwave?.enabled
                  ? `💳 Pay ${formatLocalPrice(getTotalPrice())} with Flutterwave`
                  : '💳 Flutterwave is unavailable'
              )}
              {paymentMethod === 'paypal' && '🅿️ Pay with PayPal'}
            </button>

            <p className="secure-payment-note">
              🔒 {paymentMethod === 'flutterwave'
                ? 'Flutterwave securely processes your payment. Your payment details are entered on Flutterwave.'
                : paymentMethod === 'paypal'
                  ? 'PayPal securely processes your payment.'
                  : 'Paystack securely processes your payment. Your card details are entered on Paystack.'}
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
                  {paymentMethod === 'flutterwave' && 'Flutterwave'}
                  {paymentMethod === 'paypal' && 'PayPal'}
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
        .flutterwave-logo {
          color: #f5a623;
          font-size: 13px;
          font-weight: 700;
        }
        .btn-flutterwave {
          background: linear-gradient(135deg, #f5a623, #f7c156) !important;
          color: #1f2937 !important;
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
        .address-selection {
          margin-bottom: 2rem;
        }
        .saved-addresses-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }
        .saved-addresses-header h3 {
          margin: 0;
          font-size: 1.1rem;
          color: #fff;
        }
        .manage-addresses-link {
          color: #fff;
          text-decoration: underline;
          font-size: 0.9rem;
          opacity: 0.9;
        }
        .manage-addresses-link:hover {
          opacity: 1;
        }
        .saved-addresses-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .saved-address-card {
          display: flex;
          gap: 1rem;
          padding: 1rem;
          background: rgba(255, 255, 255, 0.1);
          border: 2px solid rgba(255, 255, 255, 0.2);
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .saved-address-card:hover {
          background: rgba(255, 255, 255, 0.15);
          border-color: rgba(255, 255, 255, 0.3);
        }
        .saved-address-card.selected {
          background: rgba(139, 92, 246, 0.2);
          border-color: #8b5cf6;
        }
        .saved-address-card input[type="radio"] {
          margin-top: 0.25rem;
          width: 20px;
          height: 20px;
          cursor: pointer;
        }
        .address-info {
          flex: 1;
        }
        .default-badge {
          display: inline-block;
          background: #8b5cf6;
          color: white;
          padding: 0.125rem 0.5rem;
          border-radius: 999px;
          font-size: 0.7rem;
          margin-bottom: 0.25rem;
        }
        .address-name {
          margin: 0 0 0.25rem;
          font-weight: 600;
          color: #fff;
          font-size: 1rem;
        }
        .address-details {
          margin: 0.125rem 0;
          color: rgba(255, 255, 255, 0.8);
          font-size: 0.875rem;
        }
        .address-phone {
          margin: 0.5rem 0 0;
          color: #c4b5fd;
          font-size: 0.875rem;
        }
        .new-address .address-name {
          color: #c4b5fd;
        }
        .new-address .address-details {
          font-size: 0.8rem;
          opacity: 0.7;
        }
        .no-address-notice {
          background: rgba(255, 255, 255, 0.1);
          padding: 1.5rem;
          border-radius: 12px;
          text-align: center;
          margin-bottom: 1.5rem;
        }
        .no-address-notice p {
          color: #fff;
          margin-bottom: 1rem;
        }
        .divider-text {
          display: block;
          color: rgba(255, 255, 255, 0.6);
          margin: 1rem 0;
          font-size: 0.9rem;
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
