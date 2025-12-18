'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Mail, Phone, MapPin, Clock, Send, MessageSquare, Headphones, CheckCircle } from 'lucide-react'

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    category: '',
    message: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    setIsLoading(false)
    setSubmitted(true)
  }

  if (submitted) {
    return (
      <div className="contact-page">
        <nav className="help-nav">
          <div className="help-nav-content">
            <Link href="/" className="help-logo">
              <span className="logo-gradient">Easy Shopping</span>
            </Link>
            <div className="help-nav-links">
              <Link href="/help" className="help-nav-link">Help Center</Link>
              <Link href="/faq" className="help-nav-link">FAQs</Link>
            </div>
          </div>
        </nav>

        <div className="contact-success">
          <div className="success-icon">
            <CheckCircle size={64} />
          </div>
          <h1>Message Sent!</h1>
          <p>Thank you for contacting us. We've received your message and will get back to you within 24 hours.</p>
          <p className="ticket-number">Your ticket number: <strong>#ES{Date.now().toString().slice(-8)}</strong></p>
          <div className="success-actions">
            <Link href="/" className="btn btn-primary">Back to Shopping</Link>
            <Link href="/help" className="btn btn-secondary">Help Center</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="contact-page">
      <nav className="help-nav">
        <div className="help-nav-content">
          <Link href="/" className="help-logo">
            <span className="logo-gradient">Easy Shopping</span>
          </Link>
          <div className="help-nav-links">
            <Link href="/help" className="help-nav-link">Help Center</Link>
            <Link href="/faq" className="help-nav-link">FAQs</Link>
          </div>
        </div>
      </nav>

      <header className="contact-header">
        <div className="contact-header-content">
          <Link href="/help" className="back-link">
            <ArrowLeft size={18} /> Back to Help Center
          </Link>
          <h1 className="contact-title">Contact Us</h1>
          <p className="contact-subtitle">We're here to help! Reach out to us through any of the channels below.</p>
        </div>
      </header>

      <main className="contact-main">
        <div className="contact-grid">
          <div className="contact-info">
            <h2>Get in Touch</h2>
            <p className="info-intro">Have questions? We'd love to hear from you. Send us a message and we'll respond as soon as possible.</p>

            <div className="contact-methods">
              <div className="contact-method">
                <div className="method-icon">
                  <Mail size={24} />
                </div>
                <div className="method-details">
                  <h3>Email Us</h3>
                  <p>support@easyshopping.com</p>
                  <span className="method-note">We reply within 24 hours</span>
                </div>
              </div>

              <div className="contact-method">
                <div className="method-icon">
                  <Phone size={24} />
                </div>
                <div className="method-details">
                  <h3>Call Us</h3>
                  <p>+1 (800) 123-4567</p>
                  <span className="method-note">Mon-Fri, 9am-6pm EST</span>
                </div>
              </div>

              <div className="contact-method">
                <div className="method-icon">
                  <MessageSquare size={24} />
                </div>
                <div className="method-details">
                  <h3>Live Chat</h3>
                  <p>Chat with our team</p>
                  <span className="method-note">Available 24/7</span>
                </div>
              </div>

              <div className="contact-method">
                <div className="method-icon">
                  <MapPin size={24} />
                </div>
                <div className="method-details">
                  <h3>Office</h3>
                  <p>123 Commerce Street</p>
                  <span className="method-note">New York, NY 10001</span>
                </div>
              </div>
            </div>

            <div className="support-hours">
              <Clock size={18} />
              <div>
                <strong>Support Hours</strong>
                <p>Monday - Friday: 9:00 AM - 6:00 PM EST</p>
                <p>Saturday - Sunday: 10:00 AM - 4:00 PM EST</p>
              </div>
            </div>
          </div>

          <div className="contact-form-wrapper">
            <div className="form-header">
              <Headphones size={24} />
              <h2>Send us a Message</h2>
            </div>
            
            <form onSubmit={handleSubmit} className="contact-form">
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Full Name *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Your full name"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="email">Email Address *</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="your@email.com"
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="category">Category *</label>
                  <select
                    id="category"
                    name="category"
                    required
                    value={formData.category}
                    onChange={handleChange}
                  >
                    <option value="">Select a category</option>
                    <option value="order">Order Issues</option>
                    <option value="shipping">Shipping & Delivery</option>
                    <option value="payment">Payment & Billing</option>
                    <option value="returns">Returns & Refunds</option>
                    <option value="account">Account Issues</option>
                    <option value="technical">Technical Support</option>
                    <option value="feedback">Feedback & Suggestions</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="subject">Subject *</label>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    required
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="Brief description of your issue"
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="message">Message *</label>
                <textarea
                  id="message"
                  name="message"
                  required
                  rows={6}
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Please describe your issue or question in detail..."
                />
              </div>

              <button type="submit" disabled={isLoading} className="submit-btn">
                {isLoading ? (
                  <>Sending...</>
                ) : (
                  <>
                    <Send size={18} />
                    Send Message
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </main>

      <footer className="help-footer">
        <div className="help-footer-content">
          <div className="footer-brand">
            <span className="logo-gradient">Easy Shopping</span>
            <p>Your trusted global marketplace for premium products at unbeatable prices.</p>
          </div>
          <div className="footer-section">
            <h4>Quick Links</h4>
            <Link href="/products">Products</Link>
            <Link href="/checkout">Cart</Link>
            <Link href="/dashboard">Dashboard</Link>
            <Link href="/">Home</Link>
          </div>
          <div className="footer-section">
            <h4>Support</h4>
            <Link href="/help">Help Center</Link>
            <Link href="/contact">Contact Us</Link>
            <Link href="/faq">FAQs</Link>
            <Link href="/terms">Terms of Service</Link>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2025 Easy Shopping. All rights reserved.</p>
            <p>Global marketplace with regional restrictions.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
