'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Search, Package, CreditCard, Truck, RefreshCw, Shield, User, MessageCircle, FileText, ChevronRight, HelpCircle, X } from 'lucide-react'

interface Article {
  title: string
  content: string
}

interface HelpCategory {
  icon: React.ElementType
  title: string
  description: string
  articles: Article[]
}

const helpCategories: HelpCategory[] = [
  {
    icon: Package,
    title: 'Orders & Tracking',
    description: 'Track orders, order status, and delivery updates',
    articles: [
      {
        title: 'How to track my order',
        content: `<h3>Tracking Your Order</h3>
        <p>Follow these simple steps to track your order:</p>
        <ol>
          <li><strong>Log into your account</strong> - Go to the login page and enter your credentials.</li>
          <li><strong>Navigate to Dashboard</strong> - Click on "Dashboard" or "My Orders" in the navigation menu.</li>
          <li><strong>Find your order</strong> - Locate the order you want to track in your order history.</li>
          <li><strong>Click "Track Order"</strong> - You'll see the current status and tracking number.</li>
          <li><strong>External tracking</strong> - Click the tracking number to view detailed shipping updates on the carrier's website.</li>
        </ol>
        <p><strong>Tip:</strong> You'll also receive email updates at each stage of delivery. Check your spam folder if you don't see them.</p>
        <p>Tracking information usually becomes available within 24-48 hours after your order is shipped.</p>`
      },
      {
        title: 'Order status explained',
        content: `<h3>Understanding Order Statuses</h3>
        <p>Here's what each order status means:</p>
        <ul>
          <li><strong>Pending</strong> - Your order has been received and is awaiting processing. Payment is being verified.</li>
          <li><strong>Processing</strong> - We're searching marketplaces for the best price and placing your order with the supplier.</li>
          <li><strong>Confirmed</strong> - The order has been successfully placed with the marketplace offering the best price.</li>
          <li><strong>Shipped</strong> - Your order is on its way! A tracking number has been assigned.</li>
          <li><strong>In Transit</strong> - The package is moving through the shipping network toward your address.</li>
          <li><strong>Out for Delivery</strong> - The package is with a local courier and will arrive today.</li>
          <li><strong>Delivered</strong> - Your package has been successfully delivered.</li>
          <li><strong>Cancelled</strong> - The order was cancelled (by you or due to an issue).</li>
          <li><strong>Refunded</strong> - A refund has been processed for this order.</li>
        </ul>`
      },
      {
        title: 'Missing or delayed orders',
        content: `<h3>Dealing with Missing or Delayed Orders</h3>
        <p>If your order hasn't arrived as expected, here's what to do:</p>
        <h4>First, check these:</h4>
        <ul>
          <li>Verify your shipping address is correct in your order details</li>
          <li>Check with neighbors or building management - packages are sometimes left there</li>
          <li>Look for delivery attempt notices</li>
          <li>Review the tracking information for the latest updates</li>
        </ul>
        <h4>Expected delivery times:</h4>
        <ul>
          <li>Domestic (US): 5-10 business days</li>
          <li>International Standard: 15-30 business days</li>
          <li>International Express: 7-14 business days</li>
        </ul>
        <h4>If your order is significantly delayed:</h4>
        <ol>
          <li>Wait until after the estimated delivery window</li>
          <li>Contact our support team with your order number</li>
          <li>We'll investigate with the marketplace and carrier</li>
          <li>If the package is lost, we'll arrange a refund or replacement</li>
        </ol>
        <p><strong>Note:</strong> During peak seasons (holidays, sales events), delays of 5-7 additional days are common.</p>`
      }
    ]
  },
  {
    icon: CreditCard,
    title: 'Payments & Billing',
    description: 'Payment methods, refunds, and billing issues',
    articles: [
      {
        title: 'Accepted payment methods',
        content: `<h3>Payment Methods We Accept</h3>
        <p>Easy Shopping accepts a variety of secure payment methods:</p>
        <h4>Credit & Debit Cards</h4>
        <ul>
          <li>Visa</li>
          <li>MasterCard</li>
          <li>American Express</li>
          <li>Discover</li>
          <li>JCB</li>
        </ul>
        <h4>Digital Wallets</h4>
        <ul>
          <li>PayPal</li>
          <li>Apple Pay</li>
          <li>Google Pay</li>
        </ul>
        <h4>Security Information</h4>
        <p>All payments are processed through PCI-DSS compliant payment gateways. We use industry-standard SSL encryption to protect your financial information. We never store your complete credit card details on our servers.</p>
        <p><strong>Currency:</strong> Prices continue to display in USD for shipping countries outside Nigeria and display in NGN for Nigeria. Paystack and Flutterwave process payments in NGN after the order total is converted at checkout. Your card issuer may apply its own conversion or fees.</p>`
      },
      {
        title: 'How refunds work',
        content: `<h3>Refund Process</h3>
        <p>Here's everything you need to know about refunds:</p>
        <h4>Refund Eligibility</h4>
        <ul>
          <li>Item arrived damaged or defective</li>
          <li>Wrong item received</li>
          <li>Item not as described</li>
          <li>Order cancelled before shipping</li>
          <li>Item never arrived (after investigation)</li>
        </ul>
        <h4>Refund Timeline</h4>
        <ol>
          <li><strong>Request submitted</strong> - Reviewed within 24-48 hours</li>
          <li><strong>Approved</strong> - Refund processed within 3-5 business days</li>
          <li><strong>Bank processing</strong> - Additional 5-10 business days to appear in your account</li>
        </ol>
        <h4>Refund Methods</h4>
        <p>Refunds are always issued to your original payment method:</p>
        <ul>
          <li>Credit/Debit cards: 5-10 business days</li>
          <li>PayPal: 3-5 business days</li>
          <li>Digital wallets: 3-5 business days</li>
        </ul>
        <p><strong>Partial Refunds:</strong> May be issued for items returned in non-original condition or outside the return window.</p>`
      },
      {
        title: 'Payment failed - what to do',
        content: `<h3>Troubleshooting Failed Payments</h3>
        <p>Payment failures can happen for several reasons. Here's how to resolve them:</p>
        <h4>Common Reasons for Payment Failure</h4>
        <ul>
          <li><strong>Insufficient funds</strong> - Ensure your account has enough balance</li>
          <li><strong>Card expired</strong> - Check your card's expiration date</li>
          <li><strong>Incorrect details</strong> - Verify card number, CVV, and billing address</li>
          <li><strong>Bank decline</strong> - Your bank may have blocked the transaction for security</li>
          <li><strong>Daily limit exceeded</strong> - Some cards have daily spending limits</li>
          <li><strong>International transaction blocked</strong> - Your bank may need to authorize foreign purchases</li>
        </ul>
        <h4>Steps to Resolve</h4>
        <ol>
          <li>Double-check all card details and billing address</li>
          <li>Try a different payment method</li>
          <li>Contact your bank to authorize the transaction</li>
          <li>Clear your browser cache and try again</li>
          <li>Try using a different browser or device</li>
        </ol>
        <p>If problems persist, contact our support team with the error message you're seeing.</p>`
      }
    ]
  },
  {
    icon: Truck,
    title: 'Shipping & Delivery',
    description: 'Shipping options, delivery times, and fees',
    articles: [
      {
        title: 'Shipping options available',
        content: `<h3>Shipping Options</h3>
        <p>We offer various shipping options depending on your location and the marketplace fulfilling your order:</p>
        <h4>Standard Shipping</h4>
        <ul>
          <li>Most economical option</li>
          <li>Domestic: 7-14 business days</li>
          <li>International: 15-30 business days</li>
          <li>Tracking included</li>
        </ul>
        <h4>Express Shipping</h4>
        <ul>
          <li>Faster delivery for urgent orders</li>
          <li>Domestic: 3-5 business days</li>
          <li>International: 7-14 business days</li>
          <li>Full tracking with priority handling</li>
        </ul>
        <h4>Shipping Costs</h4>
        <p>Shipping costs vary based on:</p>
        <ul>
          <li>Product weight and dimensions</li>
          <li>Destination country</li>
          <li>Shipping method selected</li>
          <li>Marketplace fulfilling the order</li>
        </ul>
        <p>Many products include free standard shipping. You'll see the exact shipping cost at checkout before completing your purchase.</p>`
      },
      {
        title: 'International shipping',
        content: `<h3>International Shipping Guide</h3>
        <p>Easy Shopping delivers to 120+ countries worldwide.</p>
        <h4>Available Regions</h4>
        <ul>
          <li>North America (USA, Canada, Mexico)</li>
          <li>Europe (EU countries, UK, Switzerland, Norway)</li>
          <li>Asia Pacific (Australia, Japan, Singapore, South Korea, etc.)</li>
          <li>South America (Brazil, Argentina, Chile, etc.)</li>
          <li>Middle East (UAE, Saudi Arabia, etc.)</li>
        </ul>
        <h4>Not Currently Available</h4>
        <p>Due to shipping restrictions, we cannot ship to African countries at this time.</p>
        <h4>Customs & Import Duties</h4>
        <ul>
          <li>International orders may be subject to customs fees and import duties</li>
          <li>These fees are determined by your country's customs office</li>
          <li>The recipient is responsible for any customs charges</li>
          <li>We cannot predict these fees as they vary by country</li>
        </ul>
        <h4>International Delivery Times</h4>
        <ul>
          <li>Standard: 15-30 business days</li>
          <li>Express: 7-14 business days</li>
        </ul>`
      },
      {
        title: 'Delivery timeframes',
        content: `<h3>Expected Delivery Timeframes</h3>
        <p>Delivery times depend on your location and the marketplace fulfilling your order.</p>
        <h4>United States</h4>
        <ul>
          <li>Standard: 7-14 business days</li>
          <li>Express: 3-5 business days</li>
        </ul>
        <h4>Canada & Mexico</h4>
        <ul>
          <li>Standard: 10-20 business days</li>
          <li>Express: 5-10 business days</li>
        </ul>
        <h4>Europe</h4>
        <ul>
          <li>Standard: 12-25 business days</li>
          <li>Express: 7-12 business days</li>
        </ul>
        <h4>Asia Pacific</h4>
        <ul>
          <li>Standard: 10-20 business days</li>
          <li>Express: 5-10 business days</li>
        </ul>
        <h4>Other Regions</h4>
        <ul>
          <li>Standard: 15-30 business days</li>
          <li>Express: 10-15 business days</li>
        </ul>
        <p><strong>Note:</strong> These are estimates. Actual delivery times may vary during peak seasons, holidays, or due to customs processing.</p>`
      }
    ]
  },
  {
    icon: RefreshCw,
    title: 'Returns & Exchanges',
    description: 'Return policy, how to return items',
    articles: [
      {
        title: 'Return policy',
        content: `<h3>Our Return Policy</h3>
        <p>We want you to be completely satisfied with your purchase. Here's our return policy:</p>
        <h4>Return Window</h4>
        <p>You can return most items within <strong>30 days</strong> of delivery for a full refund. Return eligibility may also depend on the supplier's policy.</p>
        <h4>Conditions for Return</h4>
        <ul>
          <li>Item must be unused and in original condition</li>
          <li>Original packaging must be intact</li>
          <li>All tags and labels must be attached</li>
          <li>Include proof of purchase (order number)</li>
        </ul>
        <h4>Non-Returnable Items</h4>
        <ul>
          <li>Personalized or custom-made items</li>
          <li>Intimate apparel and swimwear</li>
          <li>Perishable goods</li>
          <li>Digital products and downloads</li>
          <li>Items marked as "Final Sale"</li>
        </ul>
        <h4>Return Shipping Costs</h4>
        <ul>
          <li><strong>Defective/Wrong item:</strong> We cover return shipping</li>
          <li><strong>Change of mind:</strong> Customer pays return shipping</li>
        </ul>
        <p>For return help, email <a href="mailto:easyshoppingfm@gmail.com">easyshoppingfm@gmail.com</a> with your order number and reason for return.</p>`
      },
      {
        title: 'How to initiate a return',
        content: `<h3>Starting a Return</h3>
        <p>Follow these steps to return an item:</p>
        <h4>Step 1: Request a Return</h4>
        <ol>
          <li>Log into your Easy Shopping account</li>
          <li>Go to your Dashboard → Order History</li>
          <li>Find the order containing the item to return</li>
          <li>Click "Request Return"</li>
          <li>Select the item(s) you want to return</li>
          <li>Choose your reason for returning</li>
          <li>Upload photos if the item is damaged/defective</li>
        </ol>
        <h4>Step 2: Wait for Approval</h4>
        <p>Email <a href="mailto:easyshoppingfm@gmail.com">easyshoppingfm@gmail.com</a> with your order number and reason for return. Our team will reply with the next steps. If a return request option is available in your account, you may also submit it from your order history.</p>
        <p>You'll receive an email with:</p>
        <ul>
          <li>Return authorization number</li>
          <li>Return shipping label (if applicable)</li>
          <li>Instructions for packaging</li>
        </ul>
        <h4>Step 3: Ship the Item</h4>
        <ul>
          <li>Pack the item securely in original packaging</li>
          <li>Attach the return label</li>
          <li>Drop off at the specified carrier location</li>
          <li>Keep your shipping receipt</li>
        </ul>
        <h4>Step 4: Refund Processing</h4>
        <p>Once we receive and inspect the return, your refund will be processed within 5-7 business days.</p>`
      },
      {
        title: 'Exchange process',
        content: `<h3>How to Exchange an Item</h3>
        <p>Need a different size, color, or product? Here's how exchanges work:</p>
        <h4>Exchange vs. Return</h4>
        <p>Due to our marketplace model, we handle exchanges as a return + new order:</p>
        <ol>
          <li>Return the original item for a refund</li>
          <li>Place a new order for the replacement item</li>
        </ol>
        <h4>Why This Process?</h4>
        <p>Since we source products from multiple marketplaces, direct exchanges aren't always possible. This method ensures you get the best price on your new item.</p>
        <h4>Tips for Faster Exchanges</h4>
        <ul>
          <li>Place your new order immediately to secure availability</li>
          <li>Use express shipping on the new order if needed urgently</li>
          <li>Contact support if you need help with the process</li>
        </ul>
        <h4>Price Differences</h4>
        <ul>
          <li>If the new item costs more, you pay the difference</li>
          <li>If the new item costs less, you'll receive the full refund for the returned item</li>
        </ul>`
      }
    ]
  },
  {
    icon: Shield,
    title: 'Account & Security',
    description: 'Account settings, password, and security',
    articles: [
      {
        title: 'Reset password',
        content: `<h3>Resetting Your Password</h3>
        <p>Forgot your password? Here's how to reset it:</p>
        <h4>From the Login Page</h4>
        <ol>
          <li>Go to the <a href="/login">Login page</a></li>
          <li>Click "Forgot Password?"</li>
          <li>Enter your registered email address</li>
          <li>Check your email for a reset link</li>
          <li>Click the link (valid for 1 hour)</li>
          <li>Enter your new password</li>
          <li>Confirm the new password</li>
        </ol>
        <h4>Password Requirements</h4>
        <ul>
          <li>Minimum 6 characters</li>
          <li>Mix of letters and numbers recommended</li>
          <li>Avoid using personal information</li>
          <li>Don't reuse passwords from other sites</li>
        </ul>
        <h4>Didn't Receive the Email?</h4>
        <ul>
          <li>Check your spam/junk folder</li>
          <li>Make sure you entered the correct email</li>
          <li>Wait a few minutes and try again</li>
          <li>Contact support if problems persist</li>
        </ul>
        <p><strong>Security tip:</strong> After resetting your password, you'll be logged out of all devices for security.</p>`
      },
      {
        title: 'Update account info',
        content: `<h3>Updating Your Account Information</h3>
        <p>Keep your account information current for smooth orders and deliveries.</p>
        <h4>What You Can Update</h4>
        <ul>
          <li>Name and contact information</li>
          <li>Email address</li>
          <li>Phone number</li>
          <li>Shipping addresses</li>
          <li>Password</li>
          <li>Notification preferences</li>
        </ul>
        <h4>How to Update</h4>
        <ol>
          <li>Log into your account</li>
          <li>Click on "Dashboard" or your profile icon</li>
          <li>Select "Account Settings" or "Edit Profile"</li>
          <li>Make your changes</li>
          <li>Click "Save" to confirm</li>
        </ol>
        <h4>Changing Your Email</h4>
        <p>When you change your email address:</p>
        <ul>
          <li>A verification email will be sent to the new address</li>
          <li>Click the verification link to confirm</li>
          <li>Your old email will no longer work for login</li>
        </ul>
        <h4>Managing Addresses</h4>
        <p>You can save multiple shipping addresses and set a default for faster checkout.</p>`
      },
      {
        title: 'Two-factor authentication',
        content: `<h3>Two-Factor Authentication (2FA)</h3>
        <p>Add an extra layer of security to your account with 2FA.</p>
        <h4>What is 2FA?</h4>
        <p>Two-factor authentication requires two forms of identification:</p>
        <ol>
          <li>Your password (something you know)</li>
          <li>A code from your phone (something you have)</li>
        </ol>
        <h4>Setting Up 2FA</h4>
        <ol>
          <li>Go to Dashboard → Account Settings → Security</li>
          <li>Click "Enable Two-Factor Authentication"</li>
          <li>Choose your method (SMS or Authenticator app)</li>
          <li>Follow the setup instructions</li>
          <li>Save your backup codes in a safe place</li>
        </ol>
        <h4>2FA Methods</h4>
        <ul>
          <li><strong>SMS:</strong> Receive codes via text message</li>
          <li><strong>Authenticator App:</strong> Use Google Authenticator, Authy, or similar apps</li>
        </ul>
        <h4>If You Lose Access</h4>
        <ul>
          <li>Use one of your backup codes</li>
          <li>Contact support with ID verification</li>
        </ul>
        <p><strong>Recommendation:</strong> We strongly recommend enabling 2FA to protect your account and payment information.</p>`
      }
    ]
  },
  {
    icon: User,
    title: 'Getting Started',
    description: 'New to Easy Shopping? Start here',
    articles: [
      {
        title: 'How to create an account',
        content: `<h3>Creating Your Easy Shopping Account</h3>
        <p>Join thousands of happy shoppers in just a few steps!</p>
        <h4>Registration Steps</h4>
        <ol>
          <li>Click <a href="/register">"Sign Up"</a> on the homepage</li>
          <li>Enter your first and last name</li>
          <li>Provide your email address</li>
          <li>Create a secure password (minimum 6 characters)</li>
          <li>Confirm your password</li>
          <li>Enter your phone number (optional)</li>
          <li>Select your country code (e.g., US, GB, CA)</li>
          <li>Click "Continue"</li>
          <li>Enter the 6-digit verification code sent to your email</li>
          <li>You're all set!</li>
        </ol>
        <h4>Email Verification</h4>
        <p>We send a one-time code to verify your email address. This helps:</p>
        <ul>
          <li>Protect your account</li>
          <li>Ensure you receive order updates</li>
          <li>Enable password recovery</li>
        </ul>
        <h4>Country Restrictions</h4>
        <p>Please note that our services are currently not available in African countries due to shipping limitations.</p>`
      },
      {
        title: 'How to place an order',
        content: `<h3>Placing Your First Order</h3>
        <p>Shopping with Easy Shopping is simple and secure!</p>
        <h4>Step 1: Browse Products</h4>
        <ul>
          <li>Visit our <a href="/products">Products page</a></li>
          <li>Use search or filters to find what you need</li>
          <li>Click on a product to see details</li>
        </ul>
        <h4>Step 2: Add to Cart</h4>
        <ul>
          <li>Select quantity and any variants (size, color)</li>
          <li>Click "Add to Cart"</li>
          <li>Continue shopping or proceed to checkout</li>
        </ul>
        <h4>Step 3: Checkout</h4>
        <ol>
          <li>Review your cart items</li>
          <li>Enter your shipping address</li>
          <li>Select shipping method</li>
          <li>Enter payment information</li>
          <li>Review and confirm your order</li>
        </ol>
        <h4>Step 4: Marketplace Matching</h4>
        <p>Here's where the magic happens! Our system:</p>
        <ul>
          <li>Searches AliExpress, Amazon, eBay, Temu, and Walmart</li>
          <li>Finds the best price for your items</li>
          <li>Places the order automatically</li>
          <li>You keep the savings!</li>
        </ul>
        <h4>Step 5: Track Your Order</h4>
        <p>Check your Dashboard for order updates and tracking information.</p>`
      },
      {
        title: 'Browser requirements',
        content: `<h3>Browser Requirements</h3>
        <p>For the best shopping experience, please ensure your browser meets these requirements:</p>
        <h4>Supported Browsers</h4>
        <ul>
          <li><strong>Google Chrome</strong> - Version 90 or later (Recommended)</li>
          <li><strong>Mozilla Firefox</strong> - Version 88 or later</li>
          <li><strong>Safari</strong> - Version 14 or later</li>
          <li><strong>Microsoft Edge</strong> - Version 90 or later</li>
          <li><strong>Opera</strong> - Version 76 or later</li>
        </ul>
        <h4>Required Settings</h4>
        <ul>
          <li><strong>JavaScript:</strong> Must be enabled</li>
          <li><strong>Cookies:</strong> Must be enabled for login and cart functionality</li>
          <li><strong>Pop-ups:</strong> Allow for our site (for payment processing)</li>
        </ul>
        <h4>Mobile Browsers</h4>
        <p>Our site is fully responsive and works on:</p>
        <ul>
          <li>Chrome for Android</li>
          <li>Safari for iOS</li>
          <li>Samsung Internet</li>
          <li>Firefox Mobile</li>
        </ul>
        <h4>Troubleshooting</h4>
        <p>If you experience issues:</p>
        <ul>
          <li>Clear your browser cache and cookies</li>
          <li>Disable browser extensions temporarily</li>
          <li>Try using incognito/private mode</li>
          <li>Update your browser to the latest version</li>
        </ul>`
      }
    ]
  }
]

