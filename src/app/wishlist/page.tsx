'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { 
  ShoppingBag, ArrowLeft, ShoppingCart, Heart, Trash2, 
  Star, Loader2, Package, X
} from 'lucide-react'
import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import { useWishlist } from '@/contexts/WishlistContext'
import MobileNav from '@/components/MobileNav'

interface CurrencyInfo {
  userCurrency: string
  rate: number
  symbol: string
}

export default function WishlistPage() {
  const router = useRouter()
  const { addItem, getTotalItems } = useCart()
  const { user, logout } = useAuth()
  const { items, itemCount, isLoading, removeFromWishlist, clearWishlist } = useWishlist()
  
  const [currencyInfo, setCurrencyInfo] = useState<CurrencyInfo>({ userCurrency: 'USD', rate: 1, symbol: '$' })
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  useEffect(() => {
    if (!user) {
      router.push('/login')
    }
    fetchCurrencyInfo()
  }, [user, router])

  const fetchCurrencyInfo = async () => {
    try {
      const geoResponse = await fetch('/api/geo/country')
      const geoData = await geoResponse.json()
      const country = geoData.country_code || 'US'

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

  const handleAddToCart = (item: any) => {
    if (item.category?.toLowerCase() === 'clothing') {
      router.push(`/products/${item.productId || item.id}`)
      return
    }
    addItem({
      id: item.productId || item.id,
      name: item.name,
      price: item.price,
      image: item.imageUrl
    })
  }

  const handleRemoveFromWishlist = async (productId: string) => {
    setRemovingId(productId)
    await removeFromWishlist(productId)
    setRemovingId(null)
  }

  const handleClearWishlist = async () => {
    if (confirm('Are you sure you want to clear your entire wishlist?')) {
      await clearWishlist()
    }
  }

  if (!user) {
    return (
      <div className="wishlist-page">
        <div className="wishlist-loading">
          <Loader2 size={40} className="spin" />
          <p>Redirecting to login...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="wishlist-page">
      {/* Mobile Navigation */}
      <MobileNav isOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} user={user} onLogout={logout} />

      {/* Navigation */}
      <nav className="nav nav-glass">
        <div className="container">
          <div className="nav-inner">
            {/* Mobile hamburger */}
            <button className="mobile-menu-btn mobile-only" onClick={() => setMobileNavOpen(true)} aria-label="Open menu">
              <span></span>
              <span></span>
              <span></span>
            </button>
            
            <Link href="/products" className="back-link mobile-hide">
              <ArrowLeft size={20} />
              <span>Back to Products</span>
            </Link>
            <Link href="/" className="brand">
              <div className="brand-icon-wrap">
                <ShoppingBag size={28} />
              </div>
              <div>
                <div className="brand-name">Easy Shopping</div>
              </div>
            </Link>
            
            {/* Mobile nav icons */}
            <div className="mobile-nav-icons mobile-only">
              <Link href="/wishlist" className="wishlist-link active">
                <Heart size={20} fill="#ef4444" />
                {itemCount > 0 && <span className="cart-badge">{itemCount}</span>}
              </Link>
              <Link href="/checkout" className="cart-link">
                <ShoppingCart size={20} />
                {getTotalItems() > 0 && <span className="cart-badge">{getTotalItems()}</span>}
              </Link>
            </div>
            
            <div className="nav-links mobile-hide">
              <Link href="/products" className="nav-link">Products</Link>
              <Link href="/wishlist" className="wishlist-link active">
                <Heart size={20} fill="#ef4444" />
                {itemCount > 0 && <span className="wishlist-badge">{itemCount}</span>}
              </Link>
              <Link href="/checkout" className="cart-link">
                <ShoppingCart size={20} />
                {getTotalItems() > 0 && <span className="cart-badge">{getTotalItems()}</span>}
              </Link>
              <Link href="/dashboard" className="btn btn-primary btn-glow">Profile</Link>
              <button onClick={logout} className="btn btn-outline ml-8">Logout</button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="wishlist-main">
        <div className="container">
          {/* Header */}
          <div className="wishlist-header">
            <div className="wishlist-title-section">
              <Heart size={32} className="wishlist-icon" />
              <div>
                <h1>My Wishlist</h1>
                <p>{itemCount} {itemCount === 1 ? 'item' : 'items'} saved</p>
              </div>
            </div>
            {items.length > 0 && (
              <button 
                className="btn btn-outline btn-danger"
                onClick={handleClearWishlist}
              >
                <Trash2 size={18} />
                Clear All
              </button>
            )}
          </div>

          {/* Wishlist Items */}
          {isLoading ? (
            <div className="wishlist-loading">
              <Loader2 size={40} className="spin" />
              <p>Loading your wishlist...</p>
            </div>
          ) : items.length > 0 ? (
            <div className="wishlist-grid">
              {items.map((item) => (
                <div key={item.id} className="wishlist-card">
                  <button 
                    className="wishlist-remove-btn"
                    onClick={() => handleRemoveFromWishlist(item.productId || item.id)}
                    disabled={removingId === (item.productId || item.id)}
                    title="Remove from wishlist"
                  >
                    {removingId === (item.productId || item.id) ? (
                      <Loader2 size={16} className="spin" />
                    ) : (
                      <X size={16} />
                    )}
                  </button>
                  
                  <Link href={`/products/${item.productId || item.id}`} className="wishlist-image-wrap">
                    <img src={item.imageUrl} alt={item.name} />
                  </Link>
                  
                  <div className="wishlist-item-info">
                    <span className="wishlist-item-category">{item.category}</span>
                    <Link href={`/products/${item.productId || item.id}`}>
                      <h3 className="wishlist-item-name">{item.name}</h3>
                    </Link>
                    
                    <div className="wishlist-item-price-row">
                      <span className="wishlist-item-price">{formatLocalPrice(item.price)}</span>
                      {item.originalPrice && item.originalPrice > item.price && (
                        <span className="wishlist-item-original-price">
                          {formatLocalPrice(item.originalPrice)}
                        </span>
                      )}
                    </div>
                    
                    {item.rating && (
                      <div className="wishlist-item-rating">
                        <Star size={14} fill="#fbbf24" stroke="#fbbf24" />
                        <span>{item.rating.toFixed(1)}</span>
                        {item.reviews && <span className="reviews">({item.reviews})</span>}
                      </div>
                    )}
                    
                    <div className="wishlist-item-stock">
                      {item.inStock ? (
                        <span className="in-stock">In Stock ({item.stockQuantity})</span>
                      ) : (
                        <span className="out-of-stock">Out of Stock</span>
                      )}
                    </div>
                    
                    <button 
                      className="btn btn-primary btn-full"
                      onClick={() => handleAddToCart(item)}
                      disabled={!item.inStock}
                    >
                      <ShoppingCart size={16} />
                      {item.category?.toLowerCase() === 'clothing' ? 'Choose Size' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="wishlist-empty">
              <Heart size={64} />
              <h2>Your wishlist is empty</h2>
              <p>Save items you love by clicking the heart icon on any product.</p>
              <Link href="/products" className="btn btn-primary btn-lg">
                <ShoppingBag size={20} />
                Browse Products
              </Link>
            </div>
          )}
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
