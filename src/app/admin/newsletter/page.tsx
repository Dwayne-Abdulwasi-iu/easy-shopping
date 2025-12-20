'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Mail, Send, Users, CheckCircle, XCircle, ArrowLeft } from 'lucide-react'
import { API_URL } from '@/config/api'

export default function AdminNewsletterPage() {
  const [subscribers, setSubscribers] = useState<any[]>([])
  const [stats, setStats] = useState({ count: 0 })
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<any>(null)

  useEffect(() => {
    fetchSubscribers()
  }, [])

  const fetchSubscribers = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_URL}/api/newsletter/subscribers`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      if (response.ok) {
        const data = await response.json()
        setSubscribers(data.subscribers || [])
        setStats({ count: data.count || 0 })
      } else {
        console.error('Failed to fetch subscribers:', response.status)
      }
    } catch (error) {
      console.error('Failed to fetch subscribers:', error)
    }
  }

  const sendNewsletter = async () => {
    if (!confirm(`Send newsletter to ${stats.count} subscribers?`)) {
      return
    }

    setSending(true)
    setResult(null)

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_URL}/api/newsletter/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (response.ok) {
        setResult({
          success: true,
          message: data.message,
          stats: data
        })
      } else {
        setResult({
          success: false,
          message: data.error || data.message || 'Failed to send newsletter'
        })
      }
    } catch (error) {
      setResult({
        success: false,
        message: 'Something went wrong. Please try again later.'
      })
    } finally {
      setSending(false)
    }
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Back to Dashboard */}
      <div style={{ marginBottom: '1.5rem' }}>
        <Link 
          href="/admin/dashboard" 
          style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '0.5rem', 
            color: '#667eea',
            textDecoration: 'none',
            fontSize: '0.95rem',
            fontWeight: '500'
          }}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>
      </div>

      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Mail size={32} />
          Newsletter Management
        </h1>
        <p style={{ color: '#64748b' }}>Send hot deals and new arrivals to all subscribers</p>
      </div>

      {/* Stats Card */}
      <div style={{ 
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: '12px',
        padding: '2rem',
        color: 'white',
        marginBottom: '2rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
          <Users size={48} />
          <div>
            <div style={{ fontSize: '3rem', fontWeight: 'bold' }}>{stats.count}</div>
            <div style={{ fontSize: '1.1rem', opacity: 0.9 }}>Active Subscribers</div>
          </div>
        </div>
      </div>

      {/* Send Newsletter Button */}
      <div style={{ 
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '2rem',
        marginBottom: '2rem'
      }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>
          Send Newsletter
        </h2>
        <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>
          This will send an email with the latest hot deals and new arrivals to all {stats.count} subscribers.
        </p>
        <button
          onClick={sendNewsletter}
          disabled={sending || stats.count === 0}
          style={{
            background: sending ? '#94a3b8' : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            padding: '1rem 2rem',
            borderRadius: '8px',
            border: 'none',
            fontSize: '1rem',
            fontWeight: '600',
            cursor: sending || stats.count === 0 ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem'
          }}
        >
          <Send size={20} />
          {sending ? 'Sending...' : 'Send Newsletter Now'}
        </button>
      </div>

      {/* Result Message */}
      {result && (
        <div style={{
          background: result.success ? '#d1fae5' : '#fee2e2',
          border: `1px solid ${result.success ? '#10b981' : '#ef4444'}`,
          borderRadius: '12px',
          padding: '1.5rem',
          marginBottom: '2rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
            {result.success ? <CheckCircle size={24} color="#10b981" /> : <XCircle size={24} color="#ef4444" />}
            <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: result.success ? '#065f46' : '#991b1b' }}>
              {result.success ? 'Success!' : 'Error'}
            </h3>
          </div>
          <p style={{ color: result.success ? '#065f46' : '#991b1b', marginBottom: '0.5rem' }}>
            {result.message}
          </p>
          {result.stats && (
            <div style={{ color: '#065f46', fontSize: '0.9rem' }}>
              <div>✓ Sent to: {result.stats.successCount} subscribers</div>
              <div>✓ Hot Deals: {result.stats.dealsCount} products</div>
              <div>✓ New Arrivals: {result.stats.newArrivalsCount} products</div>
              {result.stats.failCount > 0 && (
                <div style={{ color: '#dc2626' }}>✗ Failed: {result.stats.failCount}</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Subscribers List */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '2rem'
      }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>
          Recent Subscribers
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                <th style={{ padding: '1rem', textAlign: 'left', color: '#64748b', fontWeight: '600' }}>Email</th>
                <th style={{ padding: '1rem', textAlign: 'left', color: '#64748b', fontWeight: '600' }}>Subscribed</th>
              </tr>
            </thead>
            <tbody>
              {subscribers.slice(0, 10).map((subscriber, index) => (
                <tr key={subscriber._id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '1rem' }}>{subscriber.email}</td>
                  <td style={{ padding: '1rem', color: '#64748b' }}>
                    {new Date(subscriber.subscribedAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {subscribers.length === 0 && (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#94a3b8' }}>
              No subscribers yet
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
