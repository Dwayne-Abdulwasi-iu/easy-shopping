"use client"

import Link from 'next/link'
import { useEffect, useState, useMemo } from 'react'
import { Home, Trash2, X, AlertTriangle, Shield, UserX, ToggleLeft, ToggleRight, RefreshCw, Eye, Package, Calendar, MapPin, CreditCard, TrendingUp, ShoppingBag, Clock, CheckCircle, XCircle, Mail, Globe, User as UserIcon, ChevronDown, ChevronUp, Search, UserCog, Crown } from 'lucide-react'

interface User {
  id: string
  email: string
  name: string
  firstName: string
  lastName: string
  role: string
  country: string
  profileImage: string
  isActive: boolean
  emailVerified: boolean
  isMainAdmin?: boolean
  createdAt?: string
}

interface OrderItem {
  productId: string
  productName: string
  quantity: number
  price: number
  productImage?: string
}

interface Order {
  id: string
  items: OrderItem[]
  total: number
  currency: string
  currencySymbol: string
  status: string
  paymentStatus: string
  paymentMethod: string
  shippingAddress: {
    street: string
    city: string
    state: string
    country: string
    zipCode: string
  }
  createdAt: string
  updatedAt: string
}

interface UserDetails {
  user: User & { updatedAt?: string }
  stats: {
    totalOrders: number
    totalSpent: number
    completedOrders: number
    pendingOrders: number
    cancelledOrders: number
    averageOrderValue: number
  }
  orders: Order[]
}

interface DeleteState {
  step: 'idle' | 'confirm' | 'verify' | 'deleting'
  user: User | null
  confirmationCode: string
  inputCode: string
  error: string
}

interface PendingDeletion {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  requestedBy: string;
  requestedByEmail: string;
  requestedAt: string;
}

// Toast notification types
interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
}

// Confirmation modal types
interface ConfirmModal {
  isOpen: boolean;
  title: string;
  message: string;
  type: 'danger' | 'warning' | 'info';
  confirmText: string;
  onConfirm: () => void;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<{ isMainAdmin?: boolean } | null>(null)
  const [pendingDeletions, setPendingDeletions] = useState<PendingDeletion[]>([])
  const [processingDeletionId, setProcessingDeletionId] = useState<string | null>(null)
  const [deleteState, setDeleteState] = useState<DeleteState>({
    step: 'idle',
    user: null,
    confirmationCode: '',
    inputCode: '',
    error: ''
  })
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const [changingRoleId, setChangingRoleId] = useState<string | null>(null)
  const [viewingImage, setViewingImage] = useState<User | null>(null)
  const [selectedUser, setSelectedUser] = useState<UserDetails | null>(null)
  const [loadingUserDetails, setLoadingUserDetails] = useState(false)
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(new Set())
  const [userSearchQuery, setUserSearchQuery] = useState('')
  const [expandedMobileUser, setExpandedMobileUser] = useState<string | null>(null)
  
  // Toast notifications
  const [toasts, setToasts] = useState<Toast[]>([])
  
  // Confirmation modal
  const [confirmModal, setConfirmModal] = useState<ConfirmModal>({
    isOpen: false,
    title: '',
    message: '',
    type: 'warning',
    confirmText: 'Confirm',
    onConfirm: () => {}
  })