export default function HelpCenterPage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null)

  const filteredCategories = searchQuery
    ? helpCategories.map(cat => ({
        ...cat,
        articles: cat.articles.filter(article =>
          article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          article.content.toLowerCase().includes(searchQuery.toLowerCase())
        )
      })).filter(cat => cat.articles.length > 0)
    : helpCategories

  return (
    <div className="help-page">
      <nav className="help-nav">
        <div className="help-nav-content">
          <Link href="/" className="help-logo">
            <span className="logo-gradient">Easy Shopping</span>
          </Link>
          <div className="help-nav-links">
            <Link href="/contact" className="help-nav-link">Contact Us</Link>
            <Link href="/faq" className="help-nav-link">FAQs</Link>
          </div>
        </div>
      </nav>

      <header className="help-header">
        <div className="help-header-content">
          <Link href="/" className="back-link">
            <ArrowLeft size={18} /> Back to Shopping
          </Link>
          <h1 className="help-title">How can we help you?</h1>
          <p className="help-subtitle">Search our help center or browse categories below</p>
          
          <div className="help-search-container">
            <Search className="help-search-icon" size={20} />
            <input
              type="text"
              placeholder="Search for help articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="help-search-input"
            />
          </div>
        </div>
      </header>

      <main className="help-main">
        <section className="help-categories">
          <h2 className="section-title">Browse by Category</h2>
          <div className="categories-grid">
            {filteredCategories.map((category, index) => (
              <div key={index} className="category-card">
                <div className="category-icon">
                  <category.icon size={24} />
                </div>
                <h3 className="category-title">{category.title}</h3>
                <p className="category-desc">{category.description}</p>
                <ul className="category-articles">
                  {category.articles.map((article, i) => (
                    <li key={i}>
                      <button 
                        className="article-link"
                        onClick={() => setSelectedArticle(article)}
                      >
                        <FileText size={14} />
                        {article.title}
                        <ChevronRight size={14} className="article-arrow" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="help-cta">
          <div className="cta-card">
            <div className="cta-icon">
              <MessageCircle size={32} />
            </div>
            <div className="cta-content">
              <h3>Still need help?</h3>
              <p>Our support team is available 24/7 to assist you</p>
            </div>
            <Link href="/contact" className="cta-btn">
              Contact Support
            </Link>
          </div>
        </section>

        <section className="popular-topics">
          <h2 className="section-title">Popular Topics</h2>
          <div className="topics-list">
            <button className="topic-item" onClick={() => setSelectedArticle(helpCategories[0].articles[0])}>
              <HelpCircle size={18} />
              <span>How to track my order</span>
            </button>
            <button className="topic-item" onClick={() => setSelectedArticle(helpCategories[1].articles[0])}>
              <HelpCircle size={18} />
              <span>What payment methods do you accept?</span>
            </button>
            <button className="topic-item" onClick={() => setSelectedArticle(helpCategories[2].articles[2])}>
              <HelpCircle size={18} />
              <span>How long does shipping take?</span>
            </button>
            <button className="topic-item" onClick={() => setSelectedArticle(helpCategories[3].articles[1])}>
              <HelpCircle size={18} />
              <span>How to initiate a return</span>
            </button>
            <button className="topic-item" onClick={() => setSelectedArticle(helpCategories[5].articles[1])}>
              <HelpCircle size={18} />
              <span>How to place an order</span>
            </button>
          </div>
        </section>
      </main>

      {/* Article Modal */}
      {selectedArticle && (
        <div className="article-modal-overlay" onClick={() => setSelectedArticle(null)}>
          <div className="article-modal" onClick={(e) => e.stopPropagation()}>
            <button className="article-modal-close" onClick={() => setSelectedArticle(null)} aria-label="Close article">
              <X size={24} />
            </button>
            <h2 className="article-modal-title">{selectedArticle.title}</h2>
            <div 
              className="article-modal-content"
              dangerouslySetInnerHTML={{ __html: selectedArticle.content }}
            />
            <div className="article-modal-footer">
              <p>Was this article helpful?</p>
              <div className="article-feedback">
                <button className="feedback-btn">👍 Yes</button>
                <button className="feedback-btn">👎 No</button>
              </div>
              <Link href="/contact" className="contact-link">
                Still need help? Contact Support
              </Link>
            </div>
          </div>
        </div>
      )}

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
