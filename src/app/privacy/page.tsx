import Link from 'next/link'
import { ArrowLeft, FileText, Shield, CreditCard, Database, Mail } from 'lucide-react'

export default function PrivacyPolicyPage() {
  return (
    <div className="terms-page">
      <header className="terms-header">
        <div className="container">
          <Link href="/" className="back-link">
            <ArrowLeft size={20} />
            Back to Home
          </Link>
          <div className="terms-title-section">
            <Shield size={48} className="terms-icon" />
            <h1>Privacy Policy</h1>
            <p className="last-updated">Last updated: December 10, 2026</p>
          </div>
        </div>
      </header>

      <main className="terms-content">
        <div className="container">
          <div className="terms-intro">
            <p>
              This policy explains what information Easy Shopping uses when you browse, create an account,
              place an order, or contact support. It also explains how our payment providers process payments.
            </p>
          </div>

          <div className="terms-sections">
            <section className="terms-section">
              <div className="section-header">
                <Database size={24} />
                <h2>Information We Use</h2>
              </div>
              <div className="section-content">
                <p>Depending on how you use the site, this can include:</p>
                <ul>
                  <li>Account details such as your name, email address, and password credentials</li>
                  <li>Delivery details such as recipient name, address, country, and phone number</li>
                  <li>Order contents, order history, payment status, and transaction references</li>
                  <li>Messages and details you choose to provide when contacting support</li>
                  <li>Authentication and cart data stored in your browser to support sign-in and shopping-cart features</li>
                </ul>
              </div>
            </section>

            <section className="terms-section">
              <div className="section-header">
                <FileText size={24} />
                <h2>How We Use Information</h2>
              </div>
              <div className="section-content">
                <p>We use this information to operate your account, maintain your cart and orders, arrange delivery, respond to support requests, confirm payment status, and protect the service from misuse.</p>
              </div>
            </section>

            <section className="terms-section">
              <div className="section-header">
                <CreditCard size={24} />
                <h2>Payment Providers</h2>
              </div>
              <div className="section-content">
                <p>When you choose Paystack or Flutterwave, you are redirected to that provider to complete payment. Those integrations process transactions in NGN and return transaction information such as the payment reference, amount, currency, and status so we can associate the payment with your order.</p>
                <p>Card and payment details are entered on the selected provider&apos;s payment page. Easy Shopping does not request or store your full card number or card security code in this checkout flow. The provider&apos;s handling of payment information is also subject to its own privacy policy and terms.</p>
              </div>
            </section>

            <section className="terms-section">
              <div className="section-header">
                <Shield size={24} />
                <h2>When Information Is Shared</h2>
              </div>
              <div className="section-content">
                <p>We share only information needed to complete the relevant service:</p>
                <ul>
                  <li>With Paystack or Flutterwave to initiate and verify a payment</li>
                  <li>With suppliers, marketplaces, delivery providers, or carriers when needed to fulfill and deliver an order</li>
                  <li>With service providers that help host, maintain, and secure the website</li>
                  <li>When required by law or to protect customers, the site, and our legal rights</li>
                </ul>
              </div>
            </section>

            <section className="terms-section" id="browser-storage">
              <div className="section-header">
                <Database size={24} />
                <h2>Browser Storage and Retention</h2>
              </div>
              <div className="section-content">
                <p>Easy Shopping uses browser local storage for sign-in state and, where applicable, a shopping cart. You can clear browser storage, but doing so may sign you out or remove a locally saved cart.</p>
                <p>We retain account, order, and support information for as long as needed to provide the service and handle operational, dispute, and legal requirements.</p>
              </div>
            </section>

            <section className="terms-section">
              <div className="section-header">
                <Mail size={24} />
                <h2>Your Questions and Requests</h2>
              </div>
              <div className="section-content">
                <p>For privacy questions or requests concerning your account information, contact <a href="mailto:easyshoppingfm@gmail.com">easyshoppingfm@gmail.com</a>. We may need to verify your identity before responding to an account-specific request.</p>
              </div>
            </section>
          </div>
        </div>
      </main>

      <footer className="terms-footer">
        <div className="container">
          <p>Questions? <a href="mailto:easyshoppingfm@gmail.com">easyshoppingfm@gmail.com</a></p>
          <div className="footer-links">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/contact">Contact Us</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