  // Show toast notification
  const showToast = (type: Toast['type'], title: string, message: string) => {
    const id = Date.now().toString()
    setToasts(prev => [...prev, { id, type, title, message }])
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id))
    }, 5000)
  }

  // Remove toast
  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }

  // Show confirmation modal
  const showConfirm = (options: Omit<ConfirmModal, 'isOpen'>) => {
    setConfirmModal({ ...options, isOpen: true })
  }

  // Close confirmation modal
  const closeConfirmModal = () => {
    setConfirmModal(prev => ({ ...prev, isOpen: false }))
  }
  const [orderSearchQuery, setOrderSearchQuery] = useState('')

  // Load current user from localStorage
  useEffect(() => {
    const userData = localStorage.getItem('user')
    if (userData) {
      try {
        const parsed = JSON.parse(userData)
        setCurrentUser(parsed)
      } catch (e) {}
    }
  }, [])

  // Filter users based on search query
  const filteredUsers = useMemo(() => {
    if (!userSearchQuery.trim()) return users
    const query = userSearchQuery.toLowerCase()
    return users.filter(user => 
      user.name?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      user.country?.toLowerCase().includes(query) ||
      user.role?.toLowerCase().includes(query)
    )
  }, [users, userSearchQuery])

  // Filter orders based on search query
  const filteredOrders = useMemo(() => {
    if (!selectedUser?.orders) return []
    if (!orderSearchQuery.trim()) return selectedUser.orders
    const query = orderSearchQuery.toLowerCase()
    return selectedUser.orders.filter(order =>
      order.id.toLowerCase().includes(query) ||
      order.status.toLowerCase().includes(query) ||
      order.paymentStatus.toLowerCase().includes(query) ||
      order.items.some(item => item.productName.toLowerCase().includes(query)) ||
      order.shippingAddress.city?.toLowerCase().includes(query) ||
      order.shippingAddress.country?.toLowerCase().includes(query)
    )
  }, [selectedUser?.orders, orderSearchQuery])

  const toggleOrderExpand = (orderId: string) => {
    setExpandedOrders(prev => {
      const newSet = new Set(prev)
      if (newSet.has(orderId)) {
        newSet.delete(orderId)
      } else {
        newSet.add(orderId)
      }
      return newSet
    })
  }

  const toggleAllOrders = () => {
    if (selectedUser?.orders) {
      const allOrderIds = selectedUser.orders.map(o => o.id)
      const allExpanded = allOrderIds.every(id => expandedOrders.has(id))
      if (allExpanded) {
        setExpandedOrders(new Set())
      } else {
        setExpandedOrders(new Set(allOrderIds))
      }
    }
  }

  const areAllOrdersExpanded = selectedUser?.orders?.length 
    ? selectedUser.orders.every(o => expandedOrders.has(o.id))
    : false

  const fetchUsers = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    try {
      const res = await fetch('http://localhost:5000/api/admin/users', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      if (res.ok) {
        const data = await res.json()
        setUsers(data.users || [])
      }
    } catch (e) {}
    setIsLoading(false)
  }

  // Fetch pending deletions (main admin only)
  const fetchPendingDeletions = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    try {
      const res = await fetch('http://localhost:5000/api/admin/users/pending-deletions', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      if (res.ok) {
        const data = await res.json()
        setPendingDeletions(data.pendingDeletions || [])
      }
    } catch (e) {}
  }

  // Approve deletion request (main admin only)
  const handleApproveDeletion = async (userId: string) => {
    const pendingUser = pendingDeletions.find(p => p.userId === userId)
    showConfirm({
      title: 'Approve Deletion Request',
      message: `Are you sure you want to approve the deletion of "${pendingUser?.userEmail || 'this user'}"? This action cannot be undone.`,
      type: 'danger',
      confirmText: 'Approve Deletion',
      onConfirm: async () => {
        closeConfirmModal()
        setProcessingDeletionId(userId)
        const token = localStorage.getItem('token')
        try {
          const res = await fetch(`http://localhost:5000/api/admin/users/${userId}/approve-deletion`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            }
          })
          const data = await res.json()
          if (data.success) {
            setPendingDeletions(prev => prev.filter(p => p.userId !== userId))
            setUsers(prev => prev.filter(u => u.id !== userId))
            showToast('success', 'User Deleted', 'The user has been deleted successfully.')
          } else {
            showToast('error', 'Deletion Failed', data.error || 'Failed to approve deletion')
          }
        } catch (e) {
          showToast('error', 'Connection Error', 'Failed to connect to server')
        }
        setProcessingDeletionId(null)
      }
    })
  }

  // Reject deletion request (main admin only)
  const handleRejectDeletion = async (userId: string) => {
    const pendingUser = pendingDeletions.find(p => p.userId === userId)
    showConfirm({
      title: 'Reject Deletion Request',
      message: `Are you sure you want to reject the deletion request for "${pendingUser?.userEmail || 'this user'}"?`,
      type: 'warning',
      confirmText: 'Reject Request',
      onConfirm: async () => {
        closeConfirmModal()
        setProcessingDeletionId(userId)
        const token = localStorage.getItem('token')
        try {
          const res = await fetch(`http://localhost:5000/api/admin/users/${userId}/reject-deletion`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            }
          })
          const data = await res.json()
          if (data.success) {
            setPendingDeletions(prev => prev.filter(p => p.userId !== userId))
            showToast('info', 'Request Rejected', 'The deletion request has been rejected.')
          } else {
            showToast('error', 'Rejection Failed', data.error || 'Failed to reject deletion')
          }
        } catch (e) {
          showToast('error', 'Connection Error', 'Failed to connect to server')
        }
        setProcessingDeletionId(null)
      }
    })
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  // Fetch pending deletions when main admin
  useEffect(() => {
    if (currentUser?.isMainAdmin) {
      fetchPendingDeletions()
    }
  }, [currentUser])

  // Fetch user details with orders
  const fetchUserDetails = async (userId: string) => {
    setLoadingUserDetails(true)
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${userId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      if (res.ok) {
        const data = await res.json()
        setSelectedUser(data)
      }
    } catch (e) {
      console.error('Failed to fetch user details:', e)
    }
    setLoadingUserDetails(false)
  }

  // Body scroll lock effect for modal
  useEffect(() => {
    if (selectedUser) {
      // Lock body scroll when modal is open
      document.body.classList.add('modal-open')
      document.body.style.overflow = 'hidden'
      document.body.style.position = 'fixed'
      document.body.style.width = '100%'
      document.body.style.height = '100%'
    } else {
      // Restore body scroll when modal is closed
      document.body.classList.remove('modal-open')
      document.body.style.overflow = ''
      document.body.style.position = ''
      document.body.style.width = ''
      document.body.style.height = ''
    }

    // Cleanup on unmount
    return () => {
      document.body.classList.remove('modal-open')
      document.body.style.overflow = ''
      document.body.style.position = ''
      document.body.style.width = ''
      document.body.style.height = ''
    }
  }, [selectedUser])

  const handleUserClick = (user: User) => {
    setExpandedOrders(new Set()) // Reset expanded orders when opening new user
    setOrderSearchQuery('') // Reset order search when opening new user
    fetchUserDetails(user.id)
  }

  const closeUserDetails = () => {
    setSelectedUser(null)
    setExpandedOrders(new Set()) // Reset expanded orders when closing
    setOrderSearchQuery('') // Reset order search when closing
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return 'status-delivered'
      case 'shipped': return 'status-shipped'
      case 'processing': return 'status-processing'
      case 'pending': return 'status-pending'
      case 'cancelled': return 'status-cancelled'
      default: return ''
    }
  }

  // Step 1: Open delete confirmation modal
  const handleDeleteClick = (user: User) => {
    setDeleteState({
      step: 'confirm',
      user,
      confirmationCode: '',
      inputCode: '',
      error: ''
    })
  }

  // Step 2: Request confirmation code from server
  const handleConfirmDelete = async () => {
    if (!deleteState.user) return
    
    const token = localStorage.getItem('token')
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${deleteState.user.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      })
      
      const data = await res.json()
      
      if (data.requiresConfirmation) {
        setDeleteState(prev => ({
          ...prev,
          step: 'verify',
          confirmationCode: data.confirmationCode,
          error: ''
        }))
      } else if (data.error) {
        setDeleteState(prev => ({ ...prev, error: data.error }))
      }
    } catch (e) {
      setDeleteState(prev => ({ ...prev, error: 'Failed to connect to server' }))
    }
  }

  // Step 3: Verify code and delete user
  const handleVerifyAndDelete = async () => {
    if (!deleteState.user) return
    
    if (deleteState.inputCode !== deleteState.confirmationCode) {
      setDeleteState(prev => ({ ...prev, error: 'Incorrect verification code' }))
      return
    }
    
    setDeleteState(prev => ({ ...prev, step: 'deleting', error: '' }))
    
    const token = localStorage.getItem('token')
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${deleteState.user.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ confirmationCode: deleteState.inputCode })
      })
      
      const data = await res.json()
      
      if (data.success) {
        if (data.pendingApproval) {
          // Normal admin - deletion pending approval
          showToast('info', 'Pending Approval', data.message)
          closeDeleteModal()
        } else {
          // Main admin - user deleted directly
          setUsers(prev => prev.filter(u => u.id !== deleteState.user?.id))
          showToast('success', 'User Deleted', 'The user has been permanently deleted.')
          closeDeleteModal()
        }
      } else {
        setDeleteState(prev => ({ 
          ...prev, 
          step: 'verify',
          error: data.error || 'Failed to delete user' 
        }))
      }
    } catch (e) {
      setDeleteState(prev => ({ 
        ...prev, 
        step: 'verify',
        error: 'Failed to connect to server' 
      }))
    }
  }

  const closeDeleteModal = () => {
    setDeleteState({
      step: 'idle',
      user: null,
      confirmationCode: '',
      inputCode: '',
      error: ''
    })
  }

  // Toggle user active status
  const handleToggleStatus = async (user: User) => {
    setTogglingId(user.id)
    const token = localStorage.getItem('token')
    
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${user.id}/toggle-status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      })
      
      if (res.ok) {
        const data = await res.json()
        setUsers(prev => prev.map(u => u.id === user.id ? { ...u, isActive: data.user.isActive } : u))
      }
    } catch (e) {}
    
    setTogglingId(null)
  }

  // Change user role (promote/demote admin)
  const handleChangeRole = async (user: User) => {
    const newRole = user.role === 'admin' ? 'customer' : 'admin'
    const action = newRole === 'admin' ? 'promote to Admin' : 'demote to Customer'
    
    showConfirm({
      title: newRole === 'admin' ? 'Promote to Admin' : 'Demote to Customer',
      message: `Are you sure you want to ${action} "${user.name}"?`,
      type: newRole === 'admin' ? 'info' : 'warning',
      confirmText: newRole === 'admin' ? 'Promote' : 'Demote',
      onConfirm: async () => {
        closeConfirmModal()
        setChangingRoleId(user.id)
        const token = localStorage.getItem('token')
        
        try {
          const res = await fetch(`http://localhost:5000/api/admin/users/${user.id}/role`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {})
            },
            body: JSON.stringify({ role: newRole })
          })
          
          if (res.ok) {
            const data = await res.json()
            setUsers(prev => prev.map(u => u.id === user.id ? { ...u, role: data.user.role } : u))
            showToast('success', 'Role Changed', `${user.name} is now ${newRole === 'admin' ? 'an Admin' : 'a Customer'}`)
          } else {
            const error = await res.json()
            showToast('error', 'Role Change Failed', error.error || 'Failed to change role')
          }
        } catch (e) {
          showToast('error', 'Connection Error', 'Failed to connect to server')
        }
        
        setChangingRoleId(null)
      }
    })
  }

  return (
    <div className="admin-users-page">
      <div className="admin-container">
        {/* Header */}
        <div className="admin-header">
          <div className="header-left">
            <Link href="/" className="home-btn" title="Go to Homepage">
              <Home size={20} />
            </Link>
            <h1><Shield size={28} /> User Management</h1>
          </div>
          <div className="header-right">
            <Link href="/admin/dashboard" className="nav-link">Dashboard</Link>
            <Link href="/admin/products" className="nav-link">Products</Link>
            <Link href="/admin/sales" className="nav-link">Sales</Link>
            <Link href="/admin/analytics" className="nav-link">Analytics</Link>
          </div>
        </div>

        {/* Stats */}
        <div className="users-stats">
          <div className="stat-box">
            <span className="stat-number">{users.length}</span>
            <span className="stat-label">Total Users</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">{users.filter(u => u.isActive).length}</span>
            <span className="stat-label">Active</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">{users.filter(u => !u.isActive).length}</span>
            <span className="stat-label">Inactive</span>
          </div>
          <div className="stat-box">
            <span className="stat-number">{users.filter(u => u.role === 'admin' || u.role === 'ADMIN' || u.role === 'SUPER_ADMIN').length}</span>
            <span className="stat-label">Admins</span>
          </div>
          {currentUser?.isMainAdmin && pendingDeletions.length > 0 && (
            <div className="stat-box pending">
              <span className="stat-number">{pendingDeletions.length}</span>
              <span className="stat-label">Pending Deletions</span>
            </div>
          )}
        </div>

        {/* Pending Deletions Section (Main Admin Only) */}
        {currentUser?.isMainAdmin && pendingDeletions.length > 0 && (
          <div className="pending-deletions-section">
            <h2><AlertTriangle size={20} /> Pending Deletion Requests</h2>
            <p className="section-subtitle">Other admins have requested to delete these users. Please approve or reject.</p>
            <div className="pending-deletions-list">
              {pendingDeletions.map(pending => (
                <div key={pending.id} className="pending-deletion-card">
                  <div className="pending-user-info">
                    <strong>{pending.userName}</strong>
                    <span>{pending.userEmail}</span>
                  </div>
                  <div className="pending-request-info">
                    <span>Requested by: {pending.requestedByEmail}</span>
                    <span>Date: {new Date(pending.requestedAt).toLocaleDateString()}</span>
                  </div>
                  <div className="pending-actions">
                    <button 
                      className="approve-btn"
                      onClick={() => handleApproveDeletion(pending.userId)}
                      disabled={processingDeletionId === pending.userId}
                    >
                      {processingDeletionId === pending.userId ? <RefreshCw size={16} className="spin" /> : <CheckCircle size={16} />}
                      Approve
                    </button>
                    <button 
                      className="reject-btn"
                      onClick={() => handleRejectDeletion(pending.userId)}
                      disabled={processingDeletionId === pending.userId}
                    >
                      {processingDeletionId === pending.userId ? <RefreshCw size={16} className="spin" /> : <XCircle size={16} />}
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Users Table */}
        <div className="users-table-container">
          <div className="table-header">
            <h2>All Users {userSearchQuery && `(${filteredUsers.length} found)`}</h2>
            <div className="table-header-actions">
              <div className="search-box">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search users by name, email, country..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                />
                {userSearchQuery && (
                  <button className="clear-search" onClick={() => setUserSearchQuery('')} title="Clear search">
                    <X size={16} />
                  </button>
                )}
              </div>
              <button className="refresh-btn" onClick={fetchUsers} disabled={isLoading} title="Refresh users list">
                <RefreshCw size={18} className={isLoading ? 'spin' : ''} />
              </button>
            </div>
          </div>
          
          {isLoading ? (
            <div className="loading-state">
              <RefreshCw size={32} className="spin" />
              <p>Loading users...</p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <table className="users-table desktop-only">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Country</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="no-results">
                        <Search size={32} />
                        <p>No users found matching "{userSearchQuery}"</p>
                      </td>
                    </tr>
                  ) : filteredUsers.map(user => (
                    <tr key={user.id} className="user-row clickable" onClick={() => handleUserClick(user)}>
                      <td className="user-cell">
                        <div 
                          className={`user-avatar ${user.profileImage ? 'has-image' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation()
                            if (user.profileImage) setViewingImage(user)
                          }}
                          title={user.profileImage ? 'Click to view full image' : ''}
                        >
                          {user.profileImage ? (
                            <img 
                              src={`http://localhost:5000${user.profileImage}`} 
                              alt={user.name}
                              className="user-avatar-img"
                            />
                          ) : (
                            <>{user.firstName?.[0] || user.name?.[0] || 'U'}{user.lastName?.[0] || ''}</>
                          )}
                        </div>
                        <div className="user-name">
                          {user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Unknown'}
                        </div>
                      </td>
                      <td>{user.email}</td>
                      <td>
                        <span className={`role-badge role-${user.role.toLowerCase()}`}>
                          {user.role}
                        </span>
                      </td>
                      <td>{user.country}</td>
                      <td onClick={e => e.stopPropagation()}>
                        {user.id === '1' ? (
                          <span className="status-toggle active protected" title="Main admin is always active">
                            <ToggleRight size={18} /> Active
                          </span>
                        ) : (
                          <button 
                            className={`status-toggle ${user.isActive ? 'active' : 'inactive'}`}
                            onClick={() => handleToggleStatus(user)}
                            disabled={togglingId === user.id}
                            title={user.isActive ? 'Click to deactivate' : 'Click to activate'}
                          >
                            {togglingId === user.id ? (
                              <RefreshCw size={16} className="spin" />
                            ) : user.isActive ? (
                              <><ToggleRight size={18} /> Active</>
                            ) : (
                              <><ToggleLeft size={18} /> Inactive</>
                            )}
                          </button>
                        )}
                      </td>
                      <td onClick={e => e.stopPropagation()}>
                        <div className="action-buttons">
                          <button 
                            className="view-btn"
                            onClick={() => handleUserClick(user)}
                            title="View user details"
                          >
                            <Eye size={16} />
                          </button>
                          {currentUser?.isMainAdmin && (
                            user.isMainAdmin ? (
                              <span className="protected-badge" title="Main admin">
                                <Crown size={16} />
                              </span>
                            ) : (
                              <button 
                                className={`role-btn ${user.role === 'admin' ? 'demote' : 'promote'}`}
                                onClick={() => handleChangeRole(user)}
                                disabled={changingRoleId === user.id}
                                title={user.role === 'admin' ? 'Demote to Customer' : 'Promote to Admin'}
                              >
                                {changingRoleId === user.id ? (
                                  <RefreshCw size={16} className="spin" />
                                ) : (
                                  <UserCog size={16} />
                                )}
                              </button>
                            )
                          )}
                          {user.isMainAdmin ? (
                            <span className="protected-badge" title="Main admin cannot be deleted">
                              <Shield size={16} />
                            </span>
                          ) : (
                            <button 
                              className="delete-btn"
                              onClick={() => handleDeleteClick(user)}
                              title="Delete user"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Mobile Cards View */}
              <div className="mobile-users-list mobile-only">
                {filteredUsers.length === 0 ? (
                  <div className="no-results-card">
                    <Search size={24} />
                    <p>No users found</p>
                  </div>
                ) : filteredUsers.map(user => (
                  <div 
                    key={user.id} 
                    className={`mobile-user-card ${expandedMobileUser === user.id ? 'expanded' : ''}`}
                  >
                    {/* Compact Header - Always Visible */}
                    <div 
                      className="mobile-card-header"
                      onClick={() => setExpandedMobileUser(expandedMobileUser === user.id ? null : user.id)}
                    >
                      <div className={`mobile-avatar ${user.profileImage ? 'has-image' : ''}`}>
                        {user.profileImage ? (
                          <img 
                            src={`http://localhost:5000${user.profileImage}`} 
                            alt={user.name}
                          />
                        ) : (
                          <span>{user.firstName?.[0] || user.name?.[0] || 'U'}</span>
                        )}
                      </div>
                      <div className="mobile-user-info">
                        <div className="mobile-user-name">
                          {user.name || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Unknown'}
                        </div>
                        <div className="mobile-user-email">{user.email}</div>
                        <div className="mobile-user-tags">
                          <span className={`mini-badge role-${user.role.toLowerCase()}`}>{user.role}</span>
                          <span className="mini-badge country">{user.country}</span>
                          <span className={`mini-badge status ${user.isActive ? 'active' : 'inactive'}`}>
                            {user.isActive ? '●' : '○'}
                          </span>
                        </div>
                      </div>
                      <div className="mobile-expand-icon">
                        {expandedMobileUser === user.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </div>

                    {/* Expanded Details */}
                    {expandedMobileUser === user.id && (
                      <div className="mobile-card-expanded">
                        <div className="mobile-detail-row">
                          <Mail size={12} />
                          <span className="detail-label">Email</span>
                          <span className="detail-value">{user.email}</span>
                        </div>
                        <div className="mobile-detail-row">
                          <UserIcon size={12} />
                          <span className="detail-label">Role</span>
                          <span className={`role-badge role-${user.role.toLowerCase()}`}>{user.role}</span>
                        </div>
                        <div className="mobile-detail-row">
                          <Globe size={12} />
                          <span className="detail-label">Country</span>
                          <span className="detail-value">{user.country}</span>
                        </div>
                        <div className="mobile-detail-row">
                          <CheckCircle size={12} />
                          <span className="detail-label">Verified</span>
                          <span className={`verify-badge ${user.emailVerified ? 'verified' : 'unverified'}`}>
                            {user.emailVerified ? 'Yes' : 'No'}
                          </span>
                        </div>
                        {user.createdAt && (
                          <div className="mobile-detail-row">
                            <Calendar size={12} />
                            <span className="detail-label">Joined</span>
                            <span className="detail-value">{new Date(user.createdAt).toLocaleDateString()}</span>
                          </div>
                        )}
                        <div className="mobile-detail-row">
                          <span className="detail-label">Status</span>
                          {user.id === '1' ? (
                            <span className="status-toggle active protected compact">
                              <ToggleRight size={14} /> Active
                            </span>
                          ) : (
                            <button 
                              className={`status-toggle compact ${user.isActive ? 'active' : 'inactive'}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleToggleStatus(user)
                              }}
                              disabled={togglingId === user.id}
                            >
                              {togglingId === user.id ? (
                                <RefreshCw size={12} className="spin" />
                              ) : user.isActive ? (
                                <><ToggleRight size={14} /> Active</>
                              ) : (
                                <><ToggleLeft size={14} /> Inactive</>
                              )}
                            </button>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="mobile-card-actions">
                          <button 
                            className="mobile-action-btn view"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleUserClick(user)
                            }}
                          >
                            <Eye size={12} /> View Details
                          </button>
                          {currentUser?.isMainAdmin && !user.isMainAdmin && (
                            <button 
                              className={`mobile-action-btn ${user.role === 'admin' ? 'demote' : 'promote'}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleChangeRole(user)
                              }}
                              disabled={changingRoleId === user.id}
                            >
                              {changingRoleId === user.id ? (
                                <RefreshCw size={12} className="spin" />
                              ) : (
                                <><UserCog size={12} /> {user.role === 'admin' ? 'Demote' : 'Promote'}</>
                              )}
                            </button>
                          )}
                          {user.isMainAdmin ? (
                            <span className="mobile-action-btn protected">
                              <Shield size={12} /> Protected
                            </span>
                          ) : (
                            <button 
                              className="mobile-action-btn delete"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeleteClick(user)
                              }}
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal - Step 1 */}
      {deleteState.step === 'confirm' && deleteState.user && (
        <div className="modal-overlay" onClick={closeDeleteModal}>
          <div className="delete-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={closeDeleteModal} title="Close">
              <X size={20} />
            </button>
            
            <div className="modal-icon warning">
              <AlertTriangle size={48} />
            </div>
            
            <h2>Delete User Account?</h2>
            
            <div className="user-to-delete">
              <div className="user-avatar large">
                {deleteState.user.profileImage ? (
                  <img 
                    src={`http://localhost:5000${deleteState.user.profileImage}`} 
                    alt={deleteState.user.name}
                    className="user-avatar-img"
                  />
                ) : (
                  <>{deleteState.user.firstName?.[0] || deleteState.user.name?.[0] || 'U'}{deleteState.user.lastName?.[0] || ''}</>
                )}
              </div>
              <div className="user-info">
                <strong>{deleteState.user.name || `${deleteState.user.firstName || ''} ${deleteState.user.lastName || ''}`.trim() || 'Unknown'}</strong>
                <span>{deleteState.user.email}</span>
              </div>
            </div>
            
            <p className="warning-text">
              <AlertTriangle size={16} />
              This action is <strong>permanent</strong> and cannot be undone. All user data, orders, and history will be deleted.
            </p>
            
            {deleteState.error && (
              <div className="error-message">{deleteState.error}</div>
            )}
            
            <div className="modal-actions">
              <button className="btn-cancel" onClick={closeDeleteModal}>
                Cancel
              </button>
              <button className="btn-danger" onClick={handleConfirmDelete}>
                Continue to Verification
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verification Modal - Step 2 */}
      {deleteState.step === 'verify' && deleteState.user && (
        <div className="modal-overlay" onClick={closeDeleteModal}>
          <div className="delete-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={closeDeleteModal} title="Close">
              <X size={20} />
            </button>
            
            <div className="modal-icon danger">
              <UserX size={48} />
            </div>
            
            <h2>Verify Deletion</h2>
            
            <p className="verification-text">
              To confirm deletion of <strong>{deleteState.user.email}</strong>, enter the verification code below:
            </p>
            
            <div className="verification-code-display">
              <span className="code-label">Verification Code:</span>
              <span className="code-value">{deleteState.confirmationCode}</span>
            </div>
            
            <div className="code-input-wrapper">
              <input
                type="text"
                placeholder="Enter verification code"
                value={deleteState.inputCode}
                onChange={e => setDeleteState(prev => ({ ...prev, inputCode: e.target.value, error: '' }))}
                maxLength={6}
                className="code-input"
              />
            </div>
            
            {deleteState.error && (
              <div className="error-message">{deleteState.error}</div>
            )}
            
            <div className="modal-actions">
              <button className="btn-cancel" onClick={closeDeleteModal}>
                Cancel
              </button>
              <button 
                className="btn-danger" 
                onClick={handleVerifyAndDelete}
                disabled={deleteState.inputCode.length !== 6}
              >
                <Trash2 size={16} /> Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deleting State */}
      {deleteState.step === 'deleting' && (
        <div className="modal-overlay">
          <div className="delete-modal deleting">
            <RefreshCw size={48} className="spin" />
            <h2>Deleting User...</h2>
            <p>Please wait while we remove the user account.</p>
          </div>
        </div>
      )}

      {/* View User Image Modal */}
      {viewingImage && viewingImage.profileImage && (
        <div className="modal-overlay" onClick={() => setViewingImage(null)}>
          <div className="user-image-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setViewingImage(null)} title="Close">
              <X size={20} />
            </button>
            <div className="user-image-content">
              <img 
                src={`http://localhost:5000${viewingImage.profileImage}`} 
                alt={viewingImage.name}
                className="user-full-image"
              />
            </div>
            <div className="user-image-info">
              <h3>{viewingImage.name || `${viewingImage.firstName || ''} ${viewingImage.lastName || ''}`.trim()}</h3>
              <p>{viewingImage.email}</p>
              <span className={`role-badge role-${viewingImage.role.toLowerCase()}`}>
                {viewingImage.role}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* User Details Modal */}
      {(selectedUser || loadingUserDetails) && (
        <div 
          className="modal-overlay user-details-overlay" 
          onClick={(e) => {
            e.stopPropagation()
            closeUserDetails()
          }}
          onTouchMove={(e) => e.preventDefault()}
        >
          <div className="user-details-modal" onClick={e => e.stopPropagation()}>
            <div className="user-details-header">
              <button className="modal-close" onClick={closeUserDetails} title="Close">
                <X size={20} />
              </button>
              <div className="mobile-back-button" onClick={closeUserDetails}>
                <ChevronDown size={18} />
                <span>Back to Users</span>
              </div>
            </div>
            
            {loadingUserDetails ? (
              <div className="loading-details">
                <RefreshCw size={48} className="spin" />
                <p>Loading user details...</p>
              </div>
            ) : selectedUser && (
              <div className="user-details-content">
                {/* User Profile Header */}
                <div className="user-profile-section">
                  <div className="user-profile-large">
                    {selectedUser.user.profileImage ? (
                      <img 
                        src={`http://localhost:5000${selectedUser.user.profileImage}`} 
                        alt={selectedUser.user.name}
                        className="profile-image-large"
                      />
                    ) : (
                      <div className="profile-placeholder-large">
                        <UserIcon size={48} />
                      </div>
                    )}
                  </div>
                  <div className="user-profile-info">
                    <h2>{selectedUser.user.name}</h2>
                    <div className="user-meta">
                      <span className="meta-item">
                        <Mail size={14} />
                        {selectedUser.user.email}
                      </span>
                      <span className="meta-item">
                        <Globe size={14} />
                        {selectedUser.user.country}
                      </span>
                      <span className="meta-item">
                        <Calendar size={14} />
                        Joined {selectedUser.user.createdAt ? formatDate(selectedUser.user.createdAt) : 'N/A'}
                      </span>
                    </div>
                    <div className="user-badges">
                      <span className={`role-badge role-${selectedUser.user.role.toLowerCase()}`}>
                        {selectedUser.user.role}
                      </span>
                      <span className={`status-badge ${selectedUser.user.isActive ? 'active' : 'inactive'}`}>
                        {selectedUser.user.isActive ? 'Active' : 'Inactive'}
                      </span>
                      {selectedUser.user.emailVerified && (
                        <span className="verified-badge">
                          <CheckCircle size={14} /> Verified
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* User Stats */}
                <div className="user-stats-grid">{selectedUser.stats && (
                  <>
                    <div className="user-stat-card">
                      <div className="stat-icon orders">
                        <ShoppingBag size={24} />
                      </div>
                      <div className="stat-content">
                        <span className="stat-value">{selectedUser.stats.totalOrders}</span>
                        <span className="stat-label">Total Orders</span>
                      </div>
                    </div>
                    <div className="user-stat-card">
                      <div className="stat-icon spent">
                        <TrendingUp size={24} />
                      </div>
                      <div className="stat-content">
                        <span className="stat-value">${selectedUser.stats.totalSpent.toFixed(2)}</span>
                        <span className="stat-label">Total Spent</span>
                      </div>
                    </div>
                    <div className="user-stat-card">
                      <div className="stat-icon completed">
                        <CheckCircle size={24} />
                      </div>
                      <div className="stat-content">
                        <span className="stat-value">{selectedUser.stats.completedOrders}</span>
                        <span className="stat-label">Completed</span>
                      </div>
                    </div>
                    <div className="user-stat-card">
                      <div className="stat-icon pending">
                        <Clock size={24} />
                      </div>
                      <div className="stat-content">
                        <span className="stat-value">{selectedUser.stats.pendingOrders}</span>
                        <span className="stat-label">Pending</span>
                      </div>
                    </div>
                  </>
                )}
                </div>

                {/* Orders Section */}
                <div className="user-orders-section">
                  <div className="orders-section-header">
                    <div className="orders-header-top">
                      <h3><Package size={20} /> Order History ({selectedUser.orders.length})</h3>
                      {selectedUser.orders.length > 0 && (
                        <button 
                          className={`expand-all-btn ${areAllOrdersExpanded ? 'collapse' : ''}`}
                          onClick={toggleAllOrders}
                          title={areAllOrdersExpanded ? 'Collapse all orders' : 'Expand all orders'}
                        >
                          {areAllOrdersExpanded ? (
                            <><ChevronUp size={14} /> <span>Collapse All</span></>
                          ) : (
                            <><ChevronDown size={14} /> <span>Expand All</span></>
                          )}
                        </button>
                      )}
                    </div>
                    {selectedUser.orders.length > 0 && (
                      <div className="order-search-box">
                        <Search size={16} />
                        <input
                          type="text"
                          placeholder="Search orders..."
                          value={orderSearchQuery}
                          onChange={(e) => setOrderSearchQuery(e.target.value)}
                        />
                        {orderSearchQuery && (
                          <button className="clear-search" onClick={() => setOrderSearchQuery('')} title="Clear search">
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  
                  {selectedUser.orders.length === 0 ? (
                    <div className="no-orders">
                      <ShoppingBag size={48} />
                      <p>No orders yet</p>
                    </div>
                  ) : filteredOrders.length === 0 ? (
                    <div className="no-orders">
                      <Search size={48} />
                      <p>No orders found matching "{orderSearchQuery}"</p>
                    </div>
                  ) : (
                    <div className="orders-list">
                      {filteredOrders.map(order => (
                        <div key={order.id} className={`order-card ${expandedOrders.has(order.id) ? 'expanded' : ''}`}>
                          <div 
                            className="order-header clickable"
                            onClick={() => toggleOrderExpand(order.id)}
                          >
                            <div className="order-header-left">
                              <div className="order-id">
                                <span className="label">Order:</span>
                                <span className="value">#{order.id.slice(-8).toUpperCase()}</span>
                              </div>
                              <span className={`order-status ${getStatusColor(order.status)}`}>
                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                              </span>
                              <span className="order-items-count">
                                {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                              </span>
                            </div>
                            <div className="order-header-right">
                              <div className="order-total-preview">
                                {order.currencySymbol}{order.total.toFixed(2)}
                              </div>
                              <div className="order-date">
                                <Calendar size={14} />
                                {formatDate(order.createdAt)}
                              </div>
                              <div className="expand-icon">
                                {expandedOrders.has(order.id) ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                              </div>
                            </div>
                          </div>
                          
                          {expandedOrders.has(order.id) && (
                            <div className="order-details-expanded">
                              <div className="order-items">
                                {order.items.map((item, idx) => (
                                  <div key={idx} className="order-item">
                                    <Link 
                                      href={`/products/${item.productId}`}
                                      className="item-image clickable-product"
                                      title="View product"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      {item.productImage ? (
                                        <img src={item.productImage.startsWith('http') ? item.productImage : `http://localhost:5000${item.productImage}`} alt={item.productName} />
                                      ) : (
                                        <Package size={24} />
                                      )}
                                    </Link>
                                    <div className="item-details">
                                      <Link 
                                        href={`/products/${item.productId}`}
                                        className="item-name clickable-product"
                                        title="View product"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        {item.productName}
                                      </Link>
                                      <span className="item-qty">Qty: {item.quantity}</span>
                                    </div>
                                    <div className="item-price">
                                      {order.currencySymbol}{item.price.toFixed(2)}
                                    </div>
                                  </div>
                                ))}
                              </div>
                              
                              <div className="order-footer">
                                <div className="order-statuses">
                                  <span className={`payment-status ${order.paymentStatus === 'paid' ? 'paid' : 'unpaid'}`}>
                                    <CreditCard size={14} />
                                    {order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1)}
                                  </span>
                                  <span className="payment-method">
                                    via {order.paymentMethod || 'N/A'}
                                  </span>
                                </div>
                                <div className="order-total">
                                  <span className="label">Total:</span>
                                  <span className="value">{order.currencySymbol}{order.total.toFixed(2)}</span>
                                </div>
                              </div>
                              
                              <div className="order-shipping">
                                <MapPin size={14} />
                                <span>
                                  {order.shippingAddress.street}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}, {order.shippingAddress.country}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast toast-${toast.type}`}>
            <div className="toast-icon">
              {toast.type === 'success' && <CheckCircle size={20} />}
              {toast.type === 'error' && <AlertTriangle size={20} />}
              {toast.type === 'warning' && <AlertTriangle size={20} />}
              {toast.type === 'info' && <Clock size={20} />}
            </div>
            <div className="toast-content">
              <div className="toast-title">{toast.title}</div>
              <div className="toast-message">{toast.message}</div>
            </div>
            <button className="toast-close" onClick={() => removeToast(toast.id)} title="Dismiss notification">
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      {/* Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="modal-overlay" onClick={closeConfirmModal}>
          <div className="confirm-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={closeConfirmModal} title="Close">
              <X size={20} />
            </button>
            <div className={`modal-icon ${confirmModal.type}`}>
              {confirmModal.type === 'danger' && <AlertTriangle size={48} />}
              {confirmModal.type === 'warning' && <AlertTriangle size={48} />}
              {confirmModal.type === 'info' && <Shield size={48} />}
            </div>
            <h2 className="confirm-title">{confirmModal.title}</h2>
            <p className="confirm-message">{confirmModal.message}</p>
            <div className="modal-actions">
              <button className="btn-cancel" onClick={closeConfirmModal}>
                Cancel
              </button>
              <button 
                className={`btn-confirm btn-${confirmModal.type}`}
                onClick={confirmModal.onConfirm}
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
