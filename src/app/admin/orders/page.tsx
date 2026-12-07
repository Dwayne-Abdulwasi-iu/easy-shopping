"use client"

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { 
  Home, 
  Package, 
  Clock, 
  CheckCircle, 
  Truck, 
  RefreshCw,
  Search,
  ChevronDown,
  ChevronUp,
  Send,
  Copy,
  ShoppingCart,
  X,
  Check
} from 'lucide-react'

// Types
interface OrderItem {
  productName: string
  quantity: number
  price: number
  size?: string
  productId?: string
  product?: {
    id?: string
    name: string
    image: string
  }
}

interface SupplierOrder {
  supplier: string
  supplierOrderId?: string
  supplierCost: number
  trackingNumber?: string
  trackingUrl?: string
}

interface Order {
  _id: string
  user?: {
    firstName?: string
    lastName?: string
    email?: string
  }
  items: OrderItem[]
  total: number
  currency: string
  currencySymbol: string
  status: string
  fulfillmentStatus: string
  shippingAddress?: {
    street: string
    city: string
    state: string
    country: string
    zipCode: string
    phone?: string
  }
  paymentMethod: string
  paymentStatus: string
  supplierOrder?: SupplierOrder
  profit?: number
  profitMargin?: number
  trackingEmailSent?: boolean
  createdAt: string
}

