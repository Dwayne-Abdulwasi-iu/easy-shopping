"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Home, DollarSign, TrendingUp, Package, MapPin, Clock, Store, RefreshCw, Search, Filter, Shield, BarChart3, Users, LogOut } from 'lucide-react'

interface Sale {
  id: string
  orderId: string
  userId: string
  productId: string
  productName: string
  originalPrice: number
  marketplacePrice: number
  profit: number
  marketplace: string
  customerPaid: number
  quantity: number
  location: {
    country?: string
    city?: string
    address?: string
  }
  createdAt: string
}

interface SalesStats {
  totalSales: number
  totalRevenue: number
  totalProfit: number
  totalMarketplaceCost: number
  profitMargin: string
  marketplaceBreakdown: {
    [key: string]: { count: number; profit: number; revenue: number }
  }
}

export default function AdminSalesPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [stats, setStats] = useState<SalesStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterMarketplace, setFilterMarketplace] = useState('all')

  useEffect(() => {
    loadSales()
  }, [])

  const loadSales = async () => {
    setIsLoading(true)
    try {
      const token = localStorage.getItem('token')
      const res = await fetch('http://localhost:5000/api/admin/sales', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (res.ok) {
        const data = await res.json()
        setSales(data.sales || [])
        setStats(data.stats || null)
      }
    } catch (error) {
      console.error('Failed to load sales:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '/'
  }

  const filteredSales = sales.filter(sale => {
    const matchesSearch = sale.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          sale.orderId.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesMarketplace = filterMarketplace === 'all' || sale.marketplace === filterMarketplace
    return matchesSearch && matchesMarketplace
  })

  const marketplaces = Array.from(new Set(sales.map(s => s.marketplace)))

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="admin-dashboard">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <Shield className="sidebar-logo" />
          <span>Easy Shopping</span>
        </div>
        
        <nav className="sidebar-nav">
          <Link href="/admin/dashboard" className="nav-item">
            <BarChart3 size={20} />
            <span>Dashboard</span>
          </Link>
          <Link href="/admin/products" className="nav-item">
            <Package size={20} />
            <span>Products</span>
          </Link>
          <Link href="/admin/users" className="nav-item">
            <Users size={20} />
            <span>Users</span>
          </Link>
          <Link href="/admin/sales" className="nav-item active">
            <DollarSign size={20} />
            <span>Sales & Profit</span>
          </Link>
          <Link href="/admin/analytics" className="nav-item">
            <TrendingUp size={20} />
            <span>Analytics</span>
          </Link>
        </nav>

        <div className="sidebar-footer">
          <Link href="/" className="nav-item">
            <Home size={20} />
            <span>Back to Store</span>
          </Link>
          <button onClick={handleLogout} className="nav-item logout">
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
            <h1><DollarSign size={24} /> Sales Dashboard</h1>
            <span className="topbar-date">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </div>
          <div className="topbar-right">
            <button onClick={loadSales} className="topbar-btn" disabled={isLoading} title="Refresh data">
              <RefreshCw size={18} className={isLoading ? 'spinning' : ''} />
            </button>
          </div>
        </header>

        <div className="admin-content">

        {/* Stats Cards */}
        {stats && (
          <div className="sales-stats-grid">
            <div className="stat-card revenue">
              <div className="stat-icon"><DollarSign size={24} /></div>
              <div className="stat-content">
                <h3>Total Revenue</h3>
                <p className="stat-value">${stats.totalRevenue.toFixed(2)}</p>
                <span className="stat-label">Customer payments</span>
              </div>
            </div>
            <div className="stat-card profit">
              <div className="stat-icon"><TrendingUp size={24} /></div>
              <div className="stat-content">
                <h3>Total Profit</h3>
                <p className="stat-value profit-value">${stats.totalProfit.toFixed(2)}</p>
                <span className="stat-label">{stats.profitMargin}% margin</span>
              </div>
            </div>
            <div className="stat-card cost">
              <div className="stat-icon"><Store size={24} /></div>
              <div className="stat-content">
                <h3>Marketplace Cost</h3>
                <p className="stat-value">${stats.totalMarketplaceCost.toFixed(2)}</p>
                <span className="stat-label">Paid to suppliers</span>
              </div>
            </div>
            <div className="stat-card orders">
              <div className="stat-icon"><Package size={24} /></div>
              <div className="stat-content">
                <h3>Total Sales</h3>
                <p className="stat-value">{stats.totalSales}</p>
                <span className="stat-label">Completed transactions</span>
              </div>
            </div>
          </div>
        )}

        {/* Marketplace Breakdown */}
        {stats && stats.marketplaceBreakdown && Object.keys(stats.marketplaceBreakdown).length > 0 && (
          <div className="marketplace-breakdown">
            <h2><Store size={20} /> Profit by Marketplace</h2>
            <div className="marketplace-cards">
              {Object.entries(stats.marketplaceBreakdown).map(([marketplace, data]) => (
                <div key={marketplace} className="marketplace-card">
                  <h4>{marketplace}</h4>
                  <div className="mp-stats">
                    <div className="mp-stat">
                      <span className="label">Sales</span>
                      <span className="value">{data.count}</span>
                    </div>
                    <div className="mp-stat">
                      <span className="label">Revenue</span>
                      <span className="value">${data.revenue.toFixed(2)}</span>
                    </div>
                    <div className="mp-stat profit">
                      <span className="label">Profit</span>
                      <span className="value">${data.profit.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="sales-filters">
          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search by product or order ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="filter-box">
            <Filter size={18} />
            <select
              value={filterMarketplace}
              onChange={(e) => setFilterMarketplace(e.target.value)}
              title="Filter by marketplace"
            >
              <option value="all">All Marketplaces</option>
              {marketplaces.map(mp => (
                <option key={mp} value={mp}>{mp}</option>
              ))}
            </select>
          </div>
          <button className="refresh-btn" onClick={loadSales} title="Refresh">
            <RefreshCw size={18} className={isLoading ? 'spin' : ''} />
          </button>
        </div>

        {/* Sales Table */}
        <div className="sales-table-container">
          <h2>Sales History</h2>
          {isLoading ? (
            <div className="loading-state">
              <RefreshCw size={32} className="spin" />
              <p>Loading sales data...</p>
            </div>
          ) : filteredSales.length === 0 ? (
            <div className="empty-state">
              <Package size={48} />
              <p>No sales found</p>
            </div>
          ) : (
            <table className="sales-table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Product</th>
                  <th>Original Price</th>
                  <th>Marketplace</th>
                  <th>Marketplace Price</th>
                  <th>Customer Paid</th>
                  <th>Profit</th>
                  <th>Location</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.map(sale => (
                  <tr key={sale.id}>
                    <td className="date-cell">
                      <Clock size={14} />
                      {formatDate(sale.createdAt)}
                    </td>
                    <td className="product-cell">
                      <div className="product-name">{sale.productName}</div>
                      <div className="order-id">Order: {sale.orderId}</div>
                    </td>
                    <td className="price-cell original">
                      ${sale.originalPrice.toFixed(2)}
                      {sale.quantity > 1 && <span className="qty">×{sale.quantity}</span>}
                    </td>
                    <td className="marketplace-cell">
                      <span className={`marketplace-badge ${sale.marketplace.toLowerCase().replace(/\s+/g, '-')}`}>
                        {sale.marketplace}
                      </span>
                    </td>
                    <td className="price-cell marketplace">
                      ${sale.marketplacePrice.toFixed(2)}
                    </td>
                    <td className="price-cell customer">
                      ${sale.customerPaid.toFixed(2)}
                    </td>
                    <td className="profit-cell">
                      <span className={`profit-badge ${sale.profit > 0 ? 'positive' : 'zero'}`}>
                        +${sale.profit.toFixed(2)}
                      </span>
                    </td>
                    <td className="location-cell">
                      <MapPin size={14} />
                      {sale.location.city && sale.location.country 
                        ? `${sale.location.city}, ${sale.location.country}`
                        : sale.location.country || 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        </div>
      </main>
    </div>
  )
}
