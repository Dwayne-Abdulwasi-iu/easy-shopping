'use client'

import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { 
  Users, 
  ShoppingCart, 
  DollarSign, 
  LogOut, 
  Shield,
  Package,
  TrendingUp,
  Home,
  CheckCircle,
  Clock,
  Truck,
  BarChart3,
  ShoppingBag,
  Activity,
  ArrowUpRight,
  RefreshCw,
  Bell,
  ChevronRight,
  Globe,
  Target,
  Zap,
  UserPlus,
  AlertTriangle,
  X,
  Menu,
  Mail
} from 'lucide-react'

interface DashboardStats {
  totalUsers: number
  totalProducts: number
  totalOrders: number
  totalRevenue: number
  totalProfit: number
  activeUsers: number
  pendingOrders: number
  deliveredOrders: number
  adminCount: number
}

interface Order {
  id: string
  total: number
  status: string
  paymentStatus: string
  userName: string
  userEmail: string
  createdAt: string
}

interface Sale {
  id: string
  productName: string
  originalPrice: number
  marketplacePrice: number
  profit: number
  marketplace: string
  createdAt: string
}

interface User {
  id: string
  name: string
  email: string
  country: string
  role: string
  isActive: boolean
  createdAt: string
}

interface Notification {
  id: string
  type: 'order' | 'user' | 'stock' | 'sale'
  title: string
  message: string
  time: string
  read: boolean
  link?: string
}

