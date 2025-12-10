"use client"

import Link from 'next/link'
import { useEffect, useState, useMemo } from 'react'
import { ArrowLeft, TrendingUp, DollarSign, ShoppingCart, Users, Package, BarChart3, PieChart, Activity, Home, Search, X } from 'lucide-react'

interface AnalyticsData {
  totalRevenue: number
  totalOrders: number
  totalUsers: number
  totalProducts: number
  revenueGrowth: number
  orderGrowth: number
  topProducts: { name: string; sales: number }[]
  recentOrders: { id: string; total: number; status: string; date: string }[]
  salesByCategory: { category: string; amount: number }[]
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [orderSearchQuery, setOrderSearchQuery] = useState('')

  // Filter orders based on search query
  const filteredOrders = useMemo(() => {
    if (!data?.recentOrders) return []
    if (!orderSearchQuery.trim()) return data.recentOrders
    const query = orderSearchQuery.toLowerCase()
    return data.recentOrders.filter(order =>
      order.id.toLowerCase().includes(query) ||
      order.status.toLowerCase().includes(query) ||
      order.date.toLowerCase().includes(query) ||
      order.total.toString().includes(query)
    )
  }, [data?.recentOrders, orderSearchQuery])

  useEffect(() => {
    fetchAnalytics()
  }, [])

  async function fetchAnalytics() {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('http://localhost:5000/api/admin/stats', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      if (res.ok) {
        const stats = await res.json()
        setData({
          totalRevenue: stats.totalRevenue || 0,
          totalOrders: stats.totalOrders || 0,
          totalUsers: stats.totalUsers || 0,
          totalProducts: stats.totalProducts || 0,
          revenueGrowth: 12.5,
          orderGrowth: 8.3,
          topProducts: [
            { name: 'Premium Headphones', sales: 152 },
            { name: 'Smart Watch', sales: 98 },
            { name: 'Running Shoes', sales: 87 },
            { name: 'Camera Lens', sales: 64 },
          ],
          recentOrders: stats.recentOrders || [],
          salesByCategory: [
            { category: 'Electronics', amount: 45000 },
            { category: 'Fashion', amount: 32000 },
            { category: 'Accessories', amount: 28000 },
            { category: 'Home', amount: 18000 },
          ]
        })
      }
    } catch (e) {
      console.error('Failed to fetch analytics:', e)
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="admin-page">
        <div className="products-loading">
          <div className="spinner-fancy"></div>
          <p>Loading analytics...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-page">
      {/* Navigation */}
      <nav className="nav nav-glass">
        <div className="container">
          <div className="nav-inner">
            <Link href="/admin/dashboard" className="back-link">
              <ArrowLeft size={20} />
              <span>Back to Dashboard</span>
            </Link>
            <div className="brand">
              <div className="brand-icon-wrap">
                <BarChart3 size={28} />
              </div>
              <div>
                <div className="brand-name">Analytics</div>
                <div className="tag">Admin Panel</div>
              </div>
            </div>
            <Link href="/" className="btn btn-outline btn-icon">
              <Home size={18} /> Home
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="admin-main">
        <div className="container">
          <h1 className="admin-page-title">Analytics Overview</h1>

          {/* Stats Cards */}
          <div className="analytics-stats-grid">
            <div className="analytics-stat-card">
              <div className="stat-icon stat-icon-green">
                <DollarSign size={24} />
              </div>
              <div className="stat-content">
                <div className="stat-value">${data?.totalRevenue?.toLocaleString() || 0}</div>
                <div className="stat-label">Total Revenue</div>
                <div className="stat-change positive">+{data?.revenueGrowth}% from last month</div>
              </div>
            </div>
            <div className="analytics-stat-card">
              <div className="stat-icon stat-icon-blue">
                <ShoppingCart size={24} />
              </div>
              <div className="stat-content">
                <div className="stat-value">{data?.totalOrders || 0}</div>
                <div className="stat-label">Total Orders</div>
                <div className="stat-change positive">+{data?.orderGrowth}% from last month</div>
              </div>
            </div>
            <div className="analytics-stat-card">
              <div className="stat-icon stat-icon-purple">
                <Users size={24} />
              </div>
              <div className="stat-content">
                <div className="stat-value">{data?.totalUsers || 0}</div>
                <div className="stat-label">Total Users</div>
                <div className="stat-change positive">+5.2% from last month</div>
              </div>
            </div>
            <div className="analytics-stat-card">
              <div className="stat-icon stat-icon-yellow">
                <Package size={24} />
              </div>
              <div className="stat-content">
                <div className="stat-value">{data?.totalProducts || 0}</div>
                <div className="stat-label">Total Products</div>
                <div className="stat-change neutral">No change</div>
              </div>
            </div>
          </div>

          {/* Charts Section */}
          <div className="analytics-charts-grid">
            {/* Top Products */}
            <div className="analytics-card">
              <div className="analytics-card-header">
                <h3><TrendingUp size={20} /> Top Selling Products</h3>
              </div>
              <div className="analytics-card-body">
                <ul className="top-products-list">
                  {data?.topProducts.map((product, i) => (
                    <li key={i} className="top-product-item">
                      <span className="product-rank">#{i + 1}</span>
                      <span className="product-name">{product.name}</span>
                      <span className="product-sales">{product.sales} sales</span>
                      <div className="product-bar">
                        <div 
                          className="product-bar-fill" 
                          style={{ width: `${(product.sales / 152) * 100}%` }}
                        ></div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Sales by Category */}
            <div className="analytics-card">
              <div className="analytics-card-header">
                <h3><PieChart size={20} /> Sales by Category</h3>
              </div>
              <div className="analytics-card-body">
                <ul className="category-sales-list">
                  {data?.salesByCategory.map((cat, i) => (
                    <li key={i} className="category-sales-item">
                      <div className="category-info">
                        <span className={`category-dot color-${i}`}></span>
                        <span className="category-name">{cat.category}</span>
                      </div>
                      <span className="category-amount">${cat.amount.toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
                <div className="category-chart">
                  {data?.salesByCategory.map((cat, i) => (
                    <div 
                      key={i}
                      className={`chart-segment color-${i}`}
                      style={{ 
                        width: `${(cat.amount / data.salesByCategory.reduce((a, b) => a + b.amount, 0)) * 100}%` 
                      }}
                    ></div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="analytics-card full-width">
            <div className="analytics-card-header">
              <h3><Activity size={20} /> Recent Orders</h3>
              <div className="analytics-order-search">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search by ID, status, date..."
                  value={orderSearchQuery}
                  onChange={(e) => setOrderSearchQuery(e.target.value)}
                  className="analytics-search-input"
                />
                {orderSearchQuery && (
                  <button 
                    className="search-clear-btn"
                    onClick={() => setOrderSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
            <div className="analytics-card-body">
              {filteredOrders.length > 0 ? (
                <table className="analytics-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.slice(0, 10).map((order, i) => (
                      <tr key={i}>
                        <td className="order-id">{order.id}</td>
                        <td>${order.total}</td>
                        <td>
                          <span className={`status-badge status-${order.status.toLowerCase()}`}>
                            {order.status}
                          </span>
                        </td>
                        <td>{order.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="no-data">
                  {orderSearchQuery ? `No orders matching "${orderSearchQuery}"` : 'No recent orders'}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
