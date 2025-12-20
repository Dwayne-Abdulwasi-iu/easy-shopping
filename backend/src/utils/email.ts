import nodemailer from 'nodemailer';

// ===========================================
// EMAIL PROVIDER CONFIGURATION
// ===========================================

interface EmailConfig {
  provider: 'gmail' | 'sendgrid' | 'mailgun' | 'smtp';
  host?: string;
  port?: number;
  secure?: boolean;
  auth: {
    user?: string;
    pass?: string;
    apiKey?: string;
  };
}

// Determine email provider from environment
const getEmailConfig = (): EmailConfig => {
  const provider = process.env.EMAIL_PROVIDER || 'gmail';
  
  switch (provider) {
    case 'sendgrid':
      return {
        provider: 'sendgrid',
        host: 'smtp.sendgrid.net',
        port: 587,
        secure: false,
        auth: {
          user: 'apikey',
          pass: process.env.SENDGRID_API_KEY
        }
      };
    case 'mailgun':
      return {
        provider: 'mailgun',
        host: 'smtp.mailgun.org',
        port: 587,
        secure: false,
        auth: {
          user: process.env.MAILGUN_USER || `postmaster@${process.env.MAILGUN_DOMAIN}`,
          pass: process.env.MAILGUN_API_KEY
        }
      };
    case 'smtp':
      return {
        provider: 'smtp',
        host: process.env.EMAIL_HOST,
        port: parseInt(process.env.EMAIL_PORT || '587'),
        secure: process.env.EMAIL_SECURE === 'true',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      };
    case 'gmail':
    default:
      return {
        provider: 'gmail',
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS // Use Gmail App Password
        }
      };
  }
};

// Create transporter based on config
const createTransporter = () => {
  const config = getEmailConfig();
  
  // For Gmail, use service directly (more reliable)
  if (config.provider === 'gmail') {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: config.auth.user,
        pass: config.auth.pass
      }
    });
  }
  
  // For other providers, use host/port configuration
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.auth.user,
      pass: config.auth.pass || config.auth.apiKey
    }
  });
};

let transporter: nodemailer.Transporter;

// Initialize transporter (call after env is loaded)
const getTransporter = () => {
  if (!transporter) {
    transporter = createTransporter();
  }
  return transporter;
};

// Verify transporter connection
export const verifyEmailConnection = async (): Promise<boolean> => {
  try {
    const config = getEmailConfig();
    
    // Skip verification for SendGrid and Mailgun (API-based, no need to verify SMTP)
    if (config.provider === 'sendgrid' || config.provider === 'mailgun') {
      console.log(`✅ Email provider configured: ${config.provider.toUpperCase()}`);
      return true;
    }
    
    // Only verify SMTP connections (Gmail, custom SMTP)
    await getTransporter().verify();
    console.log('✅ Email server connection verified');
    return true;
  } catch (error) {
    console.error('❌ Email server connection failed:', error);
    return false;
  }
};

// ===========================================
// EMAIL TEMPLATES
// ===========================================

const getBaseTemplate = (content: string, previewText: string = '') => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Easy Shopping</title>
  <!--[if mso]>
  <style type="text/css">
    body, table, td {font-family: Arial, Helvetica, sans-serif !important;}
  </style>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #f4f7fa; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
  <!-- Preview Text -->
  <div style="display: none; max-height: 0; overflow: hidden;">
    ${previewText}
  </div>
  
  <!-- Email Container -->
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f4f7fa;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <!-- Main Content Box -->
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px 40px; border-radius: 16px 16px 0 0;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">
                      🛒 Easy Shopping
                    </h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Body Content -->
          <tr>
            <td style="padding: 40px;">
              ${content}
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 30px 40px; border-radius: 0 0 16px 16px; border-top: 1px solid #e2e8f0;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td align="center">
                    <p style="margin: 0 0 10px; color: #64748b; font-size: 14px;">
                      Need help? Contact us at <a href="mailto:support@easyshopping.com" style="color: #667eea;">support@easyshopping.com</a>
                    </p>
                    <p style="margin: 0; color: #94a3b8; font-size: 12px;">
                      © ${new Date().getFullYear()} Easy Shopping. All rights reserved.
                    </p>
                    <p style="margin: 10px 0 0; color: #94a3b8; font-size: 11px;">
                      You're receiving this email because you have an account with Easy Shopping.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

// ===========================================
// EMAIL SENDING FUNCTIONS
// ===========================================

interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: any;
}

