'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { useCart } from '@/contexts/CartContext'
import { useWishlist } from '@/contexts/WishlistContext'
import { useToast } from '@/contexts/ToastContext'
import { API_URL } from '@/config/api'
import { COUNTRIES } from '@/utils/countries'
import {
  User, ShoppingBag, Package, Heart, MapPin, Settings, LogOut,
  ChevronRight, Edit2, Camera, Eye, EyeOff, Check, X, Loader2,
  Clock, Truck, CheckCircle, XCircle, CreditCard, Bell, Shield,
  Plus, Trash2, Star, ArrowLeft, RefreshCw, ShoppingCart,
  ZoomIn, ZoomOut, RotateCw, Move
} from 'lucide-react'

interface Order {
  id: string
  total: number
  totalAmount: number
  currency: string
  currencySymbol: string
  status: string
  paymentStatus: string
  paymentMethod: string
  items: Array<{
    productId: string
    productName: string
    quantity: number
    price: number
    unitPrice: number
    image?: string
  }>
  shippingAddress: {
    street: string
    city: string
    state: string
    country: string
    zipCode: string
  }
  createdAt: string
}

interface Address {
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

export default function DashboardPage() {
  const toast = useToast()
  const router = useRouter()
  const { user, logout, isLoading: authLoading } = useAuth()
  const { items: cartItems } = useCart()
  const { items: wishlistItems, itemCount: wishlistCount, removeFromWishlist } = useWishlist()
  
  const [activeTab, setActiveTab] = useState('overview')
  const [orders, setOrders] = useState<Order[]>([])
  const [addresses, setAddresses] = useState<Address[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  
  // Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [profileForm, setProfileForm] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    country: ''
  })
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  
  // Password change state
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  })
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  
  // Address form state
  const [isAddingAddress, setIsAddingAddress] = useState(false)
  const [editingAddress, setEditingAddress] = useState<Address | null>(null)
  const [addressForm, setAddressForm] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    country: '',
    postalCode: '',
    isDefault: false
  })

  // Notification settings
  const [notifications, setNotifications] = useState({
    orderUpdates: true,
    promotions: false,
    newsletter: true
  })

  // Profile image state
  const [profileImage, setProfileImage] = useState<string>('')
  const [isUploadingImage, setIsUploadingImage] = useState(false)
  const [showImageModal, setShowImageModal] = useState(false)
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false)
  
  // Image editor state
  const [showImageEditor, setShowImageEditor] = useState(false)
  const [editorImage, setEditorImage] = useState<string>('')
  const [editorFile, setEditorFile] = useState<File | null>(null)
  const [imageScale, setImageScale] = useState(1)
  const [imageRotation, setImageRotation] = useState(0)
  const [imagePosition, setImagePosition] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const editorImageRef = useRef<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
    // Redirect admins to admin dashboard
    if (!authLoading && user && user.role === 'admin') {
      router.push('/admin/dashboard')
    }
  }, [user, authLoading, router])

  // Helper to get full name
  const getUserName = () => {
    if (user?.name) return user.name
    return `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'User'
  }

  useEffect(() => {
    if (user) {
      fetchOrders()
      loadAddresses()
      const fullName = getUserName()
      const nameParts = fullName.split(' ')
      setProfileForm({
        firstName: user?.firstName || nameParts[0] || '',
        lastName: user?.lastName || nameParts.slice(1).join(' ') || '',
        phone: '',
        country: user.country || ''
      })
      // Load profile image from user data
      if (user.profileImage) {
        setProfileImage(user.profileImage)
      }
      
      // Check for tab query parameter
      const urlParams = new URLSearchParams(window.location.search)
      const tab = urlParams.get('tab')
      if (tab && ['overview', 'orders', 'addresses', 'wishlist', 'settings'].includes(tab)) {
        setActiveTab(tab)
      }
    }
  }, [user])

  const fetchOrders = async () => {
    setIsLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/orders', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      if (res.ok) {
        const data = await res.json()
        setOrders(data.orders || [])
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadAddresses = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/addresses`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      const data = await res.json()
      setAddresses(data.addresses || [])
    } catch (error) {
      console.error('Failed to load addresses:', error)
    }
  }

  const saveAddress = async (addressData: Partial<Address>, isEdit: boolean = false) => {
    try {
      const token = localStorage.getItem('token')
      const url = isEdit && editingAddress 
        ? `${API_URL}/api/addresses/${editingAddress._id}`
        : `${API_URL}/api/addresses`
      
      const method = isEdit ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(addressData)
      })

      if (res.ok) {
        await loadAddresses()
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to save address:', error)
      return false
    }
  }

  const deleteAddress = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      await fetch(`${API_URL}/api/addresses/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      await loadAddresses()
    } catch (error) {
      console.error('Failed to delete address:', error)
    }
  }

  const setDefaultAddress = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      await fetch(`${API_URL}/api/addresses/${id}/default`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      await loadAddresses()
    } catch (error) {
      console.error('Failed to set default address:', error)
    }
  }

  const handleSaveProfile = async () => {
    setIsSavingProfile(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          name: `${profileForm.firstName} ${profileForm.lastName}`.trim(),
          phone: profileForm.phone,
          country: profileForm.country
        })
      })
      
      if (res.ok) {
        setIsEditingProfile(false)
        window.location.reload()
      }
    } catch (error) {
      console.error('Failed to update profile:', error)
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleChangePassword = async () => {
    setPasswordError('')
    setPasswordSuccess('')
    
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match')
      return
    }
    
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters')
      return
    }

    setIsChangingPassword(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/users/change-password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword
        })
      })
      
      const data = await res.json()
      
      if (res.ok) {
        setPasswordSuccess('Password changed successfully!')
        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      } else {
        setPasswordError(data.error || 'Failed to change password')
      }
    } catch (error) {
      setPasswordError('Network error. Please try again.')
    } finally {
      setIsChangingPassword(false)
    }
  }

  // Handle file selection - open editor instead of direct upload
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      toast.warning('Please upload an image file (JPEG, PNG, GIF, or WebP)')
      return
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.warning('Image size must be less than 5MB')
      return
    }

    // Read file and open editor
    const reader = new FileReader()
    reader.onload = (event) => {
      const img = new Image()
      img.onload = () => {
        editorImageRef.current = img
        setEditorImage(event.target?.result as string)
        setEditorFile(file)
        setImageScale(1)
        setImageRotation(0)
        setImagePosition({ x: 0, y: 0 })
        setShowImageEditor(true)
      }
      img.src = event.target?.result as string
    }
    reader.readAsDataURL(file)
    
    // Reset input value so same file can be selected again
    e.target.value = ''
  }

  // Image editor drag handlers
  const handleEditorMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setDragStart({ x: e.clientX - imagePosition.x, y: e.clientY - imagePosition.y })
  }

  const handleEditorMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return
    setImagePosition({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    })
  }, [isDragging, dragStart])

  const handleEditorMouseUp = () => {
    setIsDragging(false)
  }

  // Generate cropped image and upload
  const handleSaveEditedImage = async () => {
    if (!canvasRef.current || !editorImageRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const outputSize = 400 // Final image size
    canvas.width = outputSize
    canvas.height = outputSize

    const img = editorImageRef.current
    
    // Clear canvas
    ctx.clearRect(0, 0, outputSize, outputSize)
    
    // Save context state
    ctx.save()
    
    // Move to center
    ctx.translate(outputSize / 2, outputSize / 2)
    
    // Apply rotation
    ctx.rotate((imageRotation * Math.PI) / 180)
    
    // Calculate scaled dimensions
    const scale = imageScale
    const aspectRatio = img.width / img.height
    let drawWidth, drawHeight
    
    if (aspectRatio > 1) {
      drawHeight = outputSize * scale
      drawWidth = drawHeight * aspectRatio
    } else {
      drawWidth = outputSize * scale
      drawHeight = drawWidth / aspectRatio
    }
    
    // Apply position offset (scaled to output size)
    const offsetX = (imagePosition.x / 300) * outputSize
    const offsetY = (imagePosition.y / 300) * outputSize
    
    // Draw image centered with offset
    ctx.drawImage(
      img,
      -drawWidth / 2 + offsetX,
      -drawHeight / 2 + offsetY,
      drawWidth,
      drawHeight
    )
    
    // Restore context
    ctx.restore()

    // Convert canvas to blob
    canvas.toBlob(async (blob) => {
      if (!blob) return

      setIsUploadingImage(true)
      setShowImageEditor(false)

      try {
        const token = localStorage.getItem('token')
        const formData = new FormData()
        formData.append('profileImage', blob, 'profile.jpg')

        const res = await fetch('/api/users/profile/image', {
          method: 'POST',
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: formData
        })

        const data = await res.json()

        if (res.ok) {
          setProfileImage(data.profileImage)
          const userStr = localStorage.getItem('user')
          if (userStr) {
            const userData = JSON.parse(userStr)
            userData.profileImage = data.profileImage
            localStorage.setItem('user', JSON.stringify(userData))
          }
        } else {
          toast.error(data.error || 'Failed to upload image')
        }
      } catch (error) {
        console.error('Failed to upload image:', error)
        toast.error('Network error. Please try again.')
      } finally {
        setIsUploadingImage(false)
      }
    }, 'image/jpeg', 0.9)
  }

  const closeImageEditor = () => {
    setShowImageEditor(false)
    setEditorImage('')
    setEditorFile(null)
  }

  // Handle profile image removal
  const handleRemoveImage = async () => {
    setShowRemoveConfirm(false)
    setIsUploadingImage(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('/api/users/profile/image', {
        method: 'DELETE',
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      })

      if (res.ok) {
        setProfileImage('')
        // Update user in localStorage
        const userStr = localStorage.getItem('user')
        if (userStr) {
          const userData = JSON.parse(userStr)
          userData.profileImage = ''
          localStorage.setItem('user', JSON.stringify(userData))
        }
      } else {
        const data = await res.json()
        toast.error(data.error || 'Failed to remove image')
      }
    } catch (error) {
      console.error('Failed to remove image:', error)
      toast.error('Network error. Please try again.')
    } finally {
      setIsUploadingImage(false)
    }
  }

  const handleSaveAddress = async () => {
    const success = await saveAddress(addressForm, !!editingAddress)
    
    if (success) {
      setIsAddingAddress(false)
      setEditingAddress(null)
      setAddressForm({
        fullName: '', phone: '', address: '', city: '', state: '',
        country: '', postalCode: '', isDefault: false
      })
    }
  }

  const handleDeleteAddress = async (id: string) => {
    if (confirm('Are you sure you want to delete this address?')) {
      await deleteAddress(id)
    }
  }

  const handleSetDefaultAddress = async (id: string) => {
    await setDefaultAddress(id)
  }

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending': return <Clock size={16} />
      case 'processing': return <RefreshCw size={16} />
      case 'shipped': return <Truck size={16} />
      case 'delivered': return <CheckCircle size={16} />
      case 'cancelled': return <XCircle size={16} />
      default: return <Package size={16} />
    }
  }

  const getStatusClass = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending': return 'status-pending'
      case 'processing': return 'status-processing'
      case 'shipped': return 'status-shipped'
      case 'delivered': return 'status-delivered'
      case 'cancelled': return 'status-cancelled'
      default: return 'status-default'
    }
  }

  const handleLogout = () => {
    logout()
    router.push('/')
  }

  if (authLoading || !user) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-loading">
          <Loader2 size={40} className="spin" />
          <p>Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  const displayName = getUserName()
  const nameParts = displayName.split(' ')
  const initials = nameParts.map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) || 'U'

  return (
    <div className="dashboard-page">
      {/* Header */}
      <header className="dashboard-header">
        <div className="container">
          <div className="header-inner">
            <Link href="/" className="back-btn">
              <ArrowLeft size={20} />
              <span>Back to Shop</span>
            </Link>
            <Link href="/" className="dashboard-logo">
              <ShoppingBag size={24} />
              <span>Easy Shopping</span>
            </Link>
            <div className="header-actions">
              <Link href="/checkout" className="cart-btn">
                <ShoppingBag size={20} />
                {cartItems.length > 0 && <span className="cart-count">{cartItems.length}</span>}
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="dashboard-container">
        {/* Sidebar */}
        <aside className="dashboard-sidebar">
          <div className="user-profile-card">
            <div className="avatar-section">
              <div 
                className={`avatar-large ${profileImage ? 'clickable' : ''}`}
                onClick={() => profileImage && setShowImageModal(true)}
                title={profileImage ? 'Click to view full image' : ''}
              >
                {profileImage ? (
                  <img 
                    src={`${profileImage}`} 
                    alt={displayName}
                    className="avatar-image"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>
              <label className="avatar-edit-btn" title="Change profile photo">
                <Camera size={14} />
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                  onChange={handleFileSelect}
                  style={{ display: 'none' }}
                  disabled={isUploadingImage}
                />
              </label>
              {isUploadingImage && (
                <div className="avatar-loading">
                  <Loader2 size={20} className="spin" />
                </div>
              )}
            </div>
            <h3 className="user-name">{displayName}</h3>
            <p className="user-email">{user.email}</p>
            <span className="user-badge">{user.role}</span>
            {profileImage && (
              <button 
                className="remove-avatar-btn"
                onClick={() => setShowRemoveConfirm(true)}
                disabled={isUploadingImage}
              >
                <Trash2 size={12} />
                Remove Photo
              </button>
            )}
          </div>

          <nav className="dashboard-nav">
            <button 
              className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <User size={18} />
              <span>Overview</span>
              <ChevronRight size={16} className="nav-arrow" />
            </button>
            <button 
              className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              <Package size={18} />
              <span>My Orders</span>
              <span className="nav-badge">{orders.length}</span>
              <ChevronRight size={16} className="nav-arrow" />
            </button>
            <button 
              className={`nav-item ${activeTab === 'addresses' ? 'active' : ''}`}
              onClick={() => setActiveTab('addresses')}
            >
              <MapPin size={18} />
              <span>Addresses</span>
              <ChevronRight size={16} className="nav-arrow" />
            </button>
            <button 
              className={`nav-item ${activeTab === 'wishlist' ? 'active' : ''}`}
              onClick={() => setActiveTab('wishlist')}
            >
              <Heart size={18} />
              <span>Wishlist</span>
              {wishlistCount > 0 && <span className="nav-badge">{wishlistCount}</span>}
              <ChevronRight size={16} className="nav-arrow" />
            </button>
            <button 
              className={`nav-item ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <Settings size={18} />
              <span>Settings</span>
              <ChevronRight size={16} className="nav-arrow" />
            </button>
            <button className="nav-item logout" onClick={handleLogout}>
              <LogOut size={18} />
              <span>Logout</span>
            </button>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="dashboard-main">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="dashboard-content">
              <h1 className="content-title">Welcome back, {nameParts[0]}! 👋</h1>
              <p className="content-subtitle">Here's what's happening with your account</p>

              {/* Quick Stats */}
              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon icon-purple">
                    <Package size={24} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{orders.length}</span>
                    <span className="stat-label">Total Orders</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon icon-yellow">
                    <Clock size={24} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{orders.filter(o => o.status === 'pending').length}</span>
                    <span className="stat-label">Pending</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon icon-green">
                    <CheckCircle size={24} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{orders.filter(o => o.status === 'delivered').length}</span>
                    <span className="stat-label">Delivered</span>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon icon-blue">
                    <MapPin size={24} />
                  </div>
                  <div className="stat-info">
                    <span className="stat-value">{addresses.length}</span>
                    <span className="stat-label">Addresses</span>
                  </div>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="section-card">
                <div className="section-header">
                  <h2>Recent Orders</h2>
                  <button className="btn-link" onClick={() => setActiveTab('orders')}>View All</button>
                </div>
                {isLoading ? (
                  <div className="loading-state">
                    <Loader2 size={24} className="spin" />
                    <span>Loading orders...</span>
                  </div>
                ) : orders.length > 0 ? (
                  <div className="orders-preview">
                    {orders.slice(0, 3).map(order => (
                      <div key={order.id} className="order-preview-card" onClick={() => { setSelectedOrder(order); setActiveTab('orders'); }}>
                        <div className="order-preview-header">
                          <span className="order-id">#{order.id.slice(-8)}</span>
                          <span className={`order-status-badge ${getStatusClass(order.status)}`}>
                            {getStatusIcon(order.status)}
                            {order.status}
                          </span>
                        </div>
                        <div className="order-preview-body">
                          <span className="order-items-count" style={{ color: '#000' }}>{order.items.length} item(s)</span>
                          <span className="order-total">{order.currencySymbol}{order.total.toFixed(2)}</span>
                        </div>
                        <div className="order-preview-footer">
                          <span className="order-date">{new Date(order.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <Package size={48} />
                    <h3>No orders yet</h3>
                    <p>Start shopping to see your orders here</p>
                    <Link href="/products" className="btn btn-primary">Browse Products</Link>
                  </div>
                )}
              </div>

              {/* Profile Info */}
              <div className="section-card">
                <div className="section-header">
                  <h2>Profile Information</h2>
                  <button className="btn-icon" title="Edit profile" onClick={() => { setActiveTab('settings'); setIsEditingProfile(true); }}>
                    <Edit2 size={16} />
                  </button>
                </div>
                <div className="profile-info-grid">
                  <div className="info-item">
                    <span className="info-label">Full Name</span>
                    <span className="info-value">{displayName || 'Not set'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Email</span>
                    <span className="info-value">{user.email}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Country</span>
                    <span className="info-value">{user.country || 'Not set'}</span>
                  </div>
                  <div className="info-item">
                    <span className="info-label">Member Since</span>
                    <span className="info-value">{new Date().toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Orders Tab */}
          {activeTab === 'orders' && (
            <div className="dashboard-content">
              <h1 className="content-title">My Orders</h1>
              <p className="content-subtitle">Track and manage your orders</p>

              {selectedOrder ? (
                <div className="order-detail-view">
                  <button className="btn-back" onClick={() => setSelectedOrder(null)}>
                    <ArrowLeft size={16} /> Back to Orders
                  </button>
                  
                  <div className="order-detail-card">
                    <div className="order-detail-header">
                      <div>
                        <h2>Order #{selectedOrder.id.slice(-8)}</h2>
                        <p className="order-date">Placed on {new Date(selectedOrder.createdAt).toLocaleDateString('en-US', { 
                          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
                        })}</p>
                      </div>
                      <span className={`order-status-badge large ${getStatusClass(selectedOrder.status)}`}>
                        {getStatusIcon(selectedOrder.status)}
                        {selectedOrder.status}
                      </span>
                    </div>

                    {/* Order Timeline */}
                    <div className="order-timeline">
                      <div className={`timeline-step ${['pending', 'processing', 'shipped', 'delivered'].includes(selectedOrder.status) ? 'completed' : ''}`}>
                        <div className="timeline-dot"><Check size={12} /></div>
                        <span>Order Placed</span>
                      </div>
                      <div className={`timeline-step ${['processing', 'shipped', 'delivered'].includes(selectedOrder.status) ? 'completed' : ''}`}>
                        <div className="timeline-dot"><Check size={12} /></div>
                        <span>Processing</span>
                      </div>
                      <div className={`timeline-step ${['shipped', 'delivered'].includes(selectedOrder.status) ? 'completed' : ''}`}>
                        <div className="timeline-dot"><Check size={12} /></div>
                        <span>Shipped</span>
                      </div>
                      <div className={`timeline-step ${selectedOrder.status === 'delivered' ? 'completed' : ''}`}>
                        <div className="timeline-dot"><Check size={12} /></div>
                        <span>Delivered</span>
                      </div>
                    </div>

                    {/* Order Items */}
                    <div className="order-items-section">
                      <h3>Items in this order</h3>
                      <div className="order-items-list">
                        {selectedOrder.items.map((item, idx) => (
                          <div key={idx} className="order-item-row">
                            <div className="item-info order-product-info">
                              {item.image ? (
                                <a href={`/products/${item.productId}`} target="_blank" rel="noopener noreferrer">
                                  <img src={item.image} alt={item.productName} className="order-product-img" />
                                </a>
                              ) : (
                                <div className="order-product-img no-image">No Image</div>
                              )}
                              <span className="item-name">{item.productName}</span>
                              <span className="item-qty">Qty: {item.quantity}</span>
                            </div>
                            <span className="item-price">
                              {selectedOrder.currencySymbol}{(item.price * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="order-total-row">
                        <span>Total</span>
                        <span className="total-amount">
                          {selectedOrder.currencySymbol}{selectedOrder.total.toFixed(2)} {selectedOrder.currency}
                        </span>
                      </div>
                    </div>

                    {/* Shipping Address */}
                    <div className="order-address-section">
                      <h3>Shipping Address</h3>
                      <p>
                        {selectedOrder.shippingAddress.street}<br />
                        {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state}<br />
                        {selectedOrder.shippingAddress.country} {selectedOrder.shippingAddress.zipCode}
                      </p>
                    </div>

                    {/* Payment Info */}
                    <div className="order-payment-section">
                      <h3>Payment Information</h3>
                      <div className="payment-info-row">
                        <span>Method:</span>
                        <span>{selectedOrder.paymentMethod.replace('_', ' ')}</span>
                      </div>
                      <div className="payment-info-row">
                        <span>Status:</span>
                        <span className={`payment-status ${selectedOrder.paymentStatus}`}>
                          {selectedOrder.paymentStatus}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {isLoading ? (
                    <div className="loading-state">
                      <Loader2 size={32} className="spin" />
                      <span>Loading your orders...</span>
                    </div>
                  ) : orders.length > 0 ? (
                    <div className="orders-list">
                      {orders.map(order => (
                        <div 
                          key={order.id} 
                          className="order-card"
                          onClick={() => setSelectedOrder(order)}
                        >
                          <div className="order-card-header">
                            <div className="order-info">
                              <span className="order-id">Order #{order.id.slice(-8)}</span>
                              <span className="order-date">
                                {new Date(order.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <span className={`order-status-badge ${getStatusClass(order.status)}`}>
                              {getStatusIcon(order.status)}
                              {order.status}
                            </span>
                          </div>
                          <div className="order-card-body">
                            <div className="order-items-preview">
                              {order.items.slice(0, 3).map((item, idx) => (
                                <span key={idx} className="item-chip">{item.productName}</span>
                              ))}
                              {order.items.length > 3 && (
                                <span className="item-chip more">+{order.items.length - 3} more</span>
                              )}
                            </div>
                          </div>
                          <div className="order-card-footer">
                            <span className="order-total">
                              {order.currencySymbol}{order.total.toFixed(2)} {order.currency}
                            </span>
                            <button className="btn-view">
                              View Details <ChevronRight size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-state large">
                      <Package size={64} />
                      <h3>No orders yet</h3>
                      <p>When you place orders, they will appear here</p>
                      <Link href="/products" className="btn btn-primary btn-lg">
                        Start Shopping
                      </Link>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Addresses Tab */}
          {activeTab === 'addresses' && (
            <div className="dashboard-content">
              <div className="content-header">
                <div>
                  <h1 className="content-title">My Addresses</h1>
                  <p className="content-subtitle">Manage your delivery addresses</p>
                </div>
                <button 
                  className="btn btn-primary"
                  onClick={() => {
                    setIsAddingAddress(true)
                    setEditingAddress(null)
                    setAddressForm({
                      fullName: '', phone: '', address: '', city: '', state: '',
                      country: '', postalCode: '', isDefault: false
                    })
                  }}
                >
                  <Plus size={18} /> Add New Address
                </button>
              </div>

              {(isAddingAddress || editingAddress) && (
                <div className="modal-overlay" onClick={() => { setIsAddingAddress(false); setEditingAddress(null); }}>
                  <div className="modal-content" onClick={e => e.stopPropagation()}>
                    <h2>{editingAddress ? 'Edit Address' : 'Add New Address'}</h2>
                    <form className="address-form" onSubmit={e => { e.preventDefault(); handleSaveAddress(); }}>
                      <div className="form-group">
                        <label>Full Name</label>
                        <input
                          type="text"
                          placeholder="John Doe"
                          value={addressForm.fullName}
                          onChange={e => setAddressForm({...addressForm, fullName: e.target.value})}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Street Address</label>
                        <input
                          type="text"
                          placeholder="123 Main Street"
                          value={addressForm.address}
                          onChange={e => setAddressForm({...addressForm, address: e.target.value})}
                          required
                        />
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label>City</label>
                          <input
                            type="text"
                            placeholder="City"
                            value={addressForm.city}
                            onChange={e => setAddressForm({...addressForm, city: e.target.value})}
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label>State/Province</label>
                          <input
                            type="text"
                            placeholder="State"
                            value={addressForm.state}
                            onChange={e => setAddressForm({...addressForm, state: e.target.value})}
                            required
                          />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label>Country</label>
                          <select
                            value={addressForm.country}
                            onChange={e => setAddressForm({...addressForm, country: e.target.value})}
                            required
                          >
                            <option value="">Select Country</option>
                            {COUNTRIES.map(country => (
                              <option key={country.code} value={country.code}>
                                {country.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="form-group">
                          <label>ZIP/Postal Code</label>
                          <input
                            type="text"
                            placeholder="12345"
                            value={addressForm.postalCode}
                            onChange={e => setAddressForm({...addressForm, postalCode: e.target.value})}
                            required
                          />
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Phone Number</label>
                        <input
                          type="tel"
                          placeholder="+1 234 567 8900"
                          value={addressForm.phone}
                          onChange={e => setAddressForm({...addressForm, phone: e.target.value})}
                          required
                        />
                      </div>
                      <div className="form-group checkbox">
                        <label>
                          <input
                            type="checkbox"
                            checked={addressForm.isDefault}
                            onChange={e => setAddressForm({...addressForm, isDefault: e.target.checked})}
                          />
                          Set as default address
                        </label>
                      </div>
                      <div className="form-actions">
                        <button type="button" className="btn btn-outline" onClick={() => { setIsAddingAddress(false); setEditingAddress(null); }}>
                          Cancel
                        </button>
                        <button type="submit" className="btn btn-primary">
                          {editingAddress ? 'Update Address' : 'Save Address'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {addresses.length > 0 ? (
                <div className="addresses-grid">
                  {addresses.map(address => (
                    <div key={address._id} className={`address-card ${address.isDefault ? 'default' : ''}`}>
                      {address.isDefault && <span className="default-badge">Default</span>}
                      <h3>{address.fullName}</h3>
                      <p className="address-text">
                        {address.address}<br />
                        {address.city}, {address.state} {address.postalCode}<br />
                        {address.country}
                      </p>
                      <p className="address-phone">{address.phone}</p>
                      <div className="address-actions">
                        {!address.isDefault && (
                          <button 
                            className="btn-secondary"
                            onClick={() => handleSetDefaultAddress(address._id)}
                          >
                            Set as Default
                          </button>
                        )}
                        <button 
                          className="btn-icon"
                          title="Edit address"
                          onClick={() => {
                            setEditingAddress(address)
                            setAddressForm(address)
                          }}
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          className="btn-icon danger"
                          title="Delete address"
                          onClick={() => handleDeleteAddress(address._id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state large">
                  <MapPin size={64} />
                  <h3>No addresses saved</h3>
                  <p>Add an address for faster checkout</p>
                  <button 
                    className="btn btn-primary btn-lg"
                    onClick={() => setIsAddingAddress(true)}
                  >
                    <Plus size={18} /> Add Address
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Wishlist Tab */}
          {activeTab === 'wishlist' && (
            <div className="dashboard-content">
              <h1 className="content-title">My Wishlist</h1>
              <p className="content-subtitle">{wishlistCount} {wishlistCount === 1 ? 'item' : 'items'} saved</p>

              {wishlistItems.length > 0 ? (
                <div className="wishlist-dashboard-grid">
                  {wishlistItems.map((item) => (
                    <div key={item.id} className="wishlist-dashboard-card">
                      <button 
                        className="wishlist-remove-btn"
                        onClick={() => removeFromWishlist(item.productId || item.id)}
                        title="Remove from wishlist"
                      >
                        <X size={16} />
                      </button>
                      
                      <Link href={`/products/${item.productId || item.id}`} className="wishlist-card-image">
                        <img src={item.imageUrl} alt={item.name} />
                      </Link>
                      
                      <div className="wishlist-card-info">
                        <span className="wishlist-card-category">{item.category}</span>
                        <Link href={`/products/${item.productId || item.id}`}>
                          <h3 className="wishlist-card-name">{item.name}</h3>
                        </Link>
                        <div className="wishlist-card-price">
                          ${item.price.toFixed(2)}
                          {item.originalPrice && (
                            <span className="original">${item.originalPrice.toFixed(2)}</span>
                          )}
                        </div>
                        <div className="wishlist-card-stock">
                          {item.inStock ? (
                            <span className="in-stock">In Stock</span>
                          ) : (
                            <span className="out-of-stock">Out of Stock</span>
                          )}
                        </div>
                        <Link 
                          href={`/products/${item.productId || item.id}`}
                          className="btn btn-primary btn-sm btn-full"
                        >
                          <ShoppingCart size={14} /> View Product
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <Heart size={64} />
                  <h3>Your wishlist is empty</h3>
                  <p>Save items you love by clicking the heart icon on any product.</p>
                  <Link href="/products" className="btn btn-primary btn-lg">
                    <ShoppingBag size={18} /> Browse Products
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="dashboard-content">
              <h1 className="content-title">Account Settings</h1>
              <p className="content-subtitle">Manage your account preferences</p>

              {/* Profile Section */}
              <div className="settings-section">
                <div className="section-header">
                  <h2><User size={20} /> Profile Information</h2>
                  {!isEditingProfile && (
                    <button className="btn btn-outline btn-sm" onClick={() => setIsEditingProfile(true)}>
                      <Edit2 size={14} /> Edit
                    </button>
                  )}
                </div>
                
                {isEditingProfile ? (
                  <form className="profile-form" onSubmit={e => { e.preventDefault(); handleSaveProfile(); }}>
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="firstName">First Name</label>
                        <input
                          id="firstName"
                          type="text"
                          placeholder="Enter first name"
                          value={profileForm.firstName}
                          onChange={e => setProfileForm({...profileForm, firstName: e.target.value})}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="lastName">Last Name</label>
                        <input
                          id="lastName"
                          type="text"
                          placeholder="Enter last name"
                          value={profileForm.lastName}
                          onChange={e => setProfileForm({...profileForm, lastName: e.target.value})}
                          required
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label htmlFor="profileEmail">Email</label>
                      <input id="profileEmail" type="email" value={user.email} disabled className="disabled" placeholder="Email address" />
                      <span className="form-hint">Email cannot be changed</span>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="phone">Phone</label>
                        <input
                          id="phone"
                          type="tel"
                          value={profileForm.phone}
                          onChange={e => setProfileForm({...profileForm, phone: e.target.value})}
                          placeholder="+1 234 567 8900"
                        />
                      </div>
                      <div className="form-group">
                        <label>Country</label>
                        <select
                          value={profileForm.country}
                          onChange={e => setProfileForm({...profileForm, country: e.target.value})}
                        >
                          <option value="">Select Country</option>
                          {COUNTRIES.map(country => (
                            <option key={country.code} value={country.name}>
                              {country.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="form-actions">
                      <button type="button" className="btn btn-outline" onClick={() => setIsEditingProfile(false)}>
                        Cancel
                      </button>
                      <button type="submit" className="btn btn-primary" disabled={isSavingProfile}>
                        {isSavingProfile ? <><Loader2 size={16} className="spin" /> Saving...</> : 'Save Changes'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="profile-info-display">
                    <div className="info-row">
                      <span className="label">Name</span>
                      <span className="value">{displayName}</span>
                    </div>
                    <div className="info-row">
                      <span className="label">Email</span>
                      <span className="value">{user.email}</span>
                    </div>
                    <div className="info-row">
                      <span className="label">Country</span>
                      <span className="value">{user.country || 'Not set'}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Security Section */}
              <div className="settings-section">
                <div className="section-header">
                  <h2><Shield size={20} /> Security</h2>
                </div>
                
                <div className="security-item">
                  <div className="security-info">
                    <h3>Change Password</h3>
                    <p>Update your password regularly to keep your account secure</p>
                  </div>
                  
                  <div className="password-form">
                    {passwordError && <div className="alert alert-error">{passwordError}</div>}
                    {passwordSuccess && <div className="alert alert-success">{passwordSuccess}</div>}
                    
                    <div className="form-group">
                      <label htmlFor="currentPassword">Current Password</label>
                      <div className="input-with-icon">
                        <input
                          id="currentPassword"
                          type={showPasswords.current ? 'text' : 'password'}
                          value={passwordForm.currentPassword}
                          onChange={e => setPasswordForm({...passwordForm, currentPassword: e.target.value})}
                          placeholder="Enter current password"
                        />
                        <button 
                          type="button" 
                          className="password-toggle"
                          title="Toggle password visibility"
                          onClick={() => setShowPasswords({...showPasswords, current: !showPasswords.current})}
                        >
                          {showPasswords.current ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                    <div className="form-group">
                      <label htmlFor="newPassword">New Password</label>
                      <div className="input-with-icon">
                        <input
                          type={showPasswords.new ? 'text' : 'password'}
                          id="newPassword"
                          value={passwordForm.newPassword}
                          onChange={e => setPasswordForm({...passwordForm, newPassword: e.target.value})}
                          placeholder="Enter new password"
                        />
                        <button 
                          type="button" 
                          className="password-toggle"
                          title="Toggle password visibility"
                          onClick={() => setShowPasswords({...showPasswords, new: !showPasswords.new})}
                        >
                          {showPasswords.new ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                    <div className="form-group">
                      <label htmlFor="confirmPassword">Confirm New Password</label>
                      <div className="input-with-icon">
                        <input
                          id="confirmPassword"
                          type={showPasswords.confirm ? 'text' : 'password'}
                          value={passwordForm.confirmPassword}
                          onChange={e => setPasswordForm({...passwordForm, confirmPassword: e.target.value})}
                          placeholder="Confirm new password"
                        />
                        <button 
                          type="button" 
                          className="password-toggle"
                          title="Toggle password visibility"
                          onClick={() => setShowPasswords({...showPasswords, confirm: !showPasswords.confirm})}
                        >
                          {showPasswords.confirm ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                    <button 
                      className="btn btn-primary"
                      onClick={handleChangePassword}
                      disabled={isChangingPassword || !passwordForm.currentPassword || !passwordForm.newPassword}
                    >
                      {isChangingPassword ? <><Loader2 size={16} className="spin" /> Changing...</> : 'Change Password'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Notifications Section */}
              <div className="settings-section">
                <div className="section-header">
                  <h2><Bell size={20} /> Notifications</h2>
                </div>
                
                <div className="notification-settings">
                  <label className="toggle-item">
                    <div className="toggle-info">
                      <span className="toggle-label">Order Updates</span>
                      <span className="toggle-desc">Receive notifications about your order status</span>
                    </div>
                    <input
                      type="checkbox"
                      className="toggle-input"
                      checked={notifications.orderUpdates}
                      onChange={e => setNotifications({...notifications, orderUpdates: e.target.checked})}
                    />
                    <span className="toggle-switch"></span>
                  </label>
                  
                  <label className="toggle-item">
                    <div className="toggle-info">
                      <span className="toggle-label">Promotional Emails</span>
                      <span className="toggle-desc">Receive special offers and discounts</span>
                    </div>
                    <input
                      type="checkbox"
                      className="toggle-input"
                      checked={notifications.promotions}
                      onChange={e => setNotifications({...notifications, promotions: e.target.checked})}
                    />
                    <span className="toggle-switch"></span>
                  </label>
                  
                  <label className="toggle-item">
                    <div className="toggle-info">
                      <span className="toggle-label">Newsletter</span>
                      <span className="toggle-desc">Receive our weekly newsletter with new products</span>
                    </div>
                    <input
                      type="checkbox"
                      className="toggle-input"
                      checked={notifications.newsletter}
                      onChange={e => setNotifications({...notifications, newsletter: e.target.checked})}
                    />
                    <span className="toggle-switch"></span>
                  </label>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="settings-section danger-zone">
                <div className="section-header">
                  <h2><XCircle size={20} /> Danger Zone</h2>
                </div>
                <div className="danger-item">
                  <div className="danger-info">
                    <h3>Delete Account</h3>
                    <p>Once you delete your account, there is no going back. Please be certain.</p>
                  </div>
                  <button className="btn btn-danger">Delete Account</button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Profile Image Modal */}
      {showImageModal && profileImage && (
        <div className="image-modal-overlay" onClick={() => setShowImageModal(false)}>
          <div className="image-modal" onClick={e => e.stopPropagation()}>
            <button className="image-modal-close" onClick={() => setShowImageModal(false)} title="Close">
              <X size={24} />
            </button>
            <div className="image-modal-content">
              <img 
                src={`${profileImage}`} 
                alt={displayName}
                className="image-modal-img"
              />
            </div>
            <div className="image-modal-info">
              <h3>{displayName}</h3>
              <p>{user.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Image Editor Modal */}
      {showImageEditor && editorImage && (
        <div className="image-editor-overlay">
          <div className="image-editor-modal">
            <div className="image-editor-header">
              <h2>Edit Profile Photo</h2>
              <button className="editor-close-btn" onClick={closeImageEditor} title="Close">
                <X size={20} />
              </button>
            </div>

            <div className="image-editor-content">
              <div className="editor-preview-area">
                <div 
                  className="editor-crop-area"
                  onMouseDown={handleEditorMouseDown}
                  onMouseMove={handleEditorMouseMove}
                  onMouseUp={handleEditorMouseUp}
                  onMouseLeave={handleEditorMouseUp}
                >
                  <div 
                    className="editor-image-container"
                    style={{
                      transform: `translate(${imagePosition.x}px, ${imagePosition.y}px) scale(${imageScale}) rotate(${imageRotation}deg)`
                    }}
                  >
                    <img src={editorImage} alt="Edit preview" draggable={false} />
                  </div>
                  <div className="editor-crop-overlay">
                    <div className="crop-circle"></div>
                  </div>
                </div>
                <p className="editor-hint">
                  <Move size={14} /> Drag to reposition
                </p>
              </div>

              <div className="editor-controls">
                <div className="control-group">
                  <label>
                    <ZoomOut size={16} />
                    Zoom
                    <ZoomIn size={16} />
                  </label>
                  <input
                    type="range"
                    min="0.5"
                    max="3"
                    step="0.1"
                    value={imageScale}
                    onChange={(e) => setImageScale(parseFloat(e.target.value))}
                    className="editor-slider"
                  />
                  <span className="control-value">{Math.round(imageScale * 100)}%</span>
                </div>

                <div className="control-group">
                  <label>
                    <RotateCw size={16} />
                    Rotate
                  </label>
                  <div className="rotation-buttons">
                    <button 
                      className="rotate-btn"
                      onClick={() => setImageRotation(r => r - 90)}
                      title="Rotate left"
                    >
                      -90°
                    </button>
                    <button 
                      className="rotate-btn"
                      onClick={() => setImageRotation(r => r + 90)}
                      title="Rotate right"
                    >
                      +90°
                    </button>
                  </div>
                </div>

                <button 
                  className="reset-btn"
                  onClick={() => {
                    setImageScale(1)
                    setImageRotation(0)
                    setImagePosition({ x: 0, y: 0 })
                  }}
                >
                  <RefreshCw size={14} />
                  Reset
                </button>
              </div>
            </div>

            <div className="image-editor-actions">
              <button className="btn-cancel" onClick={closeImageEditor}>
                Cancel
              </button>
              <button 
                className="btn-save" 
                onClick={handleSaveEditedImage}
                disabled={isUploadingImage}
              >
                {isUploadingImage ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    Save Photo
                  </>
                )}
              </button>
            </div>

            {/* Hidden canvas for image processing */}
            <canvas ref={canvasRef} style={{ display: 'none' }} />
          </div>
        </div>
      )}

      {/* Remove Profile Picture Confirmation Modal */}
      {showRemoveConfirm && (
        <div className="confirm-modal-overlay" onClick={() => setShowRemoveConfirm(false)}>
          <div className="confirm-modal" onClick={e => e.stopPropagation()}>
            <div className="confirm-modal-icon">
              <Trash2 size={32} />
            </div>
            <h3>Remove Profile Picture?</h3>
            <p>Are you sure you want to remove your profile picture? This action cannot be undone.</p>
            <div className="confirm-modal-preview">
              {profileImage && (
                <img 
                  src={`${profileImage}`} 
                  alt="Current profile"
                  className="confirm-preview-image"
                />
              )}
            </div>
            <div className="confirm-modal-actions">
              <button 
                className="btn-cancel"
                onClick={() => setShowRemoveConfirm(false)}
              >
                Cancel
              </button>
              <button 
                className="btn-danger"
                onClick={handleRemoveImage}
                disabled={isUploadingImage}
              >
                {isUploadingImage ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Removing...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Remove
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
