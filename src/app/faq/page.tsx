'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ChevronDown, Search, ShoppingCart, Truck, CreditCard, RefreshCw, Shield, HelpCircle } from 'lucide-react'

interface FAQItem {
  question: string
  answer: string
}

interface FAQCategory {
  id: string
  icon: React.ElementType
  title: string
  faqs: FAQItem[]
}

const faqData: FAQCategory[] = [
  {
    id: 'general',
    icon: HelpCircle,
    title: 'General Questions',
    faqs: [
      {
        question: 'What is Easy Shopping?',
        answer: 'Easy Shopping is an innovative e-commerce platform that helps you find the best prices across multiple marketplaces. We automatically search AliExpress, Amazon, eBay, Temu, and Walmart to find you the lowest price for your desired products, then handle the ordering process seamlessly.'
      },
      {
        question: 'How does the price matching work?',
        answer: 'When you place an order, our system automatically searches multiple marketplaces (AliExpress, Amazon, eBay, Temu, Walmart) to find the same or similar product at the lowest price. We then place the order on your behalf from the marketplace offering the best deal, ensuring you get maximum savings.'
      },
      {
        question: 'Is Easy Shopping available in my country?',
        answer: 'Easy Shopping is available in most countries worldwide except for African nations at this time. We support shipping to North America, Europe, Asia, South America, and Oceania. During registration, you\'ll enter your country code to confirm availability.'
      },
      {
        question: 'Do I need an account to shop?',
        answer: 'Yes, you need to create an account to place orders. This allows us to track your orders, save your shipping information, and provide you with order history and customer support. Registration is free and takes just a minute.'
      }
    ]
  },
  {
    id: 'orders',
    icon: ShoppingCart,
    title: 'Orders & Shopping',
    faqs: [
      {
        question: 'How do I place an order?',
        answer: 'Simply browse our products, add items to your cart, and proceed to checkout. Enter your shipping details and payment information, and we\'ll handle the rest. Our system will find the best price and place the order for you.'
      },
      {
        question: 'Can I cancel or modify my order?',
        answer: 'You can cancel or modify your order within 1 hour of placing it, before we process it with the external marketplace. After that window, cancellation depends on the marketplace\'s policies. Contact our support team immediately if you need to make changes.'
      },
      {
        question: 'How do I track my order?',
        answer: 'Once your order is shipped, you\'ll receive a tracking number via email. You can also view your order status and tracking information in your account dashboard under "My Orders". Tracking updates are synced from the original marketplace.'
      },
      {
        question: 'What if my order arrives damaged?',
        answer: 'If your order arrives damaged, please contact us within 48 hours with photos of the damage. We\'ll work with the marketplace to arrange a replacement or refund. Keep all original packaging until the issue is resolved.'
      }
    ]
  },
  {
    id: 'shipping',
    icon: Truck,
    title: 'Shipping & Delivery',
    faqs: [
      {
        question: 'How long does shipping take?',
        answer: 'Shipping times vary depending on the marketplace fulfilling your order and your location. Typically: Domestic orders (3-7 business days), International standard (10-25 business days), International express (5-12 business days). You\'ll see estimated delivery times at checkout.'
      },
      {
        question: 'Do you offer free shipping?',
        answer: 'Shipping costs depend on the marketplace and seller fulfilling your order. Many products come with free shipping, especially from AliExpress and Temu. The final shipping cost (if any) will be displayed at checkout before you complete your purchase.'
      },
      {
        question: 'Can I choose which marketplace ships my order?',
        answer: 'Our system automatically selects the marketplace offering the best combination of price and shipping. However, if you have a preference, you can contact support before placing your order, and we\'ll try to accommodate your request.'
      },
      {
        question: 'What happens if my package is lost?',
        answer: 'If your tracking shows no updates for an extended period or indicates the package is lost, contact our support team. We\'ll open an investigation with the marketplace and arrange for a refund or replacement if the package cannot be located.'
      }
    ]
  },
  {
    id: 'payments',
    icon: CreditCard,
    title: 'Payments & Pricing',
    faqs: [
      {
        question: 'What payment methods do you accept?',
        answer: 'We accept all major credit cards (Visa, MasterCard, American Express, Discover), debit cards, PayPal, and Apple Pay. All payments are processed securely through encrypted payment gateways.'
      },
      {
        question: 'Is my payment information secure?',
        answer: 'Absolutely. We use industry-standard SSL encryption and never store your full credit card details on our servers. All payments are processed through PCI-compliant payment providers to ensure maximum security.'
      },
      {
        question: 'Why is the price different from the original marketplace?',
        answer: 'Our prices include a small service fee that covers marketplace price monitoring, automated ordering, customer support, and buyer protection. Despite this fee, you often still save money because we find the lowest prices across multiple platforms.'
      },
      {
        question: 'Do you charge in my local currency?',
        answer: 'We display prices in USD by default, but your bank or payment provider will convert the charge to your local currency at their current exchange rate. Some cards may charge a foreign transaction fee - check with your bank.'
      }
    ]
  },
  {
    id: 'returns',
    icon: RefreshCw,
    title: 'Returns & Refunds',
    faqs: [
      {
        question: 'What is your return policy?',
        answer: 'Returns are subject to the policies of the marketplace that fulfilled your order. Generally, you can return items within 15-30 days of delivery for a refund. Items must be unused and in original packaging. Some items (like personalized products) may not be eligible for return.'
      },
      {
        question: 'How do I initiate a return?',
        answer: 'To start a return, go to your order history in your account dashboard, select the order, and click "Request Return". Fill out the reason for return and follow the instructions. We\'ll coordinate with the marketplace and provide you with return shipping details.'
      },
      {
        question: 'How long do refunds take?',
        answer: 'Once your return is received and inspected, refunds are typically processed within 5-10 business days. The refund will be credited to your original payment method. Bank processing times may add an additional 3-5 business days.'
      },
      {
        question: 'Who pays for return shipping?',
        answer: 'Return shipping costs depend on the reason for return. If the item is defective or we made an error, we cover return shipping. For other reasons (changed mind, ordered wrong size), return shipping is usually the customer\'s responsibility.'
      }
    ]
  },
  {
    id: 'account',
    icon: Shield,
    title: 'Account & Security',
    faqs: [
      {
        question: 'How do I reset my password?',
        answer: 'Click "Forgot Password" on the login page, enter your email address, and we\'ll send you a password reset link. The link expires in 1 hour for security. If you don\'t receive the email, check your spam folder or contact support.'
      },
      {
        question: 'How do I update my account information?',
        answer: 'Log into your account and go to your Dashboard. From there, you can update your profile information, shipping addresses, payment methods, and notification preferences. Changes are saved automatically.'
      },
      {
        question: 'How do I delete my account?',
        answer: 'To delete your account, please contact our support team. Note that deleting your account will remove all your order history and saved information. Any pending orders will still be fulfilled before account deletion.'
      },
      {
        question: 'Is my personal information safe?',
        answer: 'Yes, we take data privacy seriously. Your personal information is encrypted and stored securely. We never sell your data to third parties. We only share necessary information with marketplaces to fulfill your orders. Review our Privacy Policy for full details.'
      }
    ]
  }
]