const sendEmail = async (
  to: string,
  subject: string,
  html: string,
  text?: string
): Promise<SendEmailResult> => {
  // Check if email is configured
  const config = getEmailConfig();
  if (!config.auth.user && !config.auth.pass && !config.auth.apiKey) {
    console.warn('⚠️  Email not configured - skipping email send');
    return { success: false, error: new Error('Email not configured') };
  }

  const mailOptions = {
    from: `"Easy Shopping" <${process.env.EMAIL_FROM || process.env.EMAIL_USER || 'noreply@easyshopping.com'}>`,
    to,
    subject,
    html,
    text: text || html.replace(/<[^>]*>/g, '') // Strip HTML for plain text version
  };

  try {
    // In development mode or when email mocking is enabled, log instead of sending
    if (process.env.EMAIL_MOCK === 'true' || (!config.auth.user && !config.auth.pass && !config.auth.apiKey)) {
      console.log('📧 [MOCK EMAIL]');
      console.log(`   To: ${to}`);
      console.log(`   Subject: ${subject}`);
      console.log(`   Preview: ${html.substring(0, 100)}...`);
      return { success: true, messageId: 'mock-' + Date.now() };
    }

    const info = await getTransporter().sendMail(mailOptions);
    console.log(`✅ Email sent to ${to}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error: any) {
    console.error(`❌ Failed to send email to ${to}:`, error.message);
    return { success: false, error };
  }
};

// ===========================================
// SPECIFIC EMAIL FUNCTIONS
// ===========================================

// Send OTP verification email
export const sendOTPEmail = async (email: string, otp: string, firstName: string): Promise<SendEmailResult> => {
  const content = `
    <h2 style="margin: 0 0 20px; color: #1e293b; font-size: 24px;">Welcome, ${firstName}! 👋</h2>
    <p style="margin: 0 0 20px; color: #475569; font-size: 16px; line-height: 1.6;">
      Thank you for registering with Easy Shopping. To complete your registration, please use the verification code below:
    </p>
    
    <div style="text-align: center; margin: 30px 0;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 12px; padding: 25px 40px; display: inline-block;">
        <span style="font-size: 42px; font-weight: 700; color: #ffffff; letter-spacing: 12px; font-family: 'Courier New', monospace;">${otp}</span>
      </div>
    </div>
    
    <p style="margin: 0 0 10px; color: #64748b; font-size: 14px; text-align: center;">
      ⏱️ This code will expire in <strong>10 minutes</strong>
    </p>
    
    <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px 20px; margin: 25px 0; border-radius: 0 8px 8px 0;">
      <p style="margin: 0; color: #92400e; font-size: 14px;">
        <strong>Security Tip:</strong> Never share this code with anyone. Easy Shopping will never ask for your OTP via phone or email.
      </p>
    </div>
    
    <p style="margin: 0; color: #94a3b8; font-size: 13px;">
      If you didn't create an account with Easy Shopping, please ignore this email.
    </p>
  `;

  return sendEmail(
    email,
    `${otp} is your Easy Shopping verification code`,
    getBaseTemplate(content, `Your verification code is ${otp}. Valid for 10 minutes.`),
    `Your Easy Shopping verification code is: ${otp}\n\nThis code will expire in 10 minutes.\n\nIf you didn't request this code, please ignore this email.`
  );
};

// Send verification email with link
export const sendVerificationEmail = async (email: string, verificationToken: string): Promise<SendEmailResult> => {
  const verificationUrl = `${process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:3000'}/verify-email?token=${verificationToken}`;
  
  const content = `
    <h2 style="margin: 0 0 20px; color: #1e293b; font-size: 24px;">Verify Your Email Address 📧</h2>
    <p style="margin: 0 0 20px; color: #475569; font-size: 16px; line-height: 1.6;">
      Thanks for signing up! Please verify your email address to get started with Easy Shopping.
    </p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${verificationUrl}" 
         style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 16px 40px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 16px;">
        Verify Email Address
      </a>
    </div>
    
    <p style="margin: 20px 0 10px; color: #64748b; font-size: 14px;">
      Or copy and paste this link into your browser:
    </p>
    <p style="margin: 0; padding: 15px; background-color: #f1f5f9; border-radius: 8px; word-break: break-all; font-size: 13px; color: #475569;">
      ${verificationUrl}
    </p>
    
    <p style="margin: 25px 0 0; color: #94a3b8; font-size: 13px;">
      This link will expire in 24 hours. If you didn't create an account, please ignore this email.
    </p>
  `;

  return sendEmail(
    email,
    'Verify your Easy Shopping account',
    getBaseTemplate(content, 'Please verify your email address to complete your registration.'),
    `Verify your Easy Shopping account\n\nClick the link below to verify your email:\n${verificationUrl}\n\nThis link expires in 24 hours.`
  );
};

// Send password reset email
export const sendPasswordResetEmail = async (email: string, resetToken: string): Promise<SendEmailResult> => {
  const resetUrl = `${process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
  
  const content = `
    <h2 style="margin: 0 0 20px; color: #1e293b; font-size: 24px;">Reset Your Password 🔐</h2>
    <p style="margin: 0 0 20px; color: #475569; font-size: 16px; line-height: 1.6;">
      We received a request to reset your password. Click the button below to create a new password:
    </p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${resetUrl}" 
         style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: #ffffff; padding: 16px 40px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 16px;">
        Reset Password
      </a>
    </div>
    
    <p style="margin: 20px 0 10px; color: #64748b; font-size: 14px;">
      Or copy and paste this link into your browser:
    </p>
    <p style="margin: 0; padding: 15px; background-color: #f1f5f9; border-radius: 8px; word-break: break-all; font-size: 13px; color: #475569;">
      ${resetUrl}
    </p>
    
    <div style="background-color: #fee2e2; border-left: 4px solid #ef4444; padding: 15px 20px; margin: 25px 0; border-radius: 0 8px 8px 0;">
      <p style="margin: 0; color: #991b1b; font-size: 14px;">
        <strong>Important:</strong> This link will expire in 1 hour. If you didn't request a password reset, please ignore this email or contact support.
      </p>
    </div>
  `;

  return sendEmail(
    email,
    'Reset your Easy Shopping password',
    getBaseTemplate(content, 'You requested to reset your password. Click the link to create a new password.'),
    `Reset your Easy Shopping password\n\nClick the link below to reset your password:\n${resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, please ignore this email.`
  );
};

// Send order confirmation email
export const sendOrderConfirmationEmail = async (
  email: string,
  orderDetails: {
    id: string;
    total: number;
    currency?: string;
    currencySymbol?: string;
    status: string;
    items: Array<{ productName: string; quantity: number; price: number; imageUrl?: string; productId?: string }>;
    shippingAddress: { street: string; city: string; state: string; country: string; zipCode: string };
    paymentMethod: string;
    customerName?: string;
    orderDate?: Date;
  }
): Promise<SendEmailResult> => {
  const symbol = orderDetails.currencySymbol || '$';
  const currency = orderDetails.currency || 'USD';
  const customerName = orderDetails.customerName || 'Valued Customer';
  const orderDate = orderDetails.orderDate ? new Date(orderDetails.orderDate).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }) : new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  
  // Generate items HTML with images
  const itemsHtml = orderDetails.items.map(item => {
    const imageUrl = item.imageUrl || 'https://via.placeholder.com/80x80?text=Product';
    const itemTotal = (item.price * item.quantity).toFixed(2);
    
    return `
    <tr>
      <td style="padding: 15px 0; border-bottom: 1px solid #e2e8f0;">
        <table role="presentation" cellspacing="0" cellpadding="0">
          <tr>
            <td style="width: 80px; vertical-align: top;">
              <img src="${imageUrl}" alt="${item.productName}" width="70" height="70" style="border-radius: 8px; object-fit: cover; border: 1px solid #e2e8f0;" />
            </td>
            <td style="padding-left: 15px; vertical-align: top;">
              <span style="color: #1e293b; font-weight: 600; font-size: 15px; display: block; margin-bottom: 4px;">${item.productName}</span>
              <span style="color: #64748b; font-size: 13px;">Qty: ${item.quantity}</span>
            </td>
          </tr>
        </table>
      </td>
      <td style="padding: 15px 0; border-bottom: 1px solid #e2e8f0; text-align: right; vertical-align: top;">
        <span style="color: #1e293b; font-weight: 600; font-size: 15px;">${symbol}${itemTotal}</span>
        ${item.quantity > 1 ? `<br><span style="color: #64748b; font-size: 12px;">${symbol}${item.price.toFixed(2)} each</span>` : ''}
      </td>
    </tr>
  `}).join('');

  const content = `
    <h2 style="margin: 0 0 10px; color: #1e293b; font-size: 24px;">Thank you for your order! 🎉</h2>
    <p style="margin: 0 0 5px; color: #475569; font-size: 16px;">
      Hi ${customerName},
    </p>
    <p style="margin: 0 0 25px; color: #475569; font-size: 16px; line-height: 1.6;">
      We've received your order and are getting it ready. We'll send you another email when your order ships.
    </p>
    
    <!-- Order Info Header -->
    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 12px; padding: 20px; margin-bottom: 25px; color: white;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td>
            <span style="font-size: 13px; opacity: 0.9;">Order Number</span><br>
            <span style="font-size: 20px; font-weight: 700;">#${orderDetails.id}</span>
          </td>
          <td align="right">
            <span style="font-size: 13px; opacity: 0.9;">Order Date</span><br>
            <span style="font-size: 14px; font-weight: 500;">${orderDate}</span>
          </td>
        </tr>
      </table>
    </div>
    
    <!-- Order Items with Images -->
    <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; margin-bottom: 25px;">
      <div style="background-color: #f8fafc; padding: 15px 20px; border-bottom: 1px solid #e2e8f0;">
        <h3 style="margin: 0; color: #1e293b; font-size: 16px; font-weight: 600;">📦 Order Items</h3>
      </div>
      <div style="padding: 5px 20px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          ${itemsHtml}
        </table>
      </div>
      
      <!-- Order Summary -->
      <div style="background-color: #f8fafc; padding: 15px 20px; border-top: 1px solid #e2e8f0;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td style="padding: 5px 0; color: #64748b; font-size: 14px;">Subtotal</td>
            <td style="padding: 5px 0; text-align: right; color: #1e293b; font-size: 14px;">${symbol}${orderDetails.total.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #64748b; font-size: 14px;">Shipping</td>
            <td style="padding: 5px 0; text-align: right; color: #22c55e; font-size: 14px; font-weight: 500;">FREE</td>
          </tr>
          <tr>
            <td colspan="2" style="padding-top: 10px; border-top: 1px dashed #e2e8f0;"></td>
          </tr>
          <tr>
            <td style="padding: 5px 0; color: #1e293b; font-size: 18px; font-weight: 700;">Total</td>
            <td style="padding: 5px 0; text-align: right; color: #667eea; font-size: 20px; font-weight: 700;">${symbol}${orderDetails.total.toFixed(2)} ${currency}</td>
          </tr>
        </table>
      </div>
    </div>
    
    <!-- Shipping & Payment Details -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 25px;">
      <tr>
        <td width="48%" valign="top">
          <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; height: 100%;">
            <h4 style="margin: 0 0 12px; color: #1e293b; font-size: 14px; font-weight: 600;">
              📍 Shipping Address
            </h4>
            <p style="margin: 0; color: #64748b; font-size: 14px; line-height: 1.6;">
              ${orderDetails.shippingAddress.street}<br>
              ${orderDetails.shippingAddress.city}, ${orderDetails.shippingAddress.state}<br>
              ${orderDetails.shippingAddress.country} ${orderDetails.shippingAddress.zipCode}
            </p>
          </div>
        </td>
        <td width="4%"></td>
        <td width="48%" valign="top">
          <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; height: 100%;">
            <h4 style="margin: 0 0 12px; color: #1e293b; font-size: 14px; font-weight: 600;">
              💳 Payment Method
            </h4>
            <p style="margin: 0; color: #64748b; font-size: 14px;">
              ${orderDetails.paymentMethod.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </p>
            <p style="margin: 8px 0 0; color: #22c55e; font-size: 13px; font-weight: 500;">
              ✓ Payment Successful
            </p>
          </div>
        </td>
      </tr>
    </table>
    
    <!-- What's Next -->
    <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border-radius: 12px; padding: 20px; margin-bottom: 25px; border: 1px solid #bbf7d0;">
      <h4 style="margin: 0 0 12px; color: #166534; font-size: 15px; font-weight: 600;">🚀 What happens next?</h4>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td style="padding: 8px 0; color: #166534; font-size: 14px;">
            <span style="display: inline-block; width: 24px; height: 24px; background-color: #22c55e; color: white; border-radius: 50%; text-align: center; line-height: 24px; font-size: 12px; margin-right: 10px;">1</span>
            We're preparing your order
          </td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #166534; font-size: 14px;">
            <span style="display: inline-block; width: 24px; height: 24px; background-color: #86efac; color: #166534; border-radius: 50%; text-align: center; line-height: 24px; font-size: 12px; margin-right: 10px;">2</span>
            You'll receive a shipping confirmation email
          </td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #166534; font-size: 14px;">
            <span style="display: inline-block; width: 24px; height: 24px; background-color: #86efac; color: #166534; border-radius: 50%; text-align: center; line-height: 24px; font-size: 12px; margin-right: 10px;">3</span>
            Track your delivery from your dashboard
          </td>
        </tr>
      </table>
    </div>
    
    <div style="text-align: center;">
      <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard" 
         style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 16px 40px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 15px;">
        View Order Details
      </a>
    </div>
    
    <p style="margin: 25px 0 0; color: #94a3b8; font-size: 13px; text-align: center;">
      Need help? Reply to this email or contact us at support@easyshopping.com
    </p>
  `;

  return sendEmail(
    email,
    `Order Confirmed! #${orderDetails.id} 🎉`,
    getBaseTemplate(content, `Your order #${orderDetails.id} has been confirmed! Total: ${symbol}${orderDetails.total.toFixed(2)}`),
    `Order Confirmed!\n\nHi ${customerName},\n\nOrder #${orderDetails.id}\nDate: ${orderDate}\nTotal: ${symbol}${orderDetails.total.toFixed(2)} ${currency}\n\nItems:\n${orderDetails.items.map(i => `- ${i.productName} x${i.quantity}: ${symbol}${(i.price * i.quantity).toFixed(2)}`).join('\n')}\n\nShipping to:\n${orderDetails.shippingAddress.street}\n${orderDetails.shippingAddress.city}, ${orderDetails.shippingAddress.state}\n${orderDetails.shippingAddress.country} ${orderDetails.shippingAddress.zipCode}\n\nThank you for shopping with Easy Shopping!`
  );
};

// Send order status update email
export const sendOrderStatusEmail = async (
  email: string,
  orderDetails: { id: string; status: string; trackingNumber?: string }
): Promise<SendEmailResult> => {
  const statusMessages: Record<string, { emoji: string; title: string; message: string; color: string }> = {
    processing: {
      emoji: '⚙️',
      title: 'Order Processing',
      message: 'Your order is being prepared for shipment.',
      color: '#f59e0b'
    },
    shipped: {
      emoji: '🚚',
      title: 'Order Shipped!',
      message: 'Your order is on its way to you.',
      color: '#3b82f6'
    },
    delivered: {
      emoji: '✅',
      title: 'Order Delivered!',
      message: 'Your order has been delivered. Enjoy your purchase!',
      color: '#22c55e'
    },
    cancelled: {
      emoji: '❌',
      title: 'Order Cancelled',
      message: 'Your order has been cancelled. If you have any questions, please contact support.',
      color: '#ef4444'
    }
  };

  const statusInfo = statusMessages[orderDetails.status] || statusMessages.processing;

  const content = `
    <div style="text-align: center; margin-bottom: 25px;">
      <span style="font-size: 48px;">${statusInfo.emoji}</span>
      <h2 style="margin: 15px 0 10px; color: #1e293b; font-size: 24px;">${statusInfo.title}</h2>
      <p style="margin: 0; color: #64748b; font-size: 16px;">${statusInfo.message}</p>
    </div>
    
    <div style="background-color: #f8fafc; border-radius: 12px; padding: 20px; text-align: center;">
      <span style="color: #64748b; font-size: 13px;">Order Number</span><br>
      <span style="color: #1e293b; font-size: 20px; font-weight: 700;">#${orderDetails.id}</span>
      <br><br>
      <span style="background-color: ${statusInfo.color}; color: white; padding: 6px 20px; border-radius: 20px; font-size: 14px; font-weight: 600;">
        ${orderDetails.status.toUpperCase()}
      </span>
    </div>
    
    ${orderDetails.trackingNumber ? `
    <div style="margin-top: 20px; padding: 15px; background-color: #dbeafe; border-radius: 8px;">
      <p style="margin: 0; color: #1e40af; font-size: 14px;">
        <strong>Tracking Number:</strong> ${orderDetails.trackingNumber}
      </p>
    </div>
    ` : ''}
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/dashboard" 
         style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 14px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 14px;">
        View Order Details
      </a>
    </div>
  `;

  return sendEmail(
    email,
    `Order #${orderDetails.id} - ${statusInfo.title}`,
    getBaseTemplate(content, `${statusInfo.title} - ${statusInfo.message}`),
    `${statusInfo.title}\n\nOrder #${orderDetails.id}\nStatus: ${orderDetails.status}\n\n${statusInfo.message}`
  );
};

// Send welcome email after successful registration
export const sendWelcomeEmail = async (email: string, firstName: string): Promise<SendEmailResult> => {
  const content = `
    <div style="text-align: center; margin-bottom: 25px;">
      <span style="font-size: 48px;">🎊</span>
      <h2 style="margin: 15px 0 10px; color: #1e293b; font-size: 28px;">Welcome to Easy Shopping!</h2>
      <p style="margin: 0; color: #64748b; font-size: 16px;">Hi ${firstName}, you're all set to start shopping!</p>
    </div>
    
    <p style="margin: 20px 0; color: #475569; font-size: 16px; line-height: 1.6; text-align: center;">
      Thank you for joining Easy Shopping. We're excited to have you as part of our community of smart shoppers from around the world.
    </p>
    
    <div style="background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%); border-radius: 12px; padding: 25px; margin: 25px 0;">
      <h3 style="margin: 0 0 15px; color: #1e293b; font-size: 16px; font-weight: 600; text-align: center;">What you can do:</h3>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td style="padding: 10px; text-align: center;">
            <span style="font-size: 24px;">🛒</span><br>
            <span style="color: #475569; font-size: 13px;">Browse Products</span>
          </td>
          <td style="padding: 10px; text-align: center;">
            <span style="font-size: 24px;">💰</span><br>
            <span style="color: #475569; font-size: 13px;">Get Best Prices</span>
          </td>
          <td style="padding: 10px; text-align: center;">
            <span style="font-size: 24px;">🌍</span><br>
            <span style="color: #475569; font-size: 13px;">Shop Globally</span>
          </td>
          <td style="padding: 10px; text-align: center;">
            <span style="font-size: 24px;">🔒</span><br>
            <span style="color: #475569; font-size: 13px;">Secure Payments</span>
          </td>
        </tr>
      </table>
    </div>
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/products" 
         style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 16px 40px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 16px;">
        Start Shopping Now
      </a>
    </div>
  `;

  return sendEmail(
    email,
    `Welcome to Easy Shopping, ${firstName}! 🎉`,
    getBaseTemplate(content, `Welcome ${firstName}! Your Easy Shopping account is ready.`),
    `Welcome to Easy Shopping, ${firstName}!\n\nYour account is all set up and ready to use.\n\nStart shopping now at ${process.env.FRONTEND_URL || 'http://localhost:3000'}/products`
  );
};

// Re-create transporter (useful after config changes)
export const recreateTransporter = () => {
  transporter = createTransporter();
};

// Send tracking information email to customer
export const sendTrackingEmail = async (
  email: string,
  orderDetails: {
    id: string;
    customerName: string;
    trackingNumber: string;
    trackingUrl?: string;
    supplier: string;
    estimatedDelivery?: string;
    items: { name: string; quantity: number }[];
  }
): Promise<SendEmailResult> => {
  const supplierNames: { [key: string]: string } = {
    'amazon': 'Amazon',
    'ebay': 'eBay',
    'temu': 'Temu',
    'aliexpress': 'AliExpress',
    'walmart': 'Walmart',
    'other': 'Our Supplier'
  };

  const supplierName = supplierNames[orderDetails.supplier] || 'Our Supplier';

  const itemsList = orderDetails.items.map(item => 
    `<tr>
      <td style="padding: 10px 0; border-bottom: 1px solid #e2e8f0; color: #475569;">${item.name}</td>
      <td style="padding: 10px 0; border-bottom: 1px solid #e2e8f0; color: #475569; text-align: center;">x${item.quantity}</td>
    </tr>`
  ).join('');

  const trackingButton = orderDetails.trackingUrl 
    ? `<a href="${orderDetails.trackingUrl}" 
         style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 16px 40px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 16px; margin-top: 20px;">
        Track Your Package
      </a>`
    : '';

  const content = `
    <div style="text-align: center; margin-bottom: 25px;">
      <span style="font-size: 48px;">📦</span>
      <h2 style="margin: 15px 0 10px; color: #1e293b; font-size: 28px;">Your Order Has Shipped!</h2>
      <p style="margin: 0; color: #64748b; font-size: 16px;">Hi ${orderDetails.customerName}, great news!</p>
    </div>
    
    <p style="margin: 20px 0; color: #475569; font-size: 16px; line-height: 1.6; text-align: center;">
      Your order <strong>#${orderDetails.id}</strong> is on its way to you!
    </p>
    
    <div style="background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%); border-radius: 12px; padding: 25px; margin: 25px 0;">
      <h3 style="margin: 0 0 15px; color: #1e293b; font-size: 16px; font-weight: 600;">Tracking Information</h3>
      
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 15px;">
        <tr>
          <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Tracking Number:</td>
          <td style="padding: 8px 0; color: #1e293b; font-weight: 600; font-size: 14px;">${orderDetails.trackingNumber}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Shipped via:</td>
          <td style="padding: 8px 0; color: #1e293b; font-weight: 600; font-size: 14px;">${supplierName}</td>
        </tr>
        ${orderDetails.estimatedDelivery ? `
        <tr>
          <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Estimated Delivery:</td>
          <td style="padding: 8px 0; color: #10b981; font-weight: 600; font-size: 14px;">${orderDetails.estimatedDelivery}</td>
        </tr>
        ` : ''}
      </table>
    </div>
    
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin: 25px 0;">
      <h3 style="margin: 0 0 15px; color: #1e293b; font-size: 16px; font-weight: 600;">Items in Your Order</h3>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <thead>
          <tr>
            <th style="padding: 10px 0; border-bottom: 2px solid #e2e8f0; color: #64748b; text-align: left; font-size: 12px; text-transform: uppercase;">Item</th>
            <th style="padding: 10px 0; border-bottom: 2px solid #e2e8f0; color: #64748b; text-align: center; font-size: 12px; text-transform: uppercase;">Qty</th>
          </tr>
        </thead>
        <tbody>
          ${itemsList}
        </tbody>
      </table>
    </div>
    
    <div style="text-align: center; margin-top: 30px;">
      ${trackingButton}
    </div>
    
    <div style="background: #fef3c7; border-radius: 8px; padding: 15px; margin: 25px 0; text-align: center;">
      <p style="margin: 0; color: #92400e; font-size: 14px;">
        📋 <strong>Pro tip:</strong> Save your tracking number for easy reference!
      </p>
    </div>
  `;

  return sendEmail(
    email,
    `📦 Your Order #${orderDetails.id} Has Shipped!`,
    getBaseTemplate(content, `Your order is on its way! Track it with: ${orderDetails.trackingNumber}`),
    `Your Order Has Shipped!\n\nOrder #${orderDetails.id}\nTracking Number: ${orderDetails.trackingNumber}\nShipped via: ${supplierName}\n${orderDetails.estimatedDelivery ? `Estimated Delivery: ${orderDetails.estimatedDelivery}` : ''}\n\n${orderDetails.trackingUrl ? `Track your package: ${orderDetails.trackingUrl}` : ''}`
  );
};

// ===========================================
// NEWSLETTER EMAILS
// ===========================================

export const sendNewsletterEmail = async (
  email: string,
  deals: any[],
  newArrivals: any[]
): Promise<SendEmailResult> => {
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
  
  const dealsHtml = deals.slice(0, 4).map(product => `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 15px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td style="width: 100px; vertical-align: top;">
            <img src="${product.imageUrl || product.image}" alt="${product.name}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 8px;" />
          </td>
          <td style="padding-left: 15px; vertical-align: top;">
            <h3 style="margin: 0 0 8px; color: #1e293b; font-size: 16px; font-weight: 600;">${product.name}</h3>
            <p style="margin: 0 0 8px; color: #64748b; font-size: 14px; line-height: 1.4;">${(product.description || '').substring(0, 80)}...</p>
            <div style="margin-top: 10px;">
              ${product.originalPrice ? `<span style="color: #94a3b8; text-decoration: line-through; font-size: 14px; margin-right: 8px;">$${product.originalPrice}</span>` : ''}
              <span style="color: #10b981; font-size: 20px; font-weight: 700;">$${product.price}</span>
              ${product.originalPrice ? `<span style="background: #fef3c7; color: #92400e; padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: 600; margin-left: 10px;">SAVE ${Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%</span>` : ''}
            </div>
            <a href="${baseUrl}/products/${product._id || product.id}" style="display: inline-block; margin-top: 12px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">
              View Deal →
            </a>
          </td>
        </tr>
      </table>
    </div>
  `).join('');

  const newArrivalsHtml = newArrivals.slice(0, 4).map(product => `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 15px;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
        <tr>
          <td style="width: 100px; vertical-align: top;">
            <img src="${product.imageUrl || product.image}" alt="${product.name}" style="width: 100px; height: 100px; object-fit: cover; border-radius: 8px;" />
          </td>
          <td style="padding-left: 15px; vertical-align: top;">
            <h3 style="margin: 0 0 8px; color: #1e293b; font-size: 16px; font-weight: 600;">${product.name}</h3>
            <p style="margin: 0 0 8px; color: #64748b; font-size: 14px; line-height: 1.4;">${(product.description || '').substring(0, 80)}...</p>
            <div style="margin-top: 10px;">
              <span style="color: #6366f1; font-size: 20px; font-weight: 700;">$${product.price}</span>
              <span style="background: #dbeafe; color: #1e40af; padding: 4px 8px; border-radius: 6px; font-size: 12px; font-weight: 600; margin-left: 10px;">NEW</span>
            </div>
            <a href="${baseUrl}/products/${product._id || product.id}" style="display: inline-block; margin-top: 12px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">
              Shop Now →
            </a>
          </td>
        </tr>
      </table>
    </div>
  `).join('');

  const content = `
    <div style="text-align: center; margin-bottom: 30px;">
      <span style="font-size: 48px;">🔥</span>
      <h2 style="margin: 15px 0 10px; color: #1e293b; font-size: 28px;">Hot Deals & New Arrivals!</h2>
      <p style="margin: 0; color: #64748b; font-size: 16px;">Check out what's fresh this week</p>
    </div>

    ${deals.length > 0 ? `
      <div style="margin: 30px 0;">
        <h3 style="margin: 0 0 20px; color: #1e293b; font-size: 22px; font-weight: 700; text-align: center;">
          💰 Hot Deals - Limited Time!
        </h3>
        ${dealsHtml}
      </div>
    ` : ''}

    ${newArrivals.length > 0 ? `
      <div style="margin: 30px 0;">
        <h3 style="margin: 0 0 20px; color: #1e293b; font-size: 22px; font-weight: 700; text-align: center;">
          ✨ Fresh Arrivals
        </h3>
        ${newArrivalsHtml}
      </div>
    ` : ''}

    <div style="text-align: center; margin: 40px 0 30px;">
      <a href="${baseUrl}/products" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 16px 40px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 16px;">
        View All Products
      </a>
    </div>

    <div style="background: #f8fafc; border-radius: 8px; padding: 20px; margin: 25px 0; text-align: center;">
      <p style="margin: 0 0 10px; color: #475569; font-size: 14px;">
        You're receiving this email because you subscribed to our newsletter.
      </p>
      <a href="${baseUrl}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}" style="color: #6366f1; text-decoration: none; font-size: 14px;">
        Unsubscribe from newsletter
      </a>
    </div>
  `;

  return sendEmail(
    email,
    '🔥 Hot Deals & New Arrivals - Easy Shopping',
    getBaseTemplate(content, 'Check out our latest deals and new products!'),
    `Hot Deals & New Arrivals!\n\nDon't miss out on these amazing offers. Visit ${baseUrl}/products to see more.\n\nUnsubscribe: ${baseUrl}/api/newsletter/unsubscribe?email=${encodeURIComponent(email)}`
  );
};

export const sendWelcomeNewsletterEmail = async (email: string): Promise<SendEmailResult> => {
  const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
  
  const content = `
    <div style="text-align: center; margin-bottom: 30px;">
      <span style="font-size: 48px;">🎉</span>
      <h2 style="margin: 15px 0 10px; color: #1e293b; font-size: 28px;">Welcome to Easy Shopping!</h2>
      <p style="margin: 0; color: #64748b; font-size: 16px;">Thanks for subscribing to our newsletter</p>
    </div>

    <p style="margin: 20px 0; color: #475569; font-size: 16px; line-height: 1.6;">
      You're now part of our exclusive community! Here's what you can expect:
    </p>

    <div style="background: #f8fafc; border-radius: 12px; padding: 25px; margin: 25px 0;">
      <ul style="margin: 0; padding: 0 0 0 20px; color: #475569; font-size: 15px; line-height: 2;">
        <li>🔥 <strong>Hot Deals</strong> - Special offers and discounts up to 70% off</li>
        <li>✨ <strong>New Arrivals</strong> - Be the first to see our latest products</li>
        <li>🎁 <strong>Free Giveaways</strong> - Exclusive contests and prizes</li>
        <li>💎 <strong>VIP Access</strong> - Early access to sales and limited editions</li>
      </ul>
    </div>

    <div style="text-align: center; margin: 40px 0 30px;">
      <a href="${baseUrl}/products" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; padding: 16px 40px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: 600; font-size: 16px;">
        Start Shopping
      </a>
    </div>

    <div style="background: #dbeafe; border-radius: 8px; padding: 20px; margin: 25px 0; text-align: center;">
      <p style="margin: 0; color: #1e40af; font-size: 14px;">
        💌 You'll receive updates about new deals and arrivals weekly!
      </p>
    </div>
  `;

  return sendEmail(
    email,
    '🎉 Welcome to Easy Shopping Newsletter!',
    getBaseTemplate(content, 'Welcome to our exclusive newsletter!'),
    `Welcome to Easy Shopping!\n\nThanks for subscribing! You'll now receive updates about hot deals, new arrivals, and special offers.\n\nVisit ${baseUrl}/products to start shopping.`
  );
};