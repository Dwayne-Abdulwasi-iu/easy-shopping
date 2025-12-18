"use client"

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { API_URL } from '@/config/api'
import Link from 'next/link'
import { MapPin, Plus, Edit2, Trash2, Check, X, ArrowLeft } from 'lucide-react'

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

export default function AddressesPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    country: '',
    postalCode: '',
    isDefault: false
  })

  useEffect(() => {
    if (!user) {
      router.push('/login')
      return
    }
    fetchAddresses()
  }, [user])

  const fetchAddresses = async () => {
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
      console.error('Failed to fetch addresses:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const token = localStorage.getItem('token')

    try {
      const url = editingId 
        ? `${API_URL}/api/addresses/${editingId}`
        : `${API_URL}/api/addresses`
      
      const method = editingId ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      })

      if (res.ok) {
        await fetchAddresses()
        setShowForm(false)
        setEditingId(null)
        setFormData({
          fullName: '',
          phone: '',
          address: '',
          city: '',
          state: '',
          country: '',
          postalCode: '',
          isDefault: false
        })
      }
    } catch (error) {
      console.error('Failed to save address:', error)
    }
  }

  const handleEdit = (address: Address) => {
    setFormData({
      fullName: address.fullName,
      phone: address.phone,
      address: address.address,
      city: address.city,
      state: address.state,
      country: address.country,
      postalCode: address.postalCode,
      isDefault: address.isDefault
    })
    setEditingId(address._id)
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this address?')) return

    try {
      const token = localStorage.getItem('token')
      await fetch(`${API_URL}/api/addresses/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      await fetchAddresses()
    } catch (error) {
      console.error('Failed to delete address:', error)
    }
  }

  const handleSetDefault = async (id: string) => {
    try {
      const token = localStorage.getItem('token')
      await fetch(`${API_URL}/api/addresses/${id}/default`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })
      await fetchAddresses()
    } catch (error) {
      console.error('Failed to set default address:', error)
    }
  }

  if (loading) {
    return <div className="loading-container">Loading...</div>
  }

  return (
    <div className="addresses-page">
      <div className="addresses-container">
        <div className="addresses-header">
          <Link href="/dashboard" className="back-btn">
            <ArrowLeft size={20} />
            Back to Dashboard
          </Link>
          <h1><MapPin size={28} /> My Addresses</h1>
          <button 
            className="btn-primary"
            onClick={() => {
              setShowForm(true)
              setEditingId(null)
              setFormData({
                fullName: '',
                phone: '',
                address: '',
                city: '',
                state: '',
                country: '',
                postalCode: '',
                isDefault: false
              })
            }}
          >
            <Plus size={20} /> Add New Address
          </button>
        </div>

        {showForm && (
          <div className="address-form-modal">
            <div className="address-form-container">
              <div className="form-header">
                <h2>{editingId ? 'Edit Address' : 'Add New Address'}</h2>
                <button onClick={() => setShowForm(false)} className="close-btn">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-row">
                  <input
                    type="text"
                    placeholder="Full Name *"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    required
                  />
                </div>

                <div className="form-row">
                  <input
                    type="tel"
                    placeholder="Phone Number *"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>

                <div className="form-row">
                  <input
                    type="text"
                    placeholder="Street Address *"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    required
                  />
                </div>

                <div className="form-row two-col">
                  <input
                    type="text"
                    placeholder="City *"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    required
                  />
                  <input
                    type="text"
                    placeholder="State/Province *"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    required
                  />
                </div>

                <div className="form-row two-col">
                  <select
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    required
                  >
                    <option value="">Select Country *</option>
                    <option value="US">United States</option>
                    <option value="GB">United Kingdom</option>
                    <option value="CA">Canada</option>
                    <option value="AU">Australia</option>
                    <option value="DE">Germany</option>
                    <option value="FR">France</option>
                    <option value="ES">Spain</option>
                    <option value="IT">Italy</option>
                    <option value="NL">Netherlands</option>
                    <option value="SE">Sweden</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Postal Code *"
                    value={formData.postalCode}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                    required
                  />
                </div>

                <div className="form-row checkbox-row">
                  <label>
                    <input
                      type="checkbox"
                      checked={formData.isDefault}
                      onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                    />
                    <span>Set as default address</span>
                  </label>
                </div>

                <div className="form-actions">
                  <button type="button" className="btn-secondary" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    {editingId ? 'Update Address' : 'Add Address'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div className="addresses-grid">
          {addresses.length === 0 ? (
            <div className="no-addresses">
              <MapPin size={64} />
              <h3>No saved addresses</h3>
              <p>Add your first address to make checkout faster</p>
              <button className="btn-primary" onClick={() => setShowForm(true)}>
                <Plus size={20} /> Add Address
              </button>
            </div>
          ) : (
            addresses.map((address) => (
              <div key={address._id} className={`address-card ${address.isDefault ? 'default' : ''}`}>
                {address.isDefault && (
                  <div className="default-badge">
                    <Check size={16} /> Default
                  </div>
                )}
                
                <div className="address-content">
                  <h3>{address.fullName}</h3>
                  <p className="address-line">{address.address}</p>
                  <p className="address-line">{address.city}, {address.state} {address.postalCode}</p>
                  <p className="address-line">{address.country}</p>
                  <p className="phone">📞 {address.phone}</p>
                </div>

                <div className="address-actions">
                  {!address.isDefault && (
                    <button
                      className="btn-set-default"
                      onClick={() => handleSetDefault(address._id)}
                    >
                      Set as Default
                    </button>
                  )}
                  <button
                    className="btn-icon"
                    onClick={() => handleEdit(address)}
                    title="Edit"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    className="btn-icon delete"
                    onClick={() => handleDelete(address._id)}
                    title="Delete"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <style jsx>{`
        .addresses-page {
          min-height: 100vh;
          padding: 2rem 1rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }

        .addresses-container {
          max-width: 1200px;
          margin: 0 auto;
        }

        .addresses-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 2rem;
          gap: 1rem;
          flex-wrap: wrap;
        }

        .addresses-header h1 {
          color: white;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin: 0;
        }

        .back-btn {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          color: white;
          text-decoration: none;
          padding: 0.5rem 1rem;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          transition: all 0.2s;
        }

        .back-btn:hover {
          background: rgba(255, 255, 255, 0.2);
        }

        .address-form-modal {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.7);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          padding: 1rem;
        }

        .address-form-container {
          background: white;
          border-radius: 16px;
          max-width: 600px;
          width: 100%;
          max-height: 90vh;
          overflow-y: auto;
        }

        .form-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1.5rem;
          border-bottom: 1px solid #e5e7eb;
        }

        .form-header h2 {
          margin: 0;
          color: #1f2937;
        }

        .close-btn {
          background: none;
          border: none;
          cursor: pointer;
          color: #6b7280;
          padding: 0.5rem;
          transition: color 0.2s;
        }

        .close-btn:hover {
          color: #1f2937;
        }

        form {
          padding: 1.5rem;
        }

        .form-row {
          margin-bottom: 1rem;
        }

        .form-row.two-col {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
        }

        .form-row input,
        .form-row select {
          width: 100%;
          padding: 0.75rem;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          font-size: 14px;
        }

        .checkbox-row label {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          cursor: pointer;
        }

        .checkbox-row input[type="checkbox"] {
          width: auto;
          margin: 0;
        }

        .form-actions {
          display: flex;
          gap: 1rem;
          justify-content: flex-end;
          margin-top: 1.5rem;
        }

        .addresses-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 1.5rem;
        }

        .no-addresses {
          grid-column: 1 / -1;
          text-align: center;
          padding: 3rem;
          background: rgba(255, 255, 255, 0.1);
          border-radius: 16px;
          color: white;
        }

        .no-addresses h3 {
          margin: 1rem 0 0.5rem;
        }

        .no-addresses p {
          opacity: 0.8;
          margin-bottom: 1.5rem;
        }

        .address-card {
          background: white;
          border-radius: 12px;
          padding: 1.5rem;
          position: relative;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .address-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
        }

        .address-card.default {
          border: 2px solid #8b5cf6;
        }

        .default-badge {
          position: absolute;
          top: 1rem;
          right: 1rem;
          background: #8b5cf6;
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 999px;
          font-size: 0.75rem;
          display: flex;
          align-items: center;
          gap: 0.25rem;
        }

        .address-content h3 {
          margin: 0 0 0.5rem;
          color: #1f2937;
        }

        .address-line {
          margin: 0.25rem 0;
          color: #6b7280;
          font-size: 0.9rem;
        }

        .phone {
          margin-top: 0.75rem;
          color: #8b5cf6;
          font-weight: 500;
        }

        .address-actions {
          display: flex;
          gap: 0.5rem;
          margin-top: 1rem;
          padding-top: 1rem;
          border-top: 1px solid #e5e7eb;
        }

        .btn-set-default {
          flex: 1;
          background: #f3f4f6;
          border: none;
          padding: 0.5rem 1rem;
          border-radius: 8px;
          font-size: 0.85rem;
          cursor: pointer;
          transition: background 0.2s;
        }

        .btn-set-default:hover {
          background: #e5e7eb;
        }

        .btn-icon {
          background: #f3f4f6;
          border: none;
          padding: 0.5rem;
          border-radius: 8px;
          cursor: pointer;
          transition: background 0.2s;
          color: #6b7280;
        }

        .btn-icon:hover {
          background: #e5e7eb;
          color: #1f2937;
        }

        .btn-icon.delete:hover {
          background: #fee2e2;
          color: #dc2626;
        }

        @media (max-width: 768px) {
          .addresses-header {
            flex-direction: column;
            align-items: stretch;
          }

          .form-row.two-col {
            grid-template-columns: 1fr;
          }

          .addresses-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  )
}
