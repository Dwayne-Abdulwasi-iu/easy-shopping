// Quick test script to verify SendGrid email configuration
require('dotenv').config();
const nodemailer = require('nodemailer');

async function testEmail() {
  console.log('🧪 Testing SendGrid email configuration...\n');
  
  // Check environment variables
  console.log('Environment Variables:');
  console.log('  EMAIL_PROVIDER:', process.env.EMAIL_PROVIDER || 'not set');
  console.log('  SENDGRID_API_KEY:', process.env.SENDGRID_API_KEY ? 'SG.' + '*'.repeat(20) : 'not set');
  console.log('  EMAIL_FROM:', process.env.EMAIL_FROM || 'not set');
  console.log('\n');

  // Create transporter
  const transporter = nodemailer.createTransport({
    host: 'smtp.sendgrid.net',
    port: 587,
    secure: false,
    auth: {
      user: 'apikey',
      pass: process.env.SENDGRID_API_KEY
    }
  });

  // Test email
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'Easy Shopping <noreply@easyshopping.com>',
    to: 'lytleewayne@gmail.com',
    subject: '✅ Easy Shopping - SendGrid Test Email',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f4f4f4;">
        <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h1 style="color: #2563eb; margin-bottom: 20px;">🎉 SendGrid Test Successful!</h1>
          
          <p style="font-size: 16px; color: #333; line-height: 1.6;">
            This is a test email to confirm that your <strong>Easy Shopping</strong> platform's email system is working correctly.
          </p>
          
          <div style="background-color: #dbeafe; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="color: #1e40af; margin: 0 0 10px 0;">✓ Configuration Status</h3>
            <ul style="margin: 0; padding-left: 20px; color: #333;">
              <li>Email Provider: SendGrid</li>
              <li>Status: Connected</li>
              <li>Test Time: ${new Date().toLocaleString()}</li>
            </ul>
          </div>
          
          <p style="color: #666; font-size: 14px; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
            If you received this email, your SendGrid integration is working perfectly! ✨
          </p>
          
          <p style="color: #888; font-size: 12px; margin-top: 20px;">
            Easy Shopping - Global Marketplace<br>
            https://easy-shopping-5r5p.onrender.com
          </p>
        </div>
      </div>
    `,
    text: `Easy Shopping - SendGrid Test Email\n\nThis is a test email to confirm your email system is working correctly.\n\nSendGrid integration successful!\nTest Time: ${new Date().toLocaleString()}`
  };

  try {
    console.log('📨 Sending test email to lytleewayne@gmail.com...\n');
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ SUCCESS! Email sent successfully!');
    console.log('   Message ID:', info.messageId);
    console.log('   Response:', info.response);
    console.log('\n📬 Check your inbox at lytleewayne@gmail.com\n');
  } catch (error) {
    console.error('❌ FAILED! Email could not be sent:');
    console.error('   Error:', error.message);
    if (error.code) console.error('   Code:', error.code);
    console.log('\n💡 Troubleshooting:');
    console.log('   1. Verify SENDGRID_API_KEY is correct');
    console.log('   2. Check SendGrid API key has Mail Send permission');
    console.log('   3. Ensure EMAIL_PROVIDER=sendgrid in .env');
    console.log('\n');
  }
}

testEmail();
