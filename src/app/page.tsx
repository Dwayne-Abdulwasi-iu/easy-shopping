"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  ShoppingBag, Globe, Sparkles, Truck, Shield, Star, ChevronRight, 
  ArrowRight, TrendingUp, Percent, Package, Users, Heart, Search,
  Mail, Phone, MapPin, Facebook, Twitter, Instagram, Clock, CheckCircle,
  Laptop, Smartphone, Shirt, Home, Dumbbell, BookOpen, Palette, Watch,
  Headphones, Monitor, Gift, Camera
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useCart } from '../contexts/CartContext'
import { useWishlist } from '../contexts/WishlistContext'
import MobileNav from '../components/MobileNav'
import { API_URL } from '@/config/api'
import { getProductCategoryLabel } from '@/config/productCategories'

// Get appropriate icon for each category
const getCategoryIcon = (categoryName: string) => {
  const category = categoryName.toLowerCase()
  if (category.includes('electronic') || category.includes('tech')) return Laptop
  if (category.includes('phone') || category.includes('mobile')) return Smartphone
  if (category.includes('cloth') || category.includes('fashion') || category.includes('apparel')) return Shirt
  if (category.includes('home') || category.includes('garden') || category.includes('furniture')) return Home
  if (category.includes('sport') || category.includes('fitness') || category.includes('gym')) return Dumbbell
  if (category.includes('book') || category.includes('read')) return BookOpen
  if (category.includes('beauty') || category.includes('cosmetic')) return Sparkles
  if (category.includes('watch') || category.includes('time')) return Watch
  if (category.includes('audio') || category.includes('headphone') || category.includes('speaker')) return Headphones
  if (category.includes('monitor') || category.includes('display') || category.includes('screen')) return Monitor
  if (category.includes('gift') || category.includes('toy')) return Gift
  if (category.includes('camera') || category.includes('photo')) return Camera
  return Package // Default fallback
}

interface Product {
  _id: string
  name: string
  price: number
  originalPrice?: number
  image: string
  category: string
  rating: number
  views?: number
  purchases?: number
}

interface Category {
  name: string
  count: number
  image?: string
}

interface Stats {
  products: number
  categories: number
  countries: number
  rating: number
}

