'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { 
  ShoppingBag, ArrowLeft, ShoppingCart, Star, Minus, Plus, 
  Heart, Share2, Truck, Shield, RefreshCw, Check, Loader2,
  ChevronRight, Package
} from 'lucide-react'
import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import { useWishlist } from '@/contexts/WishlistContext'

interface Product {
  id: string
  name: string
  description: string
  price: number
  originalPrice?: number
  imageUrl: string
  image: string
  category: string
  isActive: boolean
  inStock: boolean
  stockQuantity: number
  stock: number
  rating?: number
  reviews?: number
  featured?: boolean
}

interface CurrencyInfo {
  userCurrency: string
  rate: number
  symbol: string
}

export default function ProductDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { addItem, getTotalItems } = useCart()
  const { user, logout } = useAuth()
  const { isInWishlist, toggleWishlist, itemCount: wishlistCount } = useWishlist()

  const [product, setProduct] = useState<Product | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [isAddingToCart, setIsAddingToCart] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const [selectedImage, setSelectedImage] = useState(0)
  const [currencyInfo, setCurrencyInfo] = useState<CurrencyInfo>({ userCurrency: 'USD', rate: 1, symbol: '$' })
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([])
  const [isTogglingWishlist, setIsTogglingWishlist] = useState(false)
  const [showShareMenu, setShowShareMenu] = useState(false)

  useEffect(() => {
    if (params.id) {
      loadProduct(params.id as string)
      fetchCurrencyInfo()
    }
  }, [params.id])

  const fetchCurrencyInfo = async () => {
    try {
      const geoResponse = await fetch('https://ipapi.co/json/')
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

  const loadProduct = async (productId: string) => {
    setIsLoading(true)
    setError('')
    try {
      const response = await fetch(`http://localhost:5000/api/products/${productId}`)
      if (response.ok) {
        const data = await response.json()
        setProduct(data.product)
        // Load related products from same category
        loadRelatedProducts(data.product.category, productId)
      } else {
        setError('Product not found')
      }
    } catch (error) {
      console.error('Failed to load product:', error)
      setError('Failed to load product')
    } finally {
      setIsLoading(false)
    }
  }

  const loadRelatedProducts = async (category: string, currentId: string) => {
    try {
      const response = await fetch(`http://localhost:5000/api/products?category=${category}&limit=4`)
      if (response.ok) {
        const data = await response.json()
        setRelatedProducts((data.products || []).filter((p: Product) => p.id !== currentId).slice(0, 4))
      }
    } catch (error) {
      console.error('Failed to load related products:', error)
    }
  }

  const handleAddToCart = async () => {
    if (!product || !product.inStock) return
    
    setIsAddingToCart(true)
    
    // Add to cart
    for (let i = 0; i < quantity; i++) {
      addItem({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.imageUrl || product.image
      })
    }
    
    setIsAddingToCart(false)
    setAddedToCart(true)
    
    // Reset after 2 seconds
    setTimeout(() => setAddedToCart(false), 2000)
  }

  const incrementQuantity = () => {
    if (product && quantity < (product.stockQuantity || product.stock)) {
      setQuantity(q => q + 1)
    }
  }

  const decrementQuantity = () => {
    if (quantity > 1) {
      setQuantity(q => q - 1)
    }
  }

  const handleToggleWishlist = async () => {
    if (!user) {
      router.push('/login')
      return
    }
    if (!product) return
    
    setIsTogglingWishlist(true)
    await toggleWishlist(product.id)
    setIsTogglingWishlist(false)
  }

  const handleShare = async () => {
    if (!product) return
    
    const shareData = {
      title: product.name,
      text: `Check out ${product.name} on Easy Shopping!`,
      url: window.location.href
    }

    try {
      if (navigator.share) {
        await navigator.share(shareData)
      } else {
        // Fallback: copy link to clipboard
        await navigator.clipboard.writeText(window.location.href)
        alert('Link copied to clipboard!')
      }
    } catch (err) {
      // User cancelled or error occurred
      console.log('Share cancelled or failed')
    }
  }

  if (isLoading) {
    return (
      <div className="product-detail-page">
        <div className="product-loading">
          <Loader2 size={40} className="spin" />
          <p>Loading product...</p>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="product-detail-page">
        <div className="product-error">
          <Package size={64} />
          <h2>Product Not Found</h2>
          <p>{error || 'The product you are looking for does not exist.'}</p>
          <Link href="/products" className="btn btn-primary">
            <ArrowLeft size={18} /> Back to Products
          </Link>
        </div>
      </div>
    )
  }

  const stockCount = product.stockQuantity || product.stock || 0
  const isInStock = product.inStock && stockCount > 0

  return (
    <div className="product-detail-page">
      {/* Navigation */}
      <nav className="nav nav-glass">
        <div className="container">
          <div className="nav-inner">
            <Link href="/products" className="back-link">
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
            <div className="nav-links">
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
          </div>
        </div>
      </nav>

      {/* Breadcrumb */}
      <div className="breadcrumb-section">
        <div className="container">
          <nav className="breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={14} />
            <Link href="/products">Products</Link>
            <ChevronRight size={14} />
            <Link href={`/products?category=${product.category}`}>{product.category}</Link>
            <ChevronRight size={14} />
            <span>{product.name}</span>
          </nav>
        </div>
      </div>

      {/* Product Detail */}
      <main className="product-detail-main">
        <div className="container">
          <div className="product-detail-grid">
            {/* Product Image */}
            <div className="product-gallery">
              <div className="product-main-image">
                <img 
                  src={product.imageUrl || product.image} 
                  alt={product.name}
                />
                {product.originalPrice && (
                  <div className="product-sale-badge">
                    {Math.round((1 - product.price / product.originalPrice) * 100)}% OFF
                  </div>
                )}
              </div>
            </div>

            {/* Product Info */}
            <div className="product-info-section">
              <div className="product-category-badge">{product.category}</div>
              <h1 className="product-title">{product.name}</h1>
              
              {/* Rating */}
              <div className="product-rating-section">
                <div className="stars">
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star 
                      key={star} 
                      size={18} 
                      fill={star <= (product.rating || 4.5) ? '#fbbf24' : 'transparent'}
                      stroke="#fbbf24"
                    />
                  ))}
                </div>
                <span className="rating-text">{product.rating?.toFixed(1) || '4.5'}</span>
                <span className="reviews-count">({product.reviews || 0} reviews)</span>
              </div>

              {/* Price */}
              <div className="product-price-section">
                <span className="current-price">{formatLocalPrice(product.price)}</span>
                {product.originalPrice && (
                  <>
                    <span className="original-price">{formatLocalPrice(product.originalPrice)}</span>
                    <span className="discount-badge">
                      Save {formatLocalPrice(product.originalPrice - product.price)}
                    </span>
                  </>
                )}
              </div>

              {/* Currency Info */}
              {currencyInfo.userCurrency !== 'USD' && (
                <div className="currency-note">
                  Prices shown in {currencyInfo.userCurrency}. Original: ${product.price.toFixed(2)} USD
                </div>
              )}

              {/* Description */}
              <div className="product-description">
                <h3>Description</h3>
                <p>{product.description}</p>
              </div>

              {/* Stock Status */}
              <div className="stock-status-section">
                {isInStock ? (
                  <div className="in-stock">
                    <Check size={18} />
                    <span>In Stock</span>
                    <span className="stock-count">({stockCount} available)</span>
                  </div>
                ) : (
                  <div className="out-of-stock">
                    <span>Out of Stock</span>
                  </div>
                )}
              </div>

              {/* Quantity Selector */}
              {isInStock && (
                <div className="quantity-section">
                  <label>Quantity:</label>
                  <div className="quantity-selector">
                    <button 
                      className="qty-btn" 
                      onClick={decrementQuantity}
                      disabled={quantity <= 1}
                      title="Decrease quantity"
                    >
                      <Minus size={18} />
                    </button>
                    <span className="qty-value">{quantity}</span>
                    <button 
                      className="qty-btn" 
                      onClick={incrementQuantity}
                      disabled={quantity >= stockCount}
                      title="Increase quantity"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="product-actions">
                <button 
                  className={`btn btn-primary btn-lg btn-add-cart ${addedToCart ? 'added' : ''}`}
                  onClick={handleAddToCart}
                  disabled={!isInStock || isAddingToCart}
                >
                  {isAddingToCart ? (
                    <><Loader2 size={20} className="spin" /> Adding...</>
                  ) : addedToCart ? (
                    <><Check size={20} /> Added to Cart!</>
                  ) : (
                    <><ShoppingCart size={20} /> Add to Cart</>
                  )}
                </button>
                <button 
                  className={`btn btn-outline btn-icon-only wishlist-detail-btn ${product && isInWishlist(product.id) ? 'active' : ''}`}
                  onClick={handleToggleWishlist}
                  disabled={isTogglingWishlist}
                  title={product && isInWishlist(product.id) ? 'Remove from Wishlist' : 'Add to Wishlist'}
                >
                  {isTogglingWishlist ? (
                    <Loader2 size={20} className="spin" />
                  ) : (
                    <Heart size={20} fill={product && isInWishlist(product.id) ? '#ef4444' : 'none'} />
                  )}
                </button>
                <button 
                  className="btn btn-outline btn-icon-only" 
                  onClick={handleShare}
                  title="Share Product"
                >
                  <Share2 size={20} />
                </button>
              </div>

              {/* Features */}
              <div className="product-features">
                <div className="feature">
                  <Truck size={20} />
                  <div>
                    <strong>Free Shipping</strong>
                    <span>On orders over $50</span>
                  </div>
                </div>
                <div className="feature">
                  <Shield size={20} />
                  <div>
                    <strong>Secure Payment</strong>
                    <span>100% secure checkout</span>
                  </div>
                </div>
                <div className="feature">
                  <RefreshCw size={20} />
                  <div>
                    <strong>Easy Returns</strong>
                    <span>30-day return policy</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <section className="related-products-section">
              <h2>Related Products</h2>
              <div className="related-products-grid">
                {relatedProducts.map(relProduct => (
                  <Link 
                    key={relProduct.id} 
                    href={`/products/${relProduct.id}`}
                    className="related-product-card"
                  >
                    <div className="related-product-image">
                      <img src={relProduct.imageUrl || relProduct.image} alt={relProduct.name} />
                    </div>
                    <div className="related-product-info">
                      <h4>{relProduct.name}</h4>
                      <div className="related-product-price">
                        {formatLocalPrice(relProduct.price)}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="footer-fancy">
        <div className="container">
          <div className="footer-bottom">
            <div>&copy; 2025 Easy Shopping. All rights reserved.</div>
          </div>
        </div>
      </footer>
    </div>
  )
}