function FAQAccordion({ faq, isOpen, onClick }: { faq: FAQItem; isOpen: boolean; onClick: () => void }) {
  return (
    <div className={`faq-item ${isOpen ? 'open' : ''}`}>
      <button className="faq-question" onClick={onClick}>
        <span>{faq.question}</span>
        <ChevronDown className={`faq-chevron ${isOpen ? 'rotated' : ''}`} size={20} />
      </button>
      <div className={`faq-answer ${isOpen ? 'expanded' : ''}`}>
        <p>{faq.answer}</p>
      </div>
    </div>
  )
}

export default function FAQPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState('general')
  const [openFAQs, setOpenFAQs] = useState<Set<string>>(new Set())

  const toggleFAQ = (categoryId: string, index: number) => {
    const key = `${categoryId}-${index}`
    const newOpenFAQs = new Set(openFAQs)
    if (newOpenFAQs.has(key)) {
      newOpenFAQs.delete(key)
    } else {
      newOpenFAQs.add(key)
    }
    setOpenFAQs(newOpenFAQs)
  }

  const filteredData = searchQuery
    ? faqData.map(category => ({
        ...category,
        faqs: category.faqs.filter(
          faq =>
            faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
            faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
        )
      })).filter(category => category.faqs.length > 0)
    : faqData

  const activeData = searchQuery
    ? filteredData
    : filteredData.filter(cat => cat.id === activeCategory)

  return (
    <div className="faq-page">
      <nav className="help-nav">
        <div className="help-nav-content">
          <Link href="/" className="help-logo">
            <span className="logo-gradient">Easy Shopping</span>
          </Link>
          <div className="help-nav-links">
            <Link href="/help" className="help-nav-link">Help Center</Link>
            <Link href="/contact" className="help-nav-link">Contact Us</Link>
          </div>
        </div>
      </nav>

      <header className="faq-header">
        <div className="faq-header-content">
          <Link href="/help" className="back-link">
            <ArrowLeft size={18} /> Back to Help Center
          </Link>
          <h1 className="faq-title">Frequently Asked Questions</h1>
          <p className="faq-subtitle">Find answers to common questions about Easy Shopping</p>
          
          <div className="faq-search-container">
            <Search className="faq-search-icon" size={20} />
            <input
              type="text"
              placeholder="Search FAQs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="faq-search-input"
            />
          </div>
        </div>
      </header>

      <main className="faq-main">
        {!searchQuery && (
          <div className="faq-categories-nav">
            {faqData.map(category => (
              <button
                key={category.id}
                className={`category-btn ${activeCategory === category.id ? 'active' : ''}`}
                onClick={() => setActiveCategory(category.id)}
              >
                <category.icon size={18} />
                {category.title}
              </button>
            ))}
          </div>
        )}

        <div className="faq-content">
          {activeData.length === 0 ? (
            <div className="no-results">
              <HelpCircle size={48} />
              <h3>No results found</h3>
              <p>Try a different search term or browse categories</p>
            </div>
          ) : (
            activeData.map(category => (
              <div key={category.id} className="faq-category-section">
                {searchQuery && (
                  <div className="category-header">
                    <category.icon size={24} />
                    <h2>{category.title}</h2>
                  </div>
                )}
                <div className="faq-list">
                  {category.faqs.map((faq, index) => (
                    <FAQAccordion
                      key={index}
                      faq={faq}
                      isOpen={openFAQs.has(`${category.id}-${index}`)}
                      onClick={() => toggleFAQ(category.id, index)}
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <section className="faq-cta">
          <div className="cta-content">
            <h3>Didn't find what you're looking for?</h3>
            <p>Our support team is ready to help you with any questions</p>
            <Link href="/contact" className="cta-btn">Contact Support</Link>
          </div>
        </section>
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