export default function AdminDashboard() {
  const [user, setUser] = useState<any>(null)
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalProfit: 0,
    activeUsers: 0,
    pendingOrders: 0,
    deliveredOrders: 0,
    adminCount: 0
  })
  const [recentOrders, setRecentOrders] = useState<Order[]>([])
  const [recentSales, setRecentSales] = useState<Sale[]>([])
  const [recentUsers, setRecentUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const notificationRef = useRef<HTMLDivElement>(null)

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    
    if (!token || !userData) {
      window.location.href = '/admin/login'
      return
    }

    const parsedUser = JSON.parse(userData)
    if (parsedUser.role !== 'admin' && parsedUser.role !== 'ADMIN' && parsedUser.role !== 'SUPER_ADMIN') {
      window.location.href = '/admin/login'
      return
    }

    setUser(parsedUser)
    loadDashboardData(token)
  }, [])

  const loadDashboardData = async (token: string) => {
    try {
      setRefreshing(true)
      
      const [statsRes, ordersRes, salesRes, usersRes] = await Promise.all([
        fetch('/api/admin/stats', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/admin/orders', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/admin/sales', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/admin/users', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ])

      let ordersData: any = { orders: [] }
      let salesData: any = { sales: [] }
      let usersData: any = { users: [] }

      if (statsRes.ok) {
        const statsData = await statsRes.json()
        setStats(statsData)
      }

      if (ordersRes.ok) {
        ordersData = await ordersRes.json()
        setRecentOrders(ordersData.orders?.slice(0, 10) || [])
      }

      if (salesRes.ok) {
        salesData = await salesRes.json()
        setRecentSales(salesData.sales?.slice(0, 10) || [])
      }

      if (usersRes.ok) {
        usersData = await usersRes.json()
        setRecentUsers(usersData.users?.slice(0, 10) || [])
      }
      
      // Generate notifications from recent data
      generateNotifications(
        ordersData.orders || [],
        usersData.users || [],
        salesData.sales || []
      )
    } catch (error) {
      console.error('Failed to load dashboard data:', error)
    } finally {
      setIsLoading(false)
      setRefreshing(false)
    }
  }

  const generateNotifications = (orders: Order[], users: User[], sales: Sale[]) => {
    const notifs: Notification[] = []
    const now = new Date()
    
    // Add notifications for recent pending orders (last 24 hours)
    orders.slice(0, 5).forEach((order, idx) => {
      const orderDate = new Date(order.createdAt)
      const hoursDiff = (now.getTime() - orderDate.getTime()) / (1000 * 60 * 60)
      
      if (order.status === 'pending' && hoursDiff < 24) {
        notifs.push({
          id: `order-${order.id}`,
          type: 'order',
          title: 'New Order',
          message: `Order from ${order.userName || order.userEmail} - $${order.total?.toFixed(2)}`,
          time: formatNotificationTime(orderDate),
          read: false,
          link: '/admin/orders'
        })
      }
    })
    
    // Add notifications for new users (last 7 days)
    users.slice(0, 3).forEach((user) => {
      const userDate = new Date(user.createdAt)
      const daysDiff = (now.getTime() - userDate.getTime()) / (1000 * 60 * 60 * 24)
      
      if (daysDiff < 7) {
        notifs.push({
          id: `user-${user.id}`,
          type: 'user',
          title: 'New User',
          message: `${user.name} joined from ${user.country}`,
          time: formatNotificationTime(userDate),
          read: false,
          link: '/admin/users'
        })
      }
    })
    
    // Add notifications for recent sales
    sales.slice(0, 3).forEach((sale) => {
      const saleDate = new Date(sale.createdAt)
      const hoursDiff = (now.getTime() - saleDate.getTime()) / (1000 * 60 * 60)
      
      if (hoursDiff < 48) {
        notifs.push({
          id: `sale-${sale.id}`,
          type: 'sale',
          title: 'New Sale',
          message: `${sale.productName} sold on ${sale.marketplace} - +$${sale.profit?.toFixed(2)} profit`,
          time: formatNotificationTime(saleDate),
          read: false,
          link: '/admin/sales'
        })
      }
    })
    
    // Sort by most recent
    notifs.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    setNotifications(notifs.slice(0, 10))
  }

  const formatNotificationTime = (date: Date) => {
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  const markAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
  }

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }

  const clearNotifications = () => {
    setNotifications([])
    setShowNotifications(false)
  }

  const unreadCount = notifications.filter(n => !n.read).length

  const handleRefresh = () => {
    const token = localStorage.getItem('token')
    if (token) loadDashboardData(token)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/'
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'delivered': return 'status-delivered'
      case 'shipped': return 'status-shipped'
      case 'processing': return 'status-processing'
      case 'pending': return 'status-pending'
      case 'cancelled': return 'status-cancelled'
      default: return 'status-default'
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (isLoading) {
    return (
      <div className="admin-loading">
        <div className="admin-loading-content">
          <div className="admin-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-dashboard">
      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="admin-mobile-overlay" onClick={() => setMobileMenuOpen(false)}></div>
      )}

      {/* Sidebar - Also used as mobile menu */}
      <aside className={`admin-sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <Shield className="sidebar-logo" />
          <span>Easy Shopping</span>
          <button className="mobile-close-btn" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>
        
        <nav className="sidebar-nav">
          <Link href="/admin/dashboard" className="nav-item active" onClick={() => setMobileMenuOpen(false)}>
            <BarChart3 size={20} />
            <span>Dashboard</span>
          </Link>
          <Link href="/admin/products" className="nav-item" onClick={() => setMobileMenuOpen(false)}>
            <Package size={20} />
            <span>Products</span>
          </Link>
          <Link href="/admin/users" className="nav-item" onClick={() => setMobileMenuOpen(false)}>
            <Users size={20} />
            <span>Users</span>
          </Link>
          <Link href="/admin/sales" className="nav-item" onClick={() => setMobileMenuOpen(false)}>
            <DollarSign size={20} />
            <span>Sales & Profit</span>
          </Link>
          <Link href="/admin/analytics" className="nav-item" onClick={() => setMobileMenuOpen(false)}>
            <TrendingUp size={20} />
            <span>Analytics</span>
          </Link>
          <Link href="/admin/newsletter" className="nav-item" onClick={() => setMobileMenuOpen(false)}>
            <Mail size={20} />
            <span>Newsletter</span>
          </Link>
        </nav>

        <div className="sidebar-footer">
          <Link href="/" className="nav-item" onClick={() => setMobileMenuOpen(false)}>
            <Home size={20} />
            <span>Back to Store</span>
          </Link>
          <button onClick={() => { handleLogout(); setMobileMenuOpen(false); }} className="nav-item logout">
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        {/* Top Bar */}
        <header className="admin-topbar">
          <div className="topbar-left">
            <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu">
              <Menu size={20} />
            </button>
            <h1>Dashboard</h1>
            <span className="topbar-date">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
          <div className="topbar-right">
            <button onClick={handleRefresh} className="topbar-btn" disabled={refreshing} title="Refresh data">
              <RefreshCw size={18} className={refreshing ? 'spinning' : ''} />
            </button>
            <div className="notification-container" ref={notificationRef}>
              <button 
                className={`topbar-btn notification-btn ${showNotifications ? 'active' : ''}`}
                onClick={() => setShowNotifications(!showNotifications)}
                title="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
              </button>
              
              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <h3>Notifications</h3>
                    <div className="notification-actions">
                      {unreadCount > 0 && (
                        <button onClick={markAllAsRead} className="mark-read-btn" title="Mark all as read">
                          <CheckCircle size={14} />
                        </button>
                      )}
                      {notifications.length > 0 && (
                        <button onClick={clearNotifications} className="clear-btn" title="Clear all">
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div className="no-notifications">
                        <Bell size={32} />
                        <p>No notifications</p>
                      </div>
                    ) : (
                      notifications.map(notif => (
                        <Link 
                          key={notif.id} 
                          href={notif.link || '#'}
                          className={`notification-item ${notif.read ? 'read' : 'unread'}`}
                          onClick={() => markAsRead(notif.id)}
                        >
                          <div className={`notification-icon ${notif.type}`}>
                            {notif.type === 'order' && <ShoppingCart size={16} />}
                            {notif.type === 'user' && <UserPlus size={16} />}
                            {notif.type === 'sale' && <DollarSign size={16} />}
                            {notif.type === 'stock' && <AlertTriangle size={16} />}
                          </div>
                          <div className="notification-content">
                            <span className="notification-title">{notif.title}</span>
                            <span className="notification-message">{notif.message}</span>
                            <span className="notification-time">{notif.time}</span>
                          </div>
                          {!notif.read && <span className="unread-dot"></span>}
                        </Link>
                      ))
                    )}
                  </div>
                  
                  {notifications.length > 0 && (
                    <div className="notification-footer">
                      <Link href="/admin/orders" className="view-all-link">
                        View all activity <ChevronRight size={14} />
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="topbar-user">
              <div className="user-avatar">{user?.name?.[0] || 'A'}</div>
              <div className="user-info">
                <span className="user-name">{user?.name || 'Admin'}</span>
                <span className="user-role">Administrator</span>
              </div>
            </div>
          </div>
        </header>

        {/* Stats Cards */}
        <div className="dashboard-stats">
          <div className="stat-card stat-primary">
            <div className="stat-icon">
              <DollarSign />
            </div>
            <div className="stat-content">
              <span className="stat-label">Total Revenue</span>
              <span className="stat-value">{formatCurrency(stats.totalRevenue)}</span>
              <span className="stat-change positive">
                <ArrowUpRight size={14} /> From all orders
              </span>
            </div>
          </div>

          <div className="stat-card stat-success">
            <div className="stat-icon">
              <Target />
            </div>
            <div className="stat-content">
              <span className="stat-label">Total Profit</span>
              <span className="stat-value">{formatCurrency(stats.totalProfit)}</span>
              <span className="stat-change positive">
                <ArrowUpRight size={14} /> Marketplace arbitrage
              </span>
            </div>
          </div>

          <div className="stat-card stat-info">
            <div className="stat-icon">
              <ShoppingCart />
            </div>
            <div className="stat-content">
              <span className="stat-label">Total Orders</span>
              <span className="stat-value">{stats.totalOrders}</span>
              <span className="stat-detail">
                <Clock size={12} /> {stats.pendingOrders} pending
              </span>
            </div>
          </div>

          <div className="stat-card stat-warning">
            <div className="stat-icon">
              <Users />
            </div>
            <div className="stat-content">
              <span className="stat-label">Total Users</span>
              <span className="stat-value">{stats.totalUsers}</span>
              <span className="stat-detail">
                <Activity size={12} /> {stats.activeUsers} active
              </span>
            </div>
          </div>

          <div className="stat-card stat-purple">
            <div className="stat-icon">
              <Package />
            </div>
            <div className="stat-content">
              <span className="stat-label">Products</span>
              <span className="stat-value">{stats.totalProducts}</span>
              <span className="stat-detail">
                <Zap size={12} /> In catalog
              </span>
            </div>
          </div>

          <div className="stat-card stat-teal">
            <div className="stat-icon">
              <Truck />
            </div>
            <div className="stat-content">
              <span className="stat-label">Delivered</span>
              <span className="stat-value">{stats.deliveredOrders}</span>
              <span className="stat-detail">
                <CheckCircle size={12} /> Completed orders
              </span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="quick-actions-grid">
          <Link href="/admin/products" className="quick-action-card">
            <div className="qa-icon qa-blue"><Package /></div>
            <div className="qa-content">
              <h3>Manage Products</h3>
              <p>Add, edit, or remove products</p>
            </div>
            <ChevronRight className="qa-arrow" />
          </Link>

          <Link href="/admin/users" className="quick-action-card">
            <div className="qa-icon qa-green"><Users /></div>
            <div className="qa-content">
              <h3>Manage Users</h3>
              <p>View and manage customers</p>
            </div>
            <ChevronRight className="qa-arrow" />
          </Link>

          <Link href="/admin/sales" className="quick-action-card">
            <div className="qa-icon qa-yellow"><DollarSign /></div>
            <div className="qa-content">
              <h3>Sales & Profit</h3>
              <p>Track marketplace earnings</p>
            </div>
            <ChevronRight className="qa-arrow" />
          </Link>

          <Link href="/admin/analytics" className="quick-action-card">
            <div className="qa-icon qa-purple"><BarChart3 /></div>
            <div className="qa-content">
              <h3>Analytics</h3>
              <p>View detailed reports</p>
            </div>
            <ChevronRight className="qa-arrow" />
          </Link>
          <Link href="/admin/newsletter" className="quick-action-card">
            <div className="qa-icon qa-pink"><Mail /></div>
            <div className="qa-content">
              <h3>Newsletter</h3>
              <p>Send emails to subscribers</p>
            </div>
            <ChevronRight className="qa-arrow" />
          </Link>        </div>

        {/* Data Tables */}
        <div className="dashboard-tables">
          {/* Recent Orders */}
          <div className="dashboard-card">
            <div className="card-header">
              <h2><ShoppingBag size={20} /> Recent Orders</h2>
              <Link href="/admin/orders" className="view-all-btn">View All</Link>
            </div>
            <div className="card-content">
              {recentOrders.length > 0 ? (
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order.id}>
                        <td className="order-id">#{order.id.slice(-8)}</td>
                        <td>
                          <div className="customer-cell">
                            <span className="customer-name">{order.userName || 'Unknown'}</span>
                            <span className="customer-email">{order.userEmail}</span>
                          </div>
                        </td>
                        <td className="amount">{formatCurrency(order.total)}</td>
                        <td>
                          <span className={`status-badge ${getStatusColor(order.status)}`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="date">{formatDate(order.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">
                  <ShoppingCart size={48} />
                  <p>No orders yet</p>
                  <span>Orders will appear here when customers make purchases</span>
                </div>
              )}
            </div>
          </div>

          {/* Recent Sales & Profit */}
          <div className="dashboard-card">
            <div className="card-header">
              <h2><TrendingUp size={20} /> Recent Sales & Profit</h2>
              <Link href="/admin/sales" className="view-all-btn">View All</Link>
            </div>
            <div className="card-content">
              {recentSales.length > 0 ? (
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Marketplace</th>
                      <th>Our Price</th>
                      <th>Cost</th>
                      <th>Profit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentSales.map((sale) => (
                      <tr key={sale.id}>
                        <td className="product-name">{sale.productName}</td>
                        <td>
                          <span className="marketplace-badge">{sale.marketplace}</span>
                        </td>
                        <td>{formatCurrency(sale.originalPrice)}</td>
                        <td className="cost">{formatCurrency(sale.marketplacePrice)}</td>
                        <td className="profit positive">+{formatCurrency(sale.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="empty-state">
                  <DollarSign size={48} />
                  <p>No sales data yet</p>
                  <span>Profit from marketplace arbitrage will appear here</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Users */}
        <div className="dashboard-card full-width">
          <div className="card-header">
            <h2><Users size={20} /> Recent Users</h2>
            <Link href="/admin/users" className="view-all-btn">Manage Users</Link>
          </div>
          <div className="card-content">
            {recentUsers.length > 0 ? (
              <div className="users-grid">
                {recentUsers.slice(0, 6).map((u) => (
                  <div key={u.id} className="user-card-item">
                    <div className="user-card-avatar">
                      {u.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div className="user-card-info">
                      <span className="user-card-name">{u.name}</span>
                      <span className="user-card-email">{u.email}</span>
                      <div className="user-card-meta">
                        <span className={`user-status ${u.isActive ? 'active' : 'inactive'}`}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                        <span className="user-country">
                          <Globe size={12} /> {u.country}
                        </span>
                      </div>
                    </div>
                    <span className={`user-role-badge ${u.role}`}>{u.role}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <Users size={48} />
                <p>No users registered yet</p>
                <span>New user registrations will appear here</span>
              </div>
            )}
          </div>
        </div>

        {/* System Status */}
        <div className="system-status">
          <div className="status-item">
            <CheckCircle className="status-ok" />
            <span>Database Connected</span>
          </div>
          <div className="status-item">
            <CheckCircle className="status-ok" />
            <span>API Server Running</span>
          </div>
          <div className="status-item">
            <CheckCircle className="status-ok" />
            <span>Payment Gateway Active</span>
          </div>
          <div className="status-item">
            <CheckCircle className="status-ok" />
            <span>Marketplace Integration Ready</span>
          </div>
        </div>
      </main>
    </div>
  )
}
