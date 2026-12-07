'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { 
  ShoppingBag, ArrowLeft, ShoppingCart, Star, Minus, Plus, 
  Heart, Share2, Truck, Shield, RefreshCw, Check, Loader2,
  ChevronRight, ChevronLeft, Package, Video
} from 'lucide-react'
import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/contexts/AuthContext'
import { useWishlist } from '@/contexts/WishlistContext'
import { useToast } from '@/contexts/ToastContext'
import MobileNav from '@/components/MobileNav'
import { API_URL } from '@/config/api'
import { getProductCategoryLabel, getProductSubcategoryLabel } from '@/config/productCategories'

interface Product {
  id: string
  name: string
  description: string
  price: number
  originalPrice?: number
  imageUrl: string
  image: string
  images?: string[]
  videos?: string[]
  category: string
  subcategory?: string
  availableSizes?: string[]
  isActive: boolean
  inStock: boolean
  stockQuantity: number
  stock: number
  rating?: number
  reviews?: number
  featured?: boolean
  reviewsList?: any[]
}

interface CurrencyInfo {
  userCurrency: string
  rate: number
  symbol: string
}

export default function ProductDetailPage() {
  const toast = useToast()
  const params = useParams()
  const router = useRouter()
  const { addItem, getTotalItems } = useCart()
  const { user, token, logout } = useAuth()
  const { isInWishlist, toggleWishlist, itemCount: wishlistCount } = useWishlist()

  const [product, setProduct] = useState<Product | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [isAddingToCart, setIsAddingToCart] = useState(false)
  const [addedToCart, setAddedToCart] = useState(false)
  const [selectedImage, setSelectedImage] = useState(0)
  const [selectedSize, setSelectedSize] = useState('')
  const [currencyInfo, setCurrencyInfo] = useState<CurrencyInfo>({ userCurrency: 'USD', rate: 1, symbol: '$' })
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([])
  const [isTogglingWishlist, setIsTogglingWishlist] = useState(false)
  const [showShareMenu, setShowShareMenu] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [showImageModal, setShowImageModal] = useState(false)

  // Add review form and display logic
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [editingReview, setEditingReview] = useState(false);
  const [editRating, setEditRating] = useState(0);
  const [editComment, setEditComment] = useState('');

  useEffect(() => {
    if (params.id) {
      setSelectedImage(0)
      setSelectedSize('')
      loadProduct(params.id as string)
      fetchCurrencyInfo()
    }
  }, [params.id])

  // Fetch reviews after loading product
  useEffect(() => {
    if (product && product.reviewsList) {
      setReviews(product.reviewsList);
    } else if (product && product.id) {
      fetch(`${API_URL}/api/products/${product.id}`)
        .then(res => res.json())
        .then(data => setReviews(data.product.reviewsList || []));
    }
  }, [product]);

  const fetchCurrencyInfo = async () => {
    try {
      const geoResponse = await fetch(`${API_URL}/api/geo/country`)
      const geoData = await geoResponse.json()
      const country = geoData.country_code || 'US'

      const rateResponse = await fetch(`${API_URL}/api/payments/exchange-rates?country=${country}`)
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
      const response = await fetch(`${API_URL}/api/products/${productId}`)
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
      const response = await fetch(`${API_URL}/api/products?category=${category}&limit=4`)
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
    await addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.imageUrl || product.image,
      quantity,
      ...(selectedSize ? { size: selectedSize } : {}),
    })
    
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
        toast.success('Link copied to clipboard!')
      }
    } catch (err) {
      // User cancelled or error occurred
      console.log('Share cancelled or failed')
    }
  }

  const handleReviewSubmit = async (e: any) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');
    setSubmittingReview(true);
    try {
      const res = await fetch(`http://localhost:5000/api/products/${product?.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment })
      });
      const data = await res.json();
      if (res.ok) {
        setReviewSuccess('Review submitted!');
        setReviews([...reviews, data.review]);
        setReviewRating(0);
        setReviewComment('');
      } else {
        setReviewError(data.error || 'Failed to submit review');
      }
    } catch (err) {
      setReviewError('Failed to submit review');
    }
    setSubmittingReview(false);
  };

  const handleEditReview = async (e: any) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');
    setSubmittingReview(true);
    try {
      const res = await fetch(`http://localhost:5000/api/products/${product?.id}/reviews`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ rating: editRating, comment: editComment })
      });
      const data = await res.json();
      if (res.ok) {
        setReviewSuccess('Review updated!');
        setReviews(reviews.map(r => (r.user === user?.id || r.user === (user as any)?._id) ? data.review : r));
        setEditingReview(false);
      } else {
        setReviewError(data.error || 'Failed to update review');
      }
    } catch (err) {
      setReviewError('Failed to update review');
    }
    setSubmittingReview(false);
  };

  const handleDeleteReview = async () => {
    if (!confirm('Are you sure you want to delete your review?')) return;
    setReviewError('');
    setReviewSuccess('');
    try {
      const res = await fetch(`http://localhost:5000/api/products/${product?.id}/reviews`, {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      const data = await res.json();
      if (res.ok) {
        setReviewSuccess('Review deleted!');
        setReviews(reviews.filter(r => r.user !== user?.id && r.user !== (user as any)?._id));
        setEditingReview(false);
      } else {
        setReviewError(data.error || 'Failed to delete review');
      }
    } catch (err) {
      setReviewError('Failed to delete review');
    }
  };

  const startEditingReview = (r: any) => {
    setEditingReview(true);
    setEditRating(r.rating);
    setEditComment(r.comment);
  };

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
  const isClothing = product.category.toLowerCase() === 'clothing'
  const availableSizes = product.availableSizes || []
  const requiresSize = isClothing && availableSizes.length > 0
  const imageSources = Array.from(new Set(
    [product.imageUrl, product.image, ...(product.images || [])].filter(Boolean)
  ))
  const mediaItems = [
    ...imageSources.map(src => ({ src, type: 'image' as const })),
    ...(product.videos || []).map(src => ({ src, type: 'video' as const })),
  ]
  const currentMedia = mediaItems[selectedImage] || mediaItems[0]
  const hasUserReviewed = user && reviews.some(r => r.user === user.id || r.user === (user as any)._id);

  return (
    <div className="product-detail-page">
      {/* Mobile Navigation */}
      <MobileNav isOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

      {/* Navigation */}
      <nav className="nav nav-glass">
        <div className="container">
          <div className="nav-inner">
            <Link href="/products" className="back-link mobile-hide">
              <ArrowLeft size={20} />
              <span>Back to Products</span>
            </Link>
            
            {/* Mobile hamburger */}
            <button className="mobile-menu-btn mobile-only" onClick={() => setMobileNavOpen(true)} aria-label="Open menu">
              <span></span>
              <span></span>
              <span></span>
            </button>
            
            <Link href="/" className="brand">
              <div className="brand-icon-wrap">
                <ShoppingBag size={28} />
              </div>
              <div>
                <div className="brand-name">Easy Shopping</div>
              </div>
            </Link>
            
            {/* Mobile cart/wishlist icons */}
            <div className="mobile-nav-icons mobile-only">
              <Link href="/wishlist" className="wishlist-link">
                <Heart size={20} />
                {wishlistCount > 0 && <span className="cart-badge">{wishlistCount}</span>}
              </Link>
              <Link href="/checkout" className="cart-link">
                <ShoppingCart size={20} />
                {getTotalItems() > 0 && <span className="cart-badge">{getTotalItems()}</span>}
              </Link>
            </div>
            
            <div className="nav-links mobile-hide">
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
              <div
                className="product-main-image"
                onClick={() => currentMedia?.type === 'image' && setShowImageModal(true)}
                style={{ cursor: currentMedia?.type === 'image' ? 'zoom-in' : 'default' }}
              >
                {currentMedia?.type === 'video' ? (
                  <video src={currentMedia.src} controls playsInline />
                ) : (
                  <img src={currentMedia?.src || product.imageUrl || product.image} alt={product.name} />
                )}
                {product.originalPrice && product.originalPrice > product.price && (
                  <div className="product-sale-badge">
                    {Math.round((1 - product.price / product.originalPrice) * 100)}% OFF
                  </div>
                )}
                {mediaItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="product-gallery-arrow previous"
                      aria-label="Previous product media"
                      onClick={(event) => {
                        event.stopPropagation()
                        setSelectedImage(index => (index - 1 + mediaItems.length) % mediaItems.length)
                      }}
                    >
                      <ChevronLeft size={24} />
                    </button>
                    <button
                      type="button"
                      className="product-gallery-arrow next"
                      aria-label="Next product media"
                      onClick={(event) => {
                        event.stopPropagation()
                        setSelectedImage(index => (index + 1) % mediaItems.length)
                      }}
                    >
                      <ChevronRight size={24} />
                    </button>
                    <span className="product-gallery-count">{selectedImage + 1} / {mediaItems.length}</span>
                  </>
                )}
              </div>
              {mediaItems.length > 1 && (
                <div className="product-media-thumbnails" aria-label="Product photos and videos">
                  {mediaItems.map((media, index) => (
                    <button
                      type="button"
                      key={`${media.type}-${media.src}-${index}`}
                      className={`product-media-thumbnail ${selectedImage === index ? 'active' : ''}`}
                      onClick={() => setSelectedImage(index)}
                      aria-label={`${media.type === 'video' ? 'Video' : 'Image'} ${index + 1}`}
                    >
                      {media.type === 'video'
                        ? <Video size={24} />
                        : <img src={media.src} alt={`${product.name} ${index + 1}`} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="product-info-section">
              <div className="product-category-badge">
                {getProductCategoryLabel(product.category)}
                {product.subcategory ? ` · ${getProductSubcategoryLabel(product.category, product.subcategory)}` : ''}
              </div>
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
                {product.originalPrice && product.originalPrice > product.price && (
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

              {isClothing && availableSizes.length > 0 && (
                <div className="product-size-section">
                  <label htmlFor="product-size">Available sizes</label>
                  <select
                    id="product-size"
                    value={selectedSize}
                    onChange={event => setSelectedSize(event.target.value)}
                    required
                  >
                    <option value="">Choose a size</option>
                    {availableSizes.map(size => <option key={size} value={size}>{size}</option>)}
                  </select>
                </div>
              )}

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
                  disabled={!isInStock || isAddingToCart || (requiresSize && !selectedSize)}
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

          {/* Reviews Section */}
          <div className="product-reviews-section">
            <h3>Customer Reviews</h3>
            {reviews.length === 0 && <p className="review-empty">No reviews yet.</p>}
            {reviews.length > 0 && (
              <ul className="reviews-list">
                {reviews.map((r, i) => {
                  const isOwnReview = user && (r.user === user.id || r.user === (user as any)._id);
                  return (
                    <li key={i} className="review-item">
                      <div className="review-header">
                        <span className="review-name">{r.name}</span>
                        <span className="review-rating">
                          {[1,2,3,4,5].map(star => (
                            <Star key={star} size={14} fill={star <= r.rating ? '#fbbf24' : 'none'} stroke="#fbbf24" />
                          ))}
                        </span>
                        <span className="review-date">{new Date(r.createdAt).toLocaleDateString()}</span>
                        {isOwnReview && !editingReview && (
                          <span className="review-actions">
                            <button type="button" className="btn btn-small" onClick={() => startEditingReview(r)}>Edit</button>
                            <button type="button" className="btn btn-small btn-danger" onClick={handleDeleteReview}>Delete</button>
                          </span>
                        )}
                      </div>
                      {isOwnReview && editingReview ? (
                        <form className="review-form review-edit-form" onSubmit={handleEditReview}>
                          <div className="form-group">
                            <label htmlFor="edit-rating">Rating:</label>
                            <span className="star-input">
                              {[1,2,3,4,5].map(star => (
                                <span key={star} className="star-btn" onClick={() => setEditRating(star)}>
                                  <Star size={20} fill={star <= editRating ? '#fbbf24' : 'none'} stroke="#fbbf24" />
                                </span>
                              ))}
                            </span>
                          </div>
                          <div className="form-group">
                            <label htmlFor="edit-comment">Comment:</label>
                            <textarea id="edit-comment" value={editComment} onChange={e => setEditComment(e.target.value)} required minLength={5} maxLength={500} placeholder="Update your review..." />
                          </div>
                          {reviewError && <div className="form-error">{reviewError}</div>}
                          {reviewSuccess && <div className="form-success">{reviewSuccess}</div>}
                          <div className="review-form-actions">
                            <button className="btn btn-primary" type="submit" disabled={submittingReview || !editRating || !editComment.trim()}>
                              {submittingReview ? 'Saving...' : 'Save Changes'}
                            </button>
                            <button type="button" className="btn btn-secondary" onClick={() => setEditingReview(false)}>Cancel</button>
                          </div>
                        </form>
                      ) : (
                        <div className="review-comment">{r.comment}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {user && !hasUserReviewed && (
              <form className="review-form" onSubmit={handleReviewSubmit}>
                <div className="form-group">
                  <label htmlFor="review-rating">Rating:</label>
                  <span className="star-input">
                    {[1,2,3,4,5].map(star => (
                      <span key={star} className="star-btn" onClick={() => setReviewRating(star)}>
                        <Star size={20} fill={star <= reviewRating ? '#fbbf24' : 'none'} stroke="#fbbf24" />
                      </span>
                    ))}
                  </span>
                </div>
                <div className="form-group">
                  <label htmlFor="review-comment">Comment:</label>
                  <textarea id="review-comment" value={reviewComment} onChange={e => setReviewComment(e.target.value)} required minLength={5} maxLength={500} placeholder="Write your review..." />
                </div>
                {reviewError && <div className="form-error">{reviewError}</div>}
                {reviewSuccess && <div className="form-success">{reviewSuccess}</div>}
                <button className="btn btn-primary" type="submit" disabled={submittingReview || !reviewRating || !reviewComment.trim()}>
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
            {user && hasUserReviewed && !editingReview && <div className="review-info">You have already reviewed this product.</div>}
            {!user && <div className="review-info">Please log in to leave a review.</div>}
          </div>
        </div>
      </main>

      {/* Image Modal */}
      {showImageModal && product && (
        <div className="image-modal" onClick={() => setShowImageModal(false)}>
          <button className="image-modal-close" onClick={() => setShowImageModal(false)}>
            ×
          </button>
          <div className="image-modal-content" onClick={(e) => e.stopPropagation()}>
            {currentMedia?.type === 'video'
              ? <video src={currentMedia.src} controls autoPlay playsInline />
              : <img src={currentMedia?.src || product.imageUrl || product.image} alt={product.name} />}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="footer-fancy">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-brand">
              <div className="brand">
                <div className="brand-icon-wrap">
                  <ShoppingBag size={24} />
                </div>
                <div>
                  <div className="brand-name">Easy Shopping</div>
                </div>
              </div>
              <p>Your trusted global marketplace for quality products at unbeatable prices. Shop with confidence and enjoy fast, secure delivery worldwide.</p>
            </div>
            
            <div className="footer-links">
              <h4>Quick Links</h4>
              <Link href="/products">All Products</Link>
              <Link href="/deals">Hot Deals</Link>
              <Link href="/about">About Us</Link>
              <Link href="/contact">Contact</Link>
            </div>
            
            <div className="footer-links">
              <h4>Customer Service</h4>
              <Link href="/help">Help Center</Link>
              <Link href="/faq">FAQ</Link>
              <Link href="/terms">Terms of Service</Link>
              <Link href="/privacy">Privacy Policy</Link>
            </div>
          </div>
          
          <div className="footer-bottom">
            <div>&copy; 2025 Easy Shopping. All rights reserved.</div>
            <div className="footer-social">
              <span>Follow us:</span>
              <a href="#" aria-label="Facebook">Facebook</a>
              <a href="#" aria-label="Twitter">Twitter</a>
              <a href="#" aria-label="Instagram">Instagram</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