// Placeholder image
const PLACEHOLDER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Crect fill='%23e5e7eb' width='60' height='60'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239ca3af' font-size='8'%3ENo Image%3C/text%3E%3C/svg%3E"

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null)
  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [copied, setCopied] = useState<string | null>(null)
  
  // Modal states
  const [showSupplierModal, setShowSupplierModal] = useState(false)
  const [showTrackingModal, setShowTrackingModal] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [submitting, setSubmitting] = useState(false)
  
  // Form states
  const [supplierForm, setSupplierForm] = useState({
    supplier: 'amazon',
    supplierOrderId: '',
    supplierCost: ''
  })
  const [trackingForm, setTrackingForm] = useState({
    trackingNumber: '',
    trackingUrl: '',
    estimatedDelivery: '',
    sendEmail: true
  })

  // Stats
  const [stats, setStats] = useState({
    unfulfilled: 0,
    ordered: 0,
    shipped: 0,
    delivered: 0
  })

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      const params = new URLSearchParams()
      if (filter !== 'all') params.append('fulfillmentStatus', filter)
      
      const res = await fetch(`/api/admin/orders?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      
      if (res.ok) {
        const data = await res.json()
        console.log('Orders data received:', data.orders?.[0])
        console.log('First item product:', data.orders?.[0]?.items?.[0]?.product)
        setOrders(data.orders || [])
        if (data.stats) {
          setStats({
            unfulfilled: data.stats.unfulfilled || 0,
            ordered: data.stats.ordered || 0,
            shipped: data.stats.shipped || 0,
            delivered: data.stats.delivered || 0
          })
        }
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchOrders()
  }, [filter])

  const copyAddress = (order: Order) => {
    const addr = order.shippingAddress
    if (!addr) return
    // Include phone in copied text if available
    const text = `${addr.street}, ${addr.city}, ${addr.state} ${addr.zipCode}, ${addr.country}${addr.phone ? `, Phone: ${addr.phone}` : ''}`
    navigator.clipboard.writeText(text)
    setCopied(order._id || 'copied')
    setTimeout(() => setCopied(null), 2000)
  }

  const handleMarkOrdered = async () => {
    if (!selectedOrder || !supplierForm.supplierCost) return
    setSubmitting(true)
    
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/admin/orders/${selectedOrder._id}/supplier`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          supplier: supplierForm.supplier,
          supplierOrderId: supplierForm.supplierOrderId,
          supplierCost: parseFloat(supplierForm.supplierCost)
        })
      })
      
      if (res.ok) {
        setShowSupplierModal(false)
        setSupplierForm({ supplier: 'amazon', supplierOrderId: '', supplierCost: '' })
        fetchOrders()
      }
    } catch (err) {
      console.error('Failed to mark as ordered:', err)
    }
    setSubmitting(false)
  }

  const handleAddTracking = async () => {
    if (!selectedOrder || !trackingForm.trackingNumber) return
    setSubmitting(true)
    
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/admin/orders/${selectedOrder._id}/tracking`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          trackingNumber: trackingForm.trackingNumber,
          trackingUrl: trackingForm.trackingUrl,
          estimatedDelivery: trackingForm.estimatedDelivery,
          sendEmail: trackingForm.sendEmail
        })
      })
      
      if (res.ok) {
        setShowTrackingModal(false)
        setTrackingForm({ trackingNumber: '', trackingUrl: '', estimatedDelivery: '', sendEmail: true })
        fetchOrders()
      }
    } catch (err) {
      console.error('Failed to add tracking:', err)
    }
    setSubmitting(false)
  }

  const handleMarkDelivered = async (orderId: string) => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`/api/admin/orders/${orderId}/delivered`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) fetchOrders()
    } catch (err) {
      console.error('Failed to mark delivered:', err)
    }
  }

  const filteredOrders = orders.filter(order => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (
      (order._id || '').toLowerCase().includes(term) ||
      order.user?.email?.toLowerCase().includes(term) ||
      order.items.some(item => item.productName.toLowerCase().includes(term))
    )
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'unfulfilled': return '#f59e0b'
      case 'ordered': return '#3b82f6'
      case 'shipped': return '#8b5cf6'
      case 'delivered': return '#10b981'
      default: return '#6b7280'
    }
  }

  // Generate search URL for a product
  const getSearchUrl = (productName: string, site: string) => {
    const encoded = encodeURIComponent(productName)
    switch (site) {
      case 'amazon': return `https://www.amazon.com/s?k=${encoded}`
      case 'ebay': return `https://www.ebay.com/sch/i.html?_nkw=${encoded}`
      case 'temu': return `https://www.temu.com/search_result.html?search_key=${encoded}`
      case 'aliexpress': return `https://www.aliexpress.com/wholesale?SearchText=${encoded}`
      case 'walmart': return `https://www.walmart.com/search?q=${encoded}`
      default: return '#'
    }
  }

  return (
    <div className="orders-page">
      {/* Header */}
      <div className="page-header">
        <div className="breadcrumb">
          <Link href="/admin/dashboard"><Home size={18} /></Link>
          <span>/</span>
          <span>Order Fulfillment</span>
        </div>
        <h1>Dropshipping Orders</h1>
        <p>Find cheaper products → Order from supplier → Track profits</p>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        {[
          { label: 'Unfulfilled', value: stats.unfulfilled, color: '#f59e0b', icon: Clock, key: 'unfulfilled' },
          { label: 'Ordered', value: stats.ordered, color: '#3b82f6', icon: ShoppingCart, key: 'ordered' },
          { label: 'Shipped', value: stats.shipped, color: '#8b5cf6', icon: Truck, key: 'shipped' },
          { label: 'Delivered', value: stats.delivered, color: '#10b981', icon: CheckCircle, key: 'delivered' }
        ].map(stat => (
          <div
            key={stat.key}
            className={`stat-card ${filter === stat.key ? 'active' : ''}`}
            onClick={() => setFilter(stat.key)}
            style={{ '--stat-color': stat.color } as React.CSSProperties}
          >
            <stat.icon size={22} />
            <span className="stat-value">{stat.value}</span>
            <span className="stat-label">{stat.label}</span>
          </div>
        ))}
      </div>

      {/* Search Bar */}
      <div className="search-bar">
        <Search size={18} />
        <input
          type="text"
          placeholder="Search orders, products, customers..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <button className={`filter-btn ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
          All
        </button>
        <button className="refresh-btn" onClick={fetchOrders}>
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Orders List */}
      <div className="orders-list">
        {loading ? (
          <div className="loading">
            <RefreshCw size={32} className="spin" />
            <p>Loading orders...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="empty">
            <Package size={48} />
            <p>No orders found</p>
          </div>
        ) : (
          filteredOrders.map((order, orderIndex) => {
            const orderId = order._id || `order-${orderIndex}`
            const isExpanded = expandedOrder === orderId
            const firstItem = order.items[0]
            const statusColor = getStatusColor(order.fulfillmentStatus || 'unfulfilled')
            
            return (
              <div key={orderId} className={`order-card ${isExpanded ? 'expanded' : ''}`}>
                {/* Order Header */}
                <div className="order-header" onClick={() => setExpandedOrder(isExpanded ? null : orderId)}>
                  <a 
                    href={`/products/${firstItem?.productId || firstItem?.product?.id || ''}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="product-thumb-link"
                  >
                    <img
                      src={firstItem?.product?.image || PLACEHOLDER}
                      alt={firstItem?.productName}
                      className="product-thumb"
                      onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER }}
                    />
                  </a>
                  
                  <div className="order-info">
                    <div className="order-top">
                      <span className="order-id">#{orderId.toString().slice(-6).toUpperCase()}</span>
                      <span className="status-badge" style={{ background: `${statusColor}20`, color: statusColor }}>
                        {order.fulfillmentStatus || 'unfulfilled'}
                      </span>
                      {order.trackingEmailSent && (
                        <span className="notified"><Send size={12} /> Notified</span>
                      )}
                    </div>
                    <div className="product-name">
                      {firstItem?.productName}
                      {order.items.length > 1 && <span className="more">+{order.items.length - 1} more</span>}
                    </div>
                  </div>

                  <div className="order-price">
                    <span className="total">{order.currencySymbol}{order.total?.toFixed(2)}</span>
                    <span className="date">{new Date(order.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
                  </div>

                  {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                </div>

                {/* Expanded Content */}
                {isExpanded && (
                  <div className="order-expanded">
                    {/* Items with Search Links */}
                    <div className="items-section">
                      <div className="section-title">
                        🔍 Find Cheaper - Click to search suppliers
                      </div>
                      {order.items.map((item, idx) => (
                        <div key={idx} className="item-row">
                          <a 
                            href={`/products/${item.productId || item.product?.id || ''}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="item-image-link"
                          >
                            <img
                              src={item.product?.image || PLACEHOLDER}
                              alt={item.productName}
                              className="item-image"
                              onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER }}
                            />
                          </a>
                          <div className="item-info">
                            <div className="item-name">{item.productName}</div>
                            <div className="item-meta">
                              Qty: {item.quantity} × ${item.price?.toFixed(2)} = <strong>${(item.quantity * item.price).toFixed(2)}</strong>
                              {item.size && <span> · Size: {item.size}</span>}
                            </div>
                          </div>
                          
                          {/* Search Links */}
                          <div className="search-links">
                            <a href={getSearchUrl(item.productName, 'amazon')} target="_blank" rel="noopener noreferrer" className="search-link amazon" title="Search Amazon">A</a>
                            <a href={getSearchUrl(item.productName, 'ebay')} target="_blank" rel="noopener noreferrer" className="search-link ebay" title="Search eBay">E</a>
                            <a href={getSearchUrl(item.productName, 'temu')} target="_blank" rel="noopener noreferrer" className="search-link temu" title="Search Temu">T</a>
                            <a href={getSearchUrl(item.productName, 'aliexpress')} target="_blank" rel="noopener noreferrer" className="search-link ali" title="Search AliExpress">Al</a>
                            <a href={getSearchUrl(item.productName, 'walmart')} target="_blank" rel="noopener noreferrer" className="search-link walmart" title="Search Walmart">W</a>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Shipping Info */}
                    <div className="shipping-section">
                      <div className="shipping-grid">
                        <div className="shipping-block">
                          <div className="block-label">CUSTOMER</div>
                          <div className="block-value">{order.user?.email || 'N/A'}</div>
                        </div>
                        <div className="shipping-block">
                          <div className="block-label">SHIP TO (copy for supplier checkout)</div>
                          <div className="block-value">
                            {order.shippingAddress?.street}, {order.shippingAddress?.city}, {order.shippingAddress?.zipCode}, {order.shippingAddress?.country}
                            {order.shippingAddress?.phone && (
                              <><br /><span style={{ color: '#64748b' }}>Phone: {order.shippingAddress.phone}</span></>
                            )}
                          </div>
                          <button className={`copy-btn ${copied === orderId ? 'copied' : ''}`} onClick={() => copyAddress(order)}>
                            {copied === orderId ? <><Check size={14} /> Copied!</> : <><Copy size={14} /> Copy Address</>}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Supplier Info */}
                    {order.supplierOrder && (
                      <div className="supplier-section">
                        <div className="supplier-info">
                          <span><strong>Supplier:</strong> {order.supplierOrder.supplier}</span>
                          {order.supplierOrder.supplierOrderId && <span><strong>Order:</strong> {order.supplierOrder.supplierOrderId}</span>}
                          <span><strong>Cost:</strong> ${order.supplierOrder.supplierCost?.toFixed(2)}</span>
                          {order.supplierOrder.trackingNumber && <span><strong>Tracking:</strong> {order.supplierOrder.trackingNumber}</span>}
                          {order.profit !== undefined && order.profit > 0 && (
                            <span className="profit"><strong>Profit:</strong> ${order.profit.toFixed(2)} ({order.profitMargin?.toFixed(0)}%)</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="actions-section">
                      {(!order.fulfillmentStatus || order.fulfillmentStatus === 'unfulfilled') && (
                        <button className="action-btn primary" onClick={() => { setSelectedOrder(order); setShowSupplierModal(true) }}>
                          <ShoppingCart size={16} /> Mark as Ordered from Supplier
                        </button>
                      )}
                      {order.fulfillmentStatus === 'ordered' && (
                        <button className="action-btn purple" onClick={() => { setSelectedOrder(order); setShowTrackingModal(true) }}>
                          <Truck size={16} /> Add Tracking Number
                        </button>
                      )}
                      {order.fulfillmentStatus === 'shipped' && (
                        <button className="action-btn green" onClick={() => handleMarkDelivered(orderId)}>
                          <CheckCircle size={16} /> Mark as Delivered
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Supplier Modal */}
      {showSupplierModal && selectedOrder && (
        <div className="modal-overlay" onClick={() => setShowSupplierModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Mark as Ordered</h2>
              <button onClick={() => setShowSupplierModal(false)}><X size={20} /></button>
            </div>
            
            <p className="modal-subtitle">Customer paid: <strong>${selectedOrder.total?.toFixed(2)}</strong></p>

            <div className="form-group">
              <label>Supplier</label>
              <select value={supplierForm.supplier} onChange={e => setSupplierForm({ ...supplierForm, supplier: e.target.value })}>
                <option value="amazon">Amazon</option>
                <option value="ebay">eBay</option>
                <option value="temu">Temu</option>
                <option value="aliexpress">AliExpress</option>
                <option value="walmart">Walmart</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label>Supplier Order ID (optional)</label>
              <input
                type="text"
                placeholder="e.g., 111-2345678-9012345"
                value={supplierForm.supplierOrderId}
                onChange={e => setSupplierForm({ ...supplierForm, supplierOrderId: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Your Cost (what you paid) *</label>
              <input
                type="number"
                step="0.01"
                placeholder="e.g., 25.99"
                value={supplierForm.supplierCost}
                onChange={e => setSupplierForm({ ...supplierForm, supplierCost: e.target.value })}
              />
              {supplierForm.supplierCost && (
                <div className="profit-preview">
                  Profit: <strong>${(selectedOrder.total - parseFloat(supplierForm.supplierCost)).toFixed(2)}</strong>
                  <span>({(((selectedOrder.total - parseFloat(supplierForm.supplierCost)) / selectedOrder.total) * 100).toFixed(0)}% margin)</span>
                </div>
              )}
            </div>

            <button className="submit-btn" onClick={handleMarkOrdered} disabled={!supplierForm.supplierCost || submitting}>
              {submitting ? 'Saving...' : 'Confirm Order Placed'}
            </button>
          </div>
        </div>
      )}

      {/* Tracking Modal */}
      {showTrackingModal && selectedOrder && (
        <div className="modal-overlay" onClick={() => setShowTrackingModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Add Tracking</h2>
              <button onClick={() => setShowTrackingModal(false)}><X size={20} /></button>
            </div>

            <div className="form-group">
              <label>Tracking Number *</label>
              <input
                type="text"
                placeholder="e.g., 1Z999AA10123456784"
                value={trackingForm.trackingNumber}
                onChange={e => setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Tracking URL (optional)</label>
              <input
                type="url"
                placeholder="https://..."
                value={trackingForm.trackingUrl}
                onChange={e => setTrackingForm({ ...trackingForm, trackingUrl: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label>Est. Delivery Date (optional)</label>
              <input
                type="date"
                value={trackingForm.estimatedDelivery}
                onChange={e => setTrackingForm({ ...trackingForm, estimatedDelivery: e.target.value })}
              />
            </div>

            <div className="form-group checkbox">
              <label>
                <input
                  type="checkbox"
                  checked={trackingForm.sendEmail}
                  onChange={e => setTrackingForm({ ...trackingForm, sendEmail: e.target.checked })}
                />
                Send tracking email to customer
              </label>
            </div>

            <button className="submit-btn purple" onClick={handleAddTracking} disabled={!trackingForm.trackingNumber || submitting}>
              {submitting ? 'Saving...' : 'Save & Notify Customer'}
            </button>
          </div>
        </div>
      )}

      <style jsx>{`
        .orders-page {
          min-height: 100vh;
          background: #f1f5f9;
          padding: 24px;
        }

        .page-header {
          margin-bottom: 24px;
        }

        .breadcrumb {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
          font-size: 14px;
          color: #6b7280;
        }

        .breadcrumb a {
          color: #6b7280;
          display: flex;
        }

        .page-header h1 {
          margin: 0;
          font-size: 28px;
          font-weight: 700;
          color: #111827;
        }

        .page-header p {
          margin: 4px 0 0;
          color: #6b7280;
          font-size: 14px;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          margin-bottom: 24px;
        }

        .stat-card {
          background: #fff;
          border: 2px solid var(--stat-color);
          border-radius: 12px;
          padding: 16px;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }

        .stat-card.active {
          background: var(--stat-color);
          color: #fff;
        }

        .stat-card svg {
          color: var(--stat-color);
        }

        .stat-card.active svg {
          color: #fff;
        }

        .stat-value {
          font-size: 28px;
          font-weight: 700;
        }

        .stat-label {
          font-size: 13px;
          opacity: 0.8;
        }

        .search-bar {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #fff;
          padding: 12px 16px;
          border-radius: 12px;
          margin-bottom: 20px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .search-bar input {
          flex: 1;
          border: none;
          outline: none;
          font-size: 14px;
        }

        .search-bar svg {
          color: #9ca3af;
        }

        .filter-btn, .refresh-btn {
          padding: 8px 16px;
          border: none;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          background: #f3f4f6;
          color: #374151;
        }

        .filter-btn.active {
          background: #111827;
          color: #fff;
        }

        .refresh-btn {
          padding: 8px;
          display: flex;
        }

        .orders-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .loading, .empty {
          text-align: center;
          padding: 60px;
          color: #6b7280;
        }

        .loading svg, .empty svg {
          margin-bottom: 16px;
          opacity: 0.5;
        }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .order-card {
          background: #fff;
          border-radius: 12px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          overflow: hidden;
          transition: all 0.2s;
        }

        .order-card.expanded {
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }

        .order-header {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 16px;
          cursor: pointer;
        }

        .order-header:hover {
          background: #f9fafb;
        }

        .product-thumb {
          width: 50px;
          height: 50px;
          border-radius: 8px;
          object-fit: cover;
          background: #f3f4f6;
        }

        .order-info {
          flex: 1;
        }

        .order-top {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 4px;
        }

        .order-id {
          font-weight: 700;
          color: #111827;
        }

        .status-badge {
          padding: 2px 10px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
        }

        .notified {
          color: #10b981;
          font-size: 12px;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .product-name {
          font-size: 14px;
          color: #374151;
        }

        .more {
          color: #9ca3af;
          margin-left: 4px;
        }

        .order-price {
          text-align: right;
        }

        .total {
          display: block;
          font-weight: 700;
          font-size: 16px;
          color: #111827;
        }

        .date {
          font-size: 12px;
          color: #9ca3af;
        }

        .order-header > svg {
          color: #9ca3af;
        }

        .order-expanded {
          padding: 0 16px 16px;
          border-top: 1px solid #e5e7eb;
        }

        .items-section {
          margin-top: 16px;
        }

        .section-title {
          font-size: 13px;
          font-weight: 600;
          color: #374151;
          margin-bottom: 12px;
        }

        .item-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          background: #f9fafb;
          border-radius: 8px;
          margin-bottom: 8px;
        }

        .item-image {
          width: 45px;
          height: 45px;
          border-radius: 6px;
          object-fit: cover;
          background: #e5e7eb;
        }

        .item-info {
          flex: 1;
        }

        .item-name {
          font-weight: 500;
          color: #111827;
          font-size: 14px;
        }

        .item-meta {
          font-size: 12px;
          color: #6b7280;
        }

        .search-links {
          display: flex;
          gap: 6px;
        }

        .search-link {
          width: 30px;
          height: 30px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 700;
          text-decoration: none;
          transition: transform 0.2s;
        }

        .search-link:hover {
          transform: scale(1.15);
        }

        .search-link.amazon { background: #ff990020; color: #ff9900; }
        .search-link.ebay { background: #0064d220; color: #0064d2; }
        .search-link.temu { background: #ff572220; color: #ff5722; }
        .search-link.ali { background: #e6200420; color: #e62004; }
        .search-link.walmart { background: #0071ce20; color: #0071ce; }

        .shipping-section {
          margin-top: 16px;
          padding: 12px;
          background: #eff6ff;
          border-radius: 8px;
        }

        .shipping-grid {
          display: grid;
          grid-template-columns: 1fr 2fr;
          gap: 16px;
        }

        .block-label {
          font-size: 10px;
          font-weight: 600;
          color: #1d4ed8;
          margin-bottom: 4px;
          text-transform: uppercase;
        }

        .block-value {
          font-size: 13px;
          color: #111827;
        }

        .copy-btn {
          margin-top: 8px;
          padding: 6px 12px;
          background: #dbeafe;
          color: #1d4ed8;
          border: none;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .copy-btn.copied {
          background: #10b981;
          color: #fff;
        }

        .supplier-section {
          margin-top: 12px;
          padding: 12px;
          background: #f0fdf4;
          border-radius: 8px;
          border: 1px solid #bbf7d0;
        }

        .supplier-info {
          display: flex;
          gap: 16px;
          flex-wrap: wrap;
          font-size: 13px;
          color: #166534;
        }

        .supplier-info .profit {
          font-weight: 600;
        }

        .actions-section {
          margin-top: 16px;
        }

        .action-btn {
          width: 100%;
          padding: 12px;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: all 0.2s;
        }

        .action-btn.primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: #fff;
        }

        .action-btn.purple {
          background: #8b5cf6;
          color: #fff;
        }

        .action-btn.green {
          background: #10b981;
          color: #fff;
        }

        .action-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        }

        /* Modal */
        .modal-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 20px;
        }

        .modal {
          background: #fff;
          border-radius: 16px;
          padding: 24px;
          width: 100%;
          max-width: 420px;
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .modal-header h2 {
          margin: 0;
          font-size: 18px;
          font-weight: 700;
        }

        .modal-header button {
          background: none;
          border: none;
          cursor: pointer;
          color: #6b7280;
        }

        .modal-subtitle {
          color: #6b7280;
          font-size: 14px;
          margin-bottom: 20px;
        }

        .modal-subtitle strong {
          color: #111827;
        }

        .form-group {
          margin-bottom: 16px;
        }

        .form-group label {
          display: block;
          font-size: 13px;
          font-weight: 500;
          margin-bottom: 6px;
          color: #374151;
        }

        .form-group input,
        .form-group select {
          width: 100%;
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 8px;
          font-size: 14px;
        }

        .form-group.checkbox label {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
        }

        .form-group.checkbox input {
          width: 16px;
          height: 16px;
        }

        .profit-preview {
          margin-top: 8px;
          padding: 8px 12px;
          background: #f0fdf4;
          border-radius: 6px;
          font-size: 13px;
          color: #166534;
        }

        .profit-preview span {
          color: #6b7280;
          margin-left: 8px;
        }

        .submit-btn {
          width: 100%;
          padding: 12px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: #fff;
          border: none;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
        }

        .submit-btn.purple {
          background: #8b5cf6;
        }

        .submit-btn:disabled {
          background: #d1d5db;
          cursor: not-allowed;
        }

        @media (max-width: 768px) {
          .stats-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .shipping-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  )
}