export default function HomePage() {
  const { user, logout } = useAuth()
  const { getTotalItems } = useCart()
  const { itemCount: wishlistCount } = useWishlist()
  
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([])
  const [trendingProducts, setTrendingProducts] = useState<Product[]>([])
  const [dealsProducts, setDealsProducts] = useState<Product[]>([])
  const [newArrivals, setNewArrivals] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [stats, setStats] = useState<Stats>({ products: 50000, categories: 120, countries: 195, rating: 4.9 })
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [newsletterMessage, setNewsletterMessage] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [featured, trending, deals, arrivals, cats, siteStats] = await Promise.all([
        fetch(`${API_URL}/api/home/featured`).then(r => r.json()).catch(() => []),
        fetch(`${API_URL}/api/home/trending`).then(r => r.json()).catch(() => []),
        fetch(`${API_URL}/api/home/deals`).then(r => r.json()).catch(() => []),
        fetch(`${API_URL}/api/home/new-arrivals`).then(r => r.json()).catch(() => []),
        fetch(`${API_URL}/api/home/categories`).then(r => r.json()).catch(() => []),
        fetch(`${API_URL}/api/home/stats`).then(r => r.json()).catch(() => null)
      ])

      setFeaturedProducts(featured.slice(0, 4))
      setTrendingProducts(trending.slice(0, 6))
      setDealsProducts(deals.slice(0, 4))
      setNewArrivals(arrivals.slice(0, 6))
      const giftCardsCategory = cats.find((category: Category) =>
        ['gift-cards', 'gift cards'].includes(category.name.toLowerCase())
      )
      setCategories([
        ...cats.filter((category: Category) => category !== giftCardsCategory).slice(0, 6),
        { ...(giftCardsCategory || { count: 0 }), name: 'gift-cards' }
      ])
      if (siteStats) setStats(siteStats)
    } catch (error) {
      console.error('Failed to fetch home data:', error)
    }
  }

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Basic email validation
    const emailRegex = /^\S+@\S+\.\S+$/
    if (!emailRegex.test(newsletterEmail)) {
      setNewsletterStatus('error')
      setNewsletterMessage('Please enter a valid email address')
      setTimeout(() => setNewsletterStatus('idle'), 3000)
      return
    }

    setNewsletterStatus('loading')

    try {
      const response = await fetch(`${API_URL}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: newsletterEmail })
      })

      const data = await response.json()

      if (response.ok) {
        setNewsletterStatus('success')
        setNewsletterMessage(data.message || 'Successfully subscribed!')
        setNewsletterEmail('')
        setTimeout(() => setNewsletterStatus('idle'), 5000)
      } else {
        setNewsletterStatus('error')
        setNewsletterMessage(data.message || 'Failed to subscribe. Please try again.')
        setTimeout(() => setNewsletterStatus('idle'), 3000)
      }
    } catch (error) {
      setNewsletterStatus('error')
      setNewsletterMessage('Something went wrong. Please try again later.')
      setTimeout(() => setNewsletterStatus('idle'), 3000)
    }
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
              {user ? (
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
                <div className="hero-stat-num">{stats.products.toLocaleString()}+</div>
                <div className="hero-stat-label">Products</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-num">{stats.countries}+</div>
                <div className="hero-stat-label">Countries</div>
              </div>
              <div className="hero-stat">
                <div className="hero-stat-num">{stats.rating}</div>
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

      {/* Categories Section */}
      <section className="categories-section">
        <div className="container">
          <div className="section-header-fancy">
            <div>
              <h2 className="section-title-lg">Shop by Category</h2>
              <p className="section-subtitle">Explore our vast collection</p>
            </div>
            <Link href="/products" className="btn btn-outline btn-icon">
              See All <ChevronRight size={18} />
            </Link>
          </div>
          <div className="categories-grid">
            {categories.map((cat, index) => {
              const CategoryIcon = getCategoryIcon(cat.name)
              return (
                <Link 
                  key={index} 
                  href={`/products?category=${encodeURIComponent(cat.name)}`}
                  className="category-card"
                >
                  <div className="category-icon">
                    <CategoryIcon size={32} />
                  </div>
                  <h3>{getProductCategoryLabel(cat.name)}</h3>
                  <p>{cat.count} products</p>
                </Link>
              )
            })}
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="products-section">
        <div className="container">
          <div className="section-header-fancy">
            <div>
              <h2 className="section-title-lg">Featured Products</h2>
              <p className="section-subtitle">Hand-picked just for you</p>
            </div>
            <Link href="/products?collection=featured" className="btn btn-outline btn-icon">
              See All <ChevronRight size={18} />
            </Link>
          </div>
          {featuredProducts.length > 0 ? (
            <div className="products-grid-fancy">
              {featuredProducts.map((product) => (
                <Link key={product._id} href={`/products/${product._id}`} className="product-card-fancy">
                  <div className="product-image-wrap">
                    <img src={product.image || 'https://via.placeholder.com/300'} alt={product.name} />
                    <div className="product-badge">Featured</div>
                  </div>
                  <div className="product-info">
                    <span className="product-category">{product.category}</span>
                    <h3 className="product-name">{product.name}</h3>
                    <div className="product-price-row">
                      <div className="flex items-center gap-2">
                        <span className="product-price">${product.price?.toFixed(2)}</span>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <span className="line-through text-gray-400 text-sm">${product.originalPrice.toFixed(2)}</span>
                        )}
                      </div>
                      <div className="product-rating">
                        <Star size={14} fill="#fbbf24" stroke="#fbbf24" />
                        <span>{product.rating?.toFixed(1) || '5.0'}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6b7280' }}>
              <Package size={64} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
              <p style={{ fontSize: '18px', marginBottom: '8px' }}>No featured products yet</p>
            </div>
          )}
        </div>
      </section>

      {/* Trending Products Section */}
      <section className="trending-section">
        <div className="container">
          <div className="section-header-fancy">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp size={28} className="text-primary" />
                <h2 className="section-title-lg">Trending Now</h2>
              </div>
              <p className="section-subtitle">What's hot right now</p>
            </div>
            <Link href="/products?collection=trending" className="btn btn-outline btn-icon">
              See All <ChevronRight size={18} />
            </Link>
          </div>
          {trendingProducts.length > 0 ? (
            <div className="trending-grid">
              {trendingProducts.map((product) => (
                <Link key={product._id} href={`/products/${product._id}`} className="trending-card">
                  <img src={product.image || 'https://via.placeholder.com/300'} alt={product.name} />
                  <div className="trending-info">
                    <h4>{product.name}</h4>
                    <p className="text-gray-500">{product.category}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-lg">${product.price?.toFixed(2)}</span>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <span className="line-through text-gray-400 text-sm">${product.originalPrice.toFixed(2)}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <TrendingUp size={16} className="text-green-500" />
                        <span className="text-sm text-gray-600">{product.views || 0} views</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6b7280' }}>
              <TrendingUp size={64} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
              <p style={{ fontSize: '18px', marginBottom: '8px' }}>No trending products yet</p>
            </div>
          )}
        </div>
      </section>

      {/* Deals Section */}
      <section className="deals-section">
        <div className="container">
          <div className="section-header-fancy">
            <div>
              <div className="flex items-center gap-2">
                <Percent size={28} className="text-red-500" />
                <h2 className="section-title-lg">Hot Deals</h2>
              </div>
              <p className="section-subtitle">Limited time offers</p>
            </div>
            <Link href="/products?collection=deals" className="btn btn-outline btn-icon">
              See All <ChevronRight size={18} />
            </Link>
          </div>
          {dealsProducts.length > 0 ? (
            <div className="products-grid-fancy">
              {dealsProducts.map((product) => (
                <Link key={product._id} href={`/products/${product._id}`} className="product-card-fancy deal-card">
                  <div className="product-image-wrap">
                    <img src={product.image || 'https://via.placeholder.com/300'} alt={product.name} />
                    <div className="product-badge deal-badge">
                      {product.originalPrice && product.originalPrice > product.price ?
                        `-${Math.round((1 - product.price / product.originalPrice) * 100)}%` : 
                        'Sale'}
                    </div>
                  </div>
                  <div className="product-info">
                    <span className="product-category">{product.category}</span>
                    <h3 className="product-name">{product.name}</h3>
                    <div className="product-price-row">
                      <div className="flex items-center gap-2">
                        <span className="product-price">${product.price?.toFixed(2)}</span>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <span className="line-through text-gray-400 text-sm">${product.originalPrice.toFixed(2)}</span>
                        )}
                      </div>
                      <div className="product-rating">
                        <Star size={14} fill="#fbbf24" stroke="#fbbf24" />
                        <span>{product.rating?.toFixed(1) || '5.0'}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6b7280' }}>
              <Percent size={64} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
              <p style={{ fontSize: '18px', marginBottom: '8px' }}>No deals available</p>
            </div>
          )}
        </div>
      </section>

      {/* New Arrivals Section */}
      <section className="new-arrivals-section">
        <div className="container">
          <div className="section-header-fancy">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles size={28} className="text-purple-500" />
                <h2 className="section-title-lg">New Arrivals</h2>
              </div>
              <p className="section-subtitle">Fresh products just added</p>
            </div>
            <Link href="/products?collection=new-arrivals" className="btn btn-outline btn-icon">
              See All <ChevronRight size={18} />
            </Link>
          </div>
          {newArrivals.length > 0 ? (
            <div className="trending-grid">
              {newArrivals.map((product) => (
                <Link key={product._id} href={`/products/${product._id}`} className="trending-card">
                  <img src={product.image || 'https://via.placeholder.com/300'} alt={product.name} />
                  <div className="trending-info">
                    <h4>{product.name}</h4>
                    <p className="text-gray-500">{product.category}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-lg">${product.price?.toFixed(2)}</span>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <span className="line-through text-gray-400 text-sm">${product.originalPrice.toFixed(2)}</span>
                        )}
                      </div>
                      <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">New</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6b7280' }}>
              <Sparkles size={64} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
              <p style={{ fontSize: '18px', marginBottom: '8px' }}>No new arrivals yet</p>
            </div>
          )}
        </div>
      </section>

      {/* Trust Section */}
      <section className="trust-section">
        <div className="container">
          <div className="trust-grid">
            <div className="trust-card">
              <CheckCircle className="trust-icon" size={48} />
              <h3>Verified Products</h3>
              <p>All products are quality-checked before shipping</p>
            </div>
            <div className="trust-card">
              <Clock className="trust-icon" size={48} />
              <h3>24/7 Support</h3>
              <p>Our team is always here to help you</p>
            </div>
            <div className="trust-card">
              <Shield className="trust-icon" size={48} />
              <h3>Secure Checkout</h3>
              <p>Your payment information is always protected</p>
            </div>
            <div className="trust-card">
              <Truck className="trust-icon" size={48} />
              <h3>Free Shipping</h3>
              <p>On orders over $50 worldwide</p>
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="newsletter-section">
        <div className="container">
          <div className="newsletter-card">
            <div className="newsletter-content">
              <Mail size={48} className="newsletter-icon" />
              <h2>Stay Updated</h2>
              <p>Subscribe to get special offers, free giveaways, and once-in-a-lifetime deals.</p>
            </div>
            <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
              <input 
                type="email" 
                placeholder="Enter your email address" 
                className="newsletter-input"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                disabled={newsletterStatus === 'loading'}
                required
              />
              <button 
                type="submit" 
                className="btn btn-primary btn-lg"
                disabled={newsletterStatus === 'loading'}
              >
                {newsletterStatus === 'loading' ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
            {newsletterStatus === 'success' && (
              <div style={{ 
                marginTop: '1rem', 
                padding: '0.75rem 1rem', 
                background: '#10b981', 
                color: 'white', 
                borderRadius: '8px',
                textAlign: 'center'
              }}>
                {newsletterMessage}
              </div>
            )}
            {newsletterStatus === 'error' && (
              <div style={{ 
                marginTop: '1rem', 
                padding: '0.75rem 1rem', 
                background: '#ef4444', 
                color: 'white', 
                borderRadius: '8px',
                textAlign: 'center'
              }}>
                {newsletterMessage}
              </div>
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
              <div className="social-links">
                <a href="#" className="social-link"><Facebook size={20} /></a>
                <a href="#" className="social-link"><Twitter size={20} /></a>
                <a href="#" className="social-link"><Instagram size={20} /></a>
              </div>
            </div>
            <div className="footer-links">
              <h4>Shop</h4>
              <Link href="/products">All Products</Link>
              <Link href="/products?collection=deals">Deals</Link>
              <Link href="/designs">Designs</Link>
              <Link href="/wishlist">Wishlist</Link>
            </div>
            <div className="footer-links">
              <h4>Account</h4>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/checkout">Cart</Link>
              <Link href="/login">Login</Link>
              <Link href="/register">Register</Link>
            </div>
            <div className="footer-links">
              <h4>Support</h4>
              <Link href="/help">Help Center</Link>
              <Link href="/contact">Contact Us</Link>
              <Link href="/faq">FAQs</Link>
              <Link href="/terms">Terms of Service</Link>
            </div>
            <div className="footer-contact">
              <h4>Contact</h4>
              <div className="contact-item">
                <Mail size={16} />
                <span>support@easyshopping.com</span>
              </div>
              <div className="contact-item">
                <Phone size={16} />
                <span>+1 (555) 123-4567</span>
              </div>
              <div className="contact-item">
                <MapPin size={16} />
                <span>Global Marketplace</span>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <div>&copy; 2025 Easy Shopping. All rights reserved.</div>
            <div className="footer-bottom-links">
              <Link href="/terms">Privacy Policy</Link>
              <span>•</span>
              <Link href="/terms">Terms of Service</Link>
              <span>•</span>
              <Link href="/terms">Cookie Policy</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
