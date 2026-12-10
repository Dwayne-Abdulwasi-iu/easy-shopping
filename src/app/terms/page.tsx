"use client"

import Link from 'next/link'
import { ArrowLeft, FileText, Shield, CreditCard, Package, Users, AlertCircle, Scale, Mail } from 'lucide-react'

export default function TermsOfServicePage() {
  return (
    <div className="terms-page">
      {/* Header */}
      <header className="terms-header">
        <div className="container">
          <Link href="/" className="back-link">
            <ArrowLeft size={20} />
            Back to Home
          </Link>
          <div className="terms-title-section">
            <FileText size={48} className="terms-icon" />
            <h1>Terms of Service</h1>
            <p className="last-updated">Last updated: December 10, 2026</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="terms-content">
        <div className="container">
          <div className="terms-intro">
            <p>
              Welcome to Easy Shopping! These Terms of Service ("Terms") govern your use of our website, 
              products, and services. By accessing or using Easy Shopping, you agree to be bound by these Terms. 
              Please read them carefully before using our platform.
            </p>
          </div>

          <div className="terms-sections">
            {/* Section 1 */}
            <section className="terms-section">
              <div className="section-header">
                <Users size={24} />
                <h2>1. Account Registration</h2>
              </div>
              <div className="section-content">
                <p>To access certain features of Easy Shopping, you may need to create an account. When registering, you agree to:</p>
                <ul>
                  <li>Provide accurate, current, and complete information</li>
                  <li>Maintain and promptly update your account information</li>
                  <li>Keep your password secure and confidential</li>
                  <li>Be responsible for all activities under your account</li>
                  <li>Notify us immediately of any unauthorized access</li>
                </ul>
                <p>You must be at least 18 years old to create an account. We reserve the right to suspend or terminate accounts that violate these Terms.</p>
              </div>
            </section>

            {/* Section 2 */}
            <section className="terms-section">
              <div className="section-header">
                <Package size={24} />
                <h2>2. Products and Orders</h2>
              </div>
              <div className="section-content">
                <h3>Product Information</h3>
                <p>We strive to display accurate product descriptions, images, and pricing. However, we do not warrant that product descriptions or other content is accurate, complete, or error-free.</p>
                
                <h3>Order Acceptance</h3>
                <p>Your order constitutes an offer to purchase. We reserve the right to accept or decline your order for any reason, including:</p>
                <ul>
                  <li>Product availability</li>
                  <li>Errors in product or pricing information</li>
                  <li>Suspected fraudulent activity</li>
                  <li>Order quantity limits</li>
                </ul>

                <h3>Pricing</h3>
                <p>Prices are shown in USD for reference. Checkouts for Nigerian shipping addresses display prices in NGN; checkouts for other countries continue to display prices in USD. Paystack and Flutterwave process payments in NGN after the order total is converted at checkout. Your card issuer may apply its own conversion or fees. Prices are subject to change without notice, and we are not responsible for typographical errors.</p>
              </div>
            </section>

            {/* Section 3 */}
            <section className="terms-section">
              <div className="section-header">
                <CreditCard size={24} />
                <h2>3. Payment Terms</h2>
              </div>
              <div className="section-content">
                <p>By placing an order, you agree to the following payment terms:</p>
                <ul>
                  <li>You authorize us to charge the payment method provided</li>
                  <li>All payments are processed securely through our payment partners</li>
                  <li>You are responsible for any applicable taxes and fees</li>
                  <li>Payment must be received before order processing</li>
                </ul>
                <p>We accept major credit cards, debit cards, and other payment methods as displayed at checkout.</p>
              </div>
            </section>

            {/* Section 4 */}
            <section className="terms-section">
              <div className="section-header">
                <Package size={24} />
                <h2>4. Shipping and Delivery</h2>
              </div>
              <div className="section-content">
                <p>Shipping terms and delivery times vary based on your location and selected shipping method:</p>
                <ul>
                  <li>Estimated delivery times are not guaranteed</li>
                  <li>Risk of loss transfers to you upon delivery to the carrier</li>
                  <li>You are responsible for providing accurate shipping information</li>
                  <li>Additional customs duties or taxes may apply for international orders</li>
                </ul>
                <p>We are not liable for delays caused by carriers, customs, or circumstances beyond our control.</p>
              </div>
            </section>

            {/* Section 5 */}
            <section className="terms-section">
              <div className="section-header">
                <ArrowLeft size={24} />
                <h2>5. Returns and Refunds</h2>
              </div>
              <div className="section-content">
                <p>We want you to be satisfied with your purchase. Our return policy includes:</p>
                <ul>
                  <li>Items may be returned within 30 days of delivery</li>
                  <li>Products must be unused and in original packaging</li>
                  <li>Certain items (e.g., personalized products) may not be eligible for return</li>
                  <li>Refunds will be processed to the original payment method</li>
                  <li>Shipping costs for returns may be the customer's responsibility</li>
                </ul>
                <p>To initiate a return, email <a href="mailto:easyshoppingfm@gmail.com">easyshoppingfm@gmail.com</a> with your order number and reason for return. Our support team will provide the next steps.</p>
              </div>
            </section>

            {/* Section 6 */}
            <section className="terms-section">
              <div className="section-header">
                <Shield size={24} />
                <h2>6. Intellectual Property</h2>
              </div>
              <div className="section-content">
                <p>All content on Easy Shopping, including but not limited to text, graphics, logos, images, and software, is our property or the property of our licensors and is protected by intellectual property laws.</p>
                <p>You may not:</p>
                <ul>
                  <li>Copy, modify, or distribute our content without permission</li>
                  <li>Use our trademarks without written consent</li>
                  <li>Reverse engineer or attempt to extract source code</li>
                  <li>Use automated systems to access our platform without permission</li>
                </ul>
              </div>
            </section>

            {/* Section 7 */}
            <section className="terms-section">
              <div className="section-header">
                <AlertCircle size={24} />
                <h2>7. Prohibited Conduct</h2>
              </div>
              <div className="section-content">
                <p>When using Easy Shopping, you agree not to:</p>
                <ul>
                  <li>Violate any applicable laws or regulations</li>
                  <li>Infringe on the rights of others</li>
                  <li>Submit false or misleading information</li>
                  <li>Engage in fraudulent activities</li>
                  <li>Interfere with the operation of our platform</li>
                  <li>Attempt to gain unauthorized access to our systems</li>
                  <li>Use the platform for any illegal purpose</li>
                  <li>Harass or harm other users</li>
                </ul>
              </div>
            </section>

            {/* Section 8 */}
            <section className="terms-section">
              <div className="section-header">
                <Scale size={24} />
                <h2>8. Limitation of Liability</h2>
              </div>
              <div className="section-content">
                <p>To the fullest extent permitted by law:</p>
                <ul>
                  <li>Easy Shopping is provided "as is" without warranties of any kind</li>
                  <li>We are not liable for indirect, incidental, or consequential damages</li>
                  <li>Our total liability shall not exceed the amount you paid for the relevant order</li>
                  <li>We are not responsible for third-party content or services</li>
                </ul>
                <p>Some jurisdictions do not allow certain limitations, so some of these may not apply to you.</p>
              </div>
            </section>

            {/* Section 9 */}
            <section className="terms-section">
              <div className="section-header">
                <Shield size={24} />
                <h2>9. Privacy</h2>
              </div>
              <div className="section-content">
                <p>Your privacy is important to us. Our collection and use of personal information is governed by our Privacy Policy, which is incorporated into these Terms by reference.</p>
                <p><Link href="/privacy">Read our Privacy Policy</Link> for details about the information we collect and payment processing through Paystack and Flutterwave.</p>
              </div>
            </section>

            {/* Section 10 */}
            <section className="terms-section">
              <div className="section-header">
                <FileText size={24} />
                <h2>10. Changes to Terms</h2>
              </div>
              <div className="section-content">
                <p>We may update these Terms from time to time. Changes will be effective immediately upon posting. Your continued use of Easy Shopping after changes constitutes acceptance of the updated Terms.</p>
                <p>We encourage you to review these Terms periodically.</p>
              </div>
            </section>

            {/* Section 11 */}
            <section className="terms-section">
              <div className="section-header">
                <Scale size={24} />
                <h2>11. Governing Law</h2>
              </div>
              <div className="section-content">
                <p>These Terms shall be governed by and construed in accordance with the laws of the United States, without regard to conflict of law principles.</p>
                <p>Any disputes arising from these Terms or your use of Easy Shopping shall be resolved through binding arbitration or in the courts of competent jurisdiction.</p>
              </div>
            </section>

            {/* Contact Section */}
            <section className="terms-section contact-section">
              <div className="section-header">
                <Mail size={24} />
                <h2>12. Contact Us</h2>
              </div>
              <div className="section-content">
                <p>If you have any questions about these Terms of Service, please contact us:</p>
                <div className="contact-info">
                  <p><strong>Customer support:</strong> <a href="mailto:easyshoppingfm@gmail.com">easyshoppingfm@gmail.com</a></p>
                </div>
                <div className="contact-links">
                  <Link href="/contact" className="btn btn-primary">
                    Contact Support
                  </Link>
                  <Link href="/faq" className="btn btn-outline">
                    View FAQ
                  </Link>
                </div>
              </div>
            </section>
          </div>

          {/* Agreement Notice */}
          <div className="terms-agreement">
            <p>
              By using Easy Shopping, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="terms-footer">
        <div className="container">
          <p>&copy; 2025 Easy Shopping. All rights reserved.</p>
          <div className="footer-links">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/contact">Contact Us</Link>
            <a href="mailto:easyshoppingfm@gmail.com">easyshoppingfm@gmail.com</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
