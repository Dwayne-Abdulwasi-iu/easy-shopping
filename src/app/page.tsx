"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { ShoppingBag, Globe, Sparkles, Truck, Shield, Star, ChevronRight, ArrowRight } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import MobileNav from '../components/MobileNav'

interface CurrencyInfo {
  userCurrency: string
  rate: number
  symbol: string
}

interface PopularProduct {
  _id: string
  name: string
  price: number
  image: string
  category: string
  rating: number
  views: number
  purchases: number
}

export default function HomePage() {
  const { user, isLoading, logout } = useAuth();
  const [currencyInfo, setCurrencyInfo] = useState<CurrencyInfo>({ userCurrency: 'USD', rate: 1, symbol: '$' })
  const [popularProducts, setPopularProducts] = useState<PopularProduct[]>([])

  useEffect(() => {
    fetchCurrencyInfo()
    fetchPopularProducts()
  }, [])

  const fetchPopularProducts = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/products/popular?limit=4')
      if (response.ok) {
        const data = await response.json()
        setPopularProducts(data)
      }
    } catch (error) {
      console.error('Failed to fetch popular products:', error)
    }
  }

  const fetchCurrencyInfo = async () => {
    try {
      const geoResponse = await fetch('http://localhost:5000/api/geo/country')
      const geoData = await geoResponse.json()
      const country = geoData.country_code || 'US'

      const rateResponse = await fetch(`http://localhost:5000/api/payments/exchange-rates?country=${country}`)
      if (rateResponse.ok) {
        const rateData = await rateResponse.json()
        setCurrencyInfo({
          userCurrency: rateData.userCurrency,
          rate: rateData.rate,
          symbol: rateData.symbol
        })
      }
    } catch (error) {
      console.error('Failed to fetch currency info:', error)
    }
  }

  const formatLocalPrice = (usdPrice: number) => {
    const localPrice = usdPrice * currencyInfo.rate
    return `${currencyInfo.symbol}${localPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }

  return (
    <div className="homepage">
      {/* Navigation */}
      <nav className="nav nav-glass">
        <div className="container">
          <div className="nav-inner">
            <div className="brand">
              <div className="brand-icon-wrap">
                <ShoppingBag size={28} />
              </div>
              <div>
                <div className="brand-name">Easy Shopping</div>
                <div className="tag">Global marketplace</div>
              </div>
            </div>
            
            {/* Desktop Navigation */}
            <div className="nav-links desktop-nav">
              <Link href="/products">Products</Link>
              <Link href="/checkout">Cart</Link>
              {!isLoading && user ? (
                <>
                  <Link href="/dashboard" className="btn btn-primary btn-glow">Profile</Link>
                  <button onClick={logout} className="btn btn-outline ml-8">Logout</button>
                </>
              ) : (
                <>
                  <Link href="/login">Login</Link>
                  <Link href="/register" className="btn btn-primary btn-glow">Sign Up</Link>
                </>
              )}
            </div>

            {/* Mobile Navigation */}
            <div className="mobile-nav-container">
              <MobileNav user={user} onLogout={logout} />
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-bg-shapes">
          <div className="hero-blob hero-blob-1"></div>
          <div className="hero-blob hero-blob-2"></div>
          <div className="hero-blob hero-blob-3"></div>
        </div>
        <div className="container hero-container">
          <div className="hero-content">
            <div className="hero-badge">
              <Sparkles size={16} /> <span>Premium Global Marketplace</span>
            </div>
            <h1 className="hero-title-main">
              Welcome to <span className="gradient-text">Easy Shopping</span>
            </h1>
            <p className="hero-subtitle">
              Discover curated products from around the world. Enjoy secure payments, fast international shipping, and unbeatable prices — all in one place.
            </p>
            <div className="hero-cta-group">
              <Link href="/products" className="btn btn-primary btn-lg btn-glow">
                Start Shopping <ArrowRight size={18} />
              </Link>
              <Link href="/checkout" className="btn btn-outline btn-lg">
                View Cart
              </Link>
            </div>
            <div className="hero-stats">
              <div className="hero-stat">
                <div className="hero-stat-num">50K+</div>
                <div className="hero-stat-label">Products</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-num">120+</div>
                <div className="hero-stat-label">Countries</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-num">4.9</div>
                <div className="hero-stat-label">Rating</div>
              </div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-card-stack">
              <div className="hero-card-float hero-card-1">
                <img src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400" alt="Product" />
              </div>
              <div className="hero-card-float hero-card-2">
                <img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400" alt="Product" />
              </div>
              <div className="hero-card-float hero-card-3">
                <img src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400" alt="Product" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-section">
        <div className="container">
          <div className="features-header">
            <h2 className="section-title-lg">Why Choose Easy Shopping?</h2>
            <p className="section-subtitle">Experience shopping like never before</p>
          </div>
          <div className="features-grid">
            <div className="feature-card feature-card-glow">
              <div className="feature-icon feature-icon-blue">
                <Globe size={32} />
              </div>
              <h3>Global Access</h3>
              <p>Shop from anywhere in the world with our extensive international shipping network.</p>
            </div>
            <div className="feature-card feature-card-glow">
              <div className="feature-icon feature-icon-green">
                <Truck size={32} />
              </div>
              <h3>Fast Delivery</h3>
              <p>Get your orders delivered quickly with our optimized logistics and tracking.</p>
            </div>
            <div className="feature-card feature-card-glow">
              <div className="feature-icon feature-icon-purple">
                <Shield size={32} />
              </div>
              <h3>Secure Payments</h3>
              <p>Your transactions are protected with bank-level encryption and fraud protection.</p>
            </div>
            <div className="feature-card feature-card-glow">
              <div className="feature-icon feature-icon-yellow">
                <Star size={32} />
              </div>
              <h3>Best Prices</h3>
              <p>We automatically find the best prices across multiple marketplaces for you.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="products-section">
        <div className="container">
          <div className="section-header-fancy">
            <div>
              <h2 className="section-title-lg">Popular Picks</h2>
              <p className="section-subtitle">Most sought-after products this month</p>
            </div>
            <Link href="/products" className="btn btn-outline btn-icon">
              See All <ChevronRight size={18} />
            </Link>
          </div>
          <div className="products-grid-fancy">
            {popularProducts.length > 0 ? popularProducts.map((product) => (
              <div key={product._id} className="product-card-fancy">
                <div className="product-image-wrap">
                  <img src={product.image} alt={product.name} />
                  <div className="product-overlay">
                    <Link href={`/products/${product._id}`} className="btn btn-primary btn-sm">View Details</Link>
                  </div>
                </div>
                <div className="product-info">
                  <span className="product-category">{product.category}</span>
                  <h3 className="product-name">{product.name}</h3>
                  <div className="product-price-row">
                    <span className="product-price">{formatLocalPrice(product.price)}</span>
                    <div className="product-rating">
                      <Star size={14} fill="#fbbf24" stroke="#fbbf24" />
                      <span>{product.rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )) : (
              // Fallback to placeholder products while loading
              [
                { name: 'Premium Headphones', price: 199.99, img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400', category: 'Electronics' },
                { name: 'Smart Watch', price: 299.99, img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400', category: 'Wearables' },
                { name: 'Running Shoes', price: 149.99, img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400', category: 'Fashion' },
                { name: 'Camera Lens', price: 599.99, img: 'https://images.unsplash.com/photo-1617005082133-548c4dd27f35?w=400', category: 'Photography' },
              ].map((product, i) => (
                <div key={i} className="product-card-fancy">
                  <div className="product-image-wrap">
                    <img src={product.img} alt={product.name} />
                    <div className="product-overlay">
                      <Link href="/products" className="btn btn-primary btn-sm">View Details</Link>
                    </div>
                  </div>
                  <div className="product-info">
                    <span className="product-category">{product.category}</span>
                    <h3 className="product-name">{product.name}</h3>
                    <div className="product-price-row">
                      <span className="product-price">{formatLocalPrice(product.price)}</span>
                      <div className="product-rating">
                        <Star size={14} fill="#fbbf24" stroke="#fbbf24" />
                        <span>4.9</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card">
            <div className="cta-content">
              <h2>Ready to Start Shopping?</h2>
              <p>Join thousands of satisfied customers and discover amazing deals today.</p>
            </div>
            <Link href="/register" className="btn btn-white btn-lg">
              Create Free Account <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer-fancy">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="brand">
                <ShoppingBag size={28} />
                <span className="brand-name">Easy Shopping</span>
              </div>
              <p>Your trusted global marketplace for premium products at unbeatable prices.</p>
            </div>
            <div className="footer-links">
              <h4>Quick Links</h4>
              <Link href="/products">Products</Link>
              <Link href="/checkout">Cart</Link>
              <Link href="/dashboard">Dashboard</Link>
            </div>
            <div className="footer-links">
              <h4>Support</h4>
              <Link href="/help">Help Center</Link>
              <Link href="/contact">Contact Us</Link>
              <Link href="/faq">FAQs</Link>
              <Link href="/terms">Terms of Service</Link>
            </div>
          </div>
          <div className="footer-bottom">
            <div>&copy; 2025 Easy Shopping. All rights reserved.</div>
            <div>Global marketplace with regional restrictions.</div>
          </div>
        </div>
      </footer>
    </div>
  )
}
