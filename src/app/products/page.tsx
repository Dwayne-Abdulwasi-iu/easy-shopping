'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ShoppingBag, ArrowLeft, ExternalLink, Search, Star, ShoppingCart, Sparkles, Heart, Filter } from 'lucide-react'
import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import { useWishlist } from '@/contexts/WishlistContext'
import MobileNav from '@/components/MobileNav'
import { getProductCategoryLabel, getProductCategoryValue, getProductFilterValue, getProductSubcategoryLabel, PRODUCT_CATEGORIES } from '@/config/productCategories'

interface Product {
  id: string
  name: string
  description: string
  price: number
  originalPrice?: number
  imageUrl: string
  category: string
  subcategory?: string
  availableSizes?: string[]
  isActive: boolean
  inStock: boolean
  stockQuantity: number
  marketplaceLink?: string
  marketplaceName?: 'temu' | 'aliexpress' | 'other'
}

interface CurrencyInfo {
  userCurrency: string
  rate: number
  symbol: string
}

function ProductsContent() {
  const { addItem, getTotalItems } = useCart()
  const { user, logout } = useAuth()
  const { isInWishlist, toggleWishlist, itemCount: wishlistCount } = useWishlist()
  const searchParams = useSearchParams()

  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [currencyInfo, setCurrencyInfo] = useState<CurrencyInfo>({ userCurrency: 'USD', rate: 1, symbol: '$' })

  const [showMobileFilters, setShowMobileFilters] = useState(false)

  const categories = Array.from(new Set([
    ...PRODUCT_CATEGORIES.map(category => category.value),
    ...products.map(product => product.subcategory || '').filter(Boolean)
  ]))

  useEffect(() => {
    loadProducts()
    fetchCurrencyInfo()
  }, [])

  // Set category from URL params
  useEffect(() => {
    const categoryParam = searchParams.get('category')
    if (categoryParam) {
      setSelectedCategory(getProductFilterValue(categoryParam))
    }
  }, [searchParams])

  const fetchCurrencyInfo = async () => {
    try {
      // Get user's country from backend geo proxy
      const geoResponse = await fetch('/api/geo/country')
      const geoData = await geoResponse.json()
      const country = geoData.country_code || 'US'

      // Get exchange rate for user's country
      const rateResponse = await fetch(`/api/payments/exchange-rates?country=${country}`)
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

  const loadProducts = async () => {
    try {
      const response = await fetch('/api/products')
      if (response.ok) {
        const data = await response.json()
        setProducts(data.products || [])
      }
    } catch (error) {
      console.error('Failed to load products:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddToCart = (product: Product) => {
    if (product.category.toLowerCase() === 'clothing' && product.availableSizes?.length) {
      window.location.href = `/products/${product.id}`
      return
    }
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.imageUrl
    })
  }

  const handleToggleWishlist = async (productId: string) => {
    if (!user) {
      // Redirect to login if not authenticated
      window.location.href = '/login'
      return
    }
    await toggleWishlist(productId)
  }

  const openMarketplaceLink = (product: Product) => {
    if (product.marketplaceLink) {
      window.open(product.marketplaceLink, '_blank')
    }
  }

  const filteredProducts = products.filter(product => {
    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      product.description.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = selectedCategory === 'all' ||
      getProductCategoryValue(product.category) === selectedCategory.toLowerCase() ||
      product.subcategory?.toLowerCase() === selectedCategory.toLowerCase()
    return matchesSearch && matchesCategory
  })

  if (isLoading) {
    return (
      <div className="products-page">
        <div className="products-loading">
          <div className="spinner-fancy"></div>
          <p>Loading products...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="products-page">
      {/* Navigation */}
      <nav className="nav nav-glass">
        <div className="container">
          <div className="nav-inner">
            <Link href="/" className="back-link">
              <ArrowLeft size={20} />
              <span className="back-text">Back</span>
            </Link>
            <div className="brand">
              <div className="brand-icon-wrap">
                <ShoppingBag size={28} />
              </div>
              <div className="brand-text-mobile">
                <div className="brand-name">Easy Shopping</div>
                <div className="tag">Products</div>
              </div>
            </div>
            
            {/* Desktop Navigation */}
            <div className="nav-links desktop-nav">
              <Link href="/wishlist" className="wishlist-link">
                <Heart size={20} />
                {wishlistCount > 0 && <span className="wishlist-badge">{wishlistCount}</span>}
              </Link>
              <Link href="/checkout" className="cart-link">
                <ShoppingCart size={20} />
                {getTotalItems() > 0 && <span className="cart-badge">{getTotalItems()}</span>}
              </Link>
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

            {/* Mobile Icons */}
            <div className="mobile-nav-icons">
              <Link href="/wishlist" className="wishlist-link">
                <Heart size={20} />
                {wishlistCount > 0 && <span className="wishlist-badge">{wishlistCount}</span>}
              </Link>
              <Link href="/checkout" className="cart-link">
                <ShoppingCart size={20} />
                {getTotalItems() > 0 && <span className="cart-badge">{getTotalItems()}</span>}
              </Link>
              <MobileNav user={user} onLogout={logout} />
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Banner */}
      <section className="products-hero">
        <div className="hero-bg-shapes">
          <div className="hero-blob hero-blob-1"></div>
          <div className="hero-blob hero-blob-2"></div>
        </div>
        <div className="container">
          <div className="products-hero-content">
            <div className="hero-badge">
              <Sparkles size={16} /> <span>Premium Collection</span>
            </div>
            <h1 className="products-hero-title">Our <span className="gradient-text">Products</span></h1>
            <p className="products-hero-subtitle">Discover amazing deals from top marketplaces worldwide</p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="products-main-section">
        <div className="container">
          {/* Mobile Filter Toggle */}
          <button 
            className="mobile-filter-toggle"
            onClick={() => setShowMobileFilters(!showMobileFilters)}
          >
            <Filter size={18} />
            <span>Filter by Category</span>
          </button>

          {/* Mobile Categories */}
          {showMobileFilters && (
            <div className="mobile-categories">
              <button
                className={`mobile-category-btn ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => { setSelectedCategory('all'); setShowMobileFilters(false); }}
              >
                All
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  className={`mobile-category-btn ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => { setSelectedCategory(cat); setShowMobileFilters(false); }}
                >
                  {getProductCategoryLabel(cat)}
                </button>
              ))}
            </div>
          )}

          <div className="products-layout-fancy">
            {/* Sidebar */}
            <aside className="products-sidebar">
              <div className="sidebar-card">
                <h3 className="sidebar-title">Categories</h3>
                <ul className="categories-list-fancy">
                  <li>
                    <button
                      className={`category-btn-fancy ${selectedCategory === 'all' ? 'active' : ''}`}
                      onClick={() => setSelectedCategory('all')}
                    >
                      All Products
                    </button>
                  </li>
                  {categories.map(cat => (
                    <li key={cat}>
                      <button
                        className={`category-btn-fancy ${selectedCategory === cat ? 'active' : ''}`}
                        onClick={() => setSelectedCategory(cat)}
                      >
                        {getProductCategoryLabel(cat)}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>

            {/* Products Grid */}
            <section className="products-content">
              {/* Search Bar */}
              <div className="search-bar-fancy">
                <Search size={20} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search products..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="search-input-fancy"
                />
              </div>

              {/* Results Count */}
              <div className="results-count">
                Showing <span>{filteredProducts.length}</span> products
              </div>

              {filteredProducts.length > 0 ? (
                <div className="products-grid-fancy">
                  {filteredProducts.map((product) => (
                    <div key={product.id} className="product-card-fancy">
                      <Link href={`/products/${product.id}`} className="product-image-wrap">
                        <img src={product.imageUrl} alt={product.name} />
                        <div className="product-overlay">
                          <span className="view-details-btn">View Details</span>
                        </div>
                        {product.originalPrice && product.originalPrice > product.price && (
                          <div className="product-sale-badge">Sale</div>
                        )}
                      </Link>
                      <button 
                        className={`wishlist-btn ${isInWishlist(product.id) ? 'active' : ''}`}
                        onClick={() => handleToggleWishlist(product.id)}
                        title={isInWishlist(product.id) ? 'Remove from wishlist' : 'Add to wishlist'}
                      >
                        <Heart size={20} fill={isInWishlist(product.id) ? '#ef4444' : 'none'} />
                      </button>
                      <div className="product-info">
                        <span className="product-category">
                          {product.subcategory
                            ? getProductSubcategoryLabel(product.category, product.subcategory)
                            : getProductCategoryLabel(product.category)}
                        </span>
                        <Link href={`/products/${product.id}`} className="product-name-link">
                          <h3 className="product-name">{product.name}</h3>
                        </Link>
                        <p className="product-desc">{product.description}</p>
                        <div className="product-price-row">
                          <div className="price-group">
                            <span className="product-price">{formatLocalPrice(product.price)}</span>
                            {product.originalPrice && product.originalPrice > product.price && (
                              <span className="product-original-price">{formatLocalPrice(product.originalPrice)}</span>
                            )}
                          </div>
                          <div className="product-rating">
                            <Star size={14} fill="#fbbf24" stroke="#fbbf24" />
                            <span>4.9</span>
                          </div>
                        </div>
                        <div className="product-stock">
                          <span className={product.inStock ? 'in-stock' : 'out-stock'}>
                            {product.inStock ? `${product.stockQuantity} in stock` : 'Out of stock'}
                          </span>
                        </div>
                        <div className="product-actions-fancy">
                          <button 
                            className="btn btn-primary btn-full"
                            onClick={() => handleAddToCart(product)}
                            disabled={!product.inStock}
                          >
                            <ShoppingCart size={16} /> {product.category.toLowerCase() === 'clothing' && product.availableSizes?.length ? 'Choose Size' : 'Add to Cart'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state-fancy">
                  <ShoppingBag size={64} />
                  <h3>No products found</h3>
                  <p>Try adjusting your search or filter options.</p>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="footer-fancy">
        <div className="container">
          <div className="footer-bottom">
            <div>&copy; 2025 Easy Shopping. All rights reserved.</div>
            <div>Global marketplace with regional restrictions.</div>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default function ProductsPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div>Loading...</div>
      </div>
    }>
      <ProductsContent />
    </Suspense>
  )
}
