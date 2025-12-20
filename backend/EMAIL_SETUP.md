# Email Configuration for Easy Shopping

## Overview
The application sends transactional emails for various features including newsletter subscriptions, password resets, order confirmations, etc.

## Current Issue
The newsletter subscription endpoint is returning a 500 error because email credentials are not configured on Render.

## Solution: Configure Email on Render

### Option 1: Gmail (Recommended for Testing)

1. **Set up Gmail App Password:**
   - Go to your Google Account settings
   - Enable 2-Factor Authentication if not already enabled
   - Go to Security > 2-Step Verification > App passwords
   - Generate a new app password for "Mail"
   - Copy the 16-character password

2. **Add Environment Variables on Render:**
   - Go to your Render dashboard
   - Select your backend service
   - Go to "Environment" tab
   - Add these variables:
     ```
     EMAIL_PROVIDER=gmail
     EMAIL_USER=your-email@gmail.com
     EMAIL_PASS=your-16-char-app-password
     EMAIL_FROM=noreply@easyshopping.com
     ```

### Option 2: SendGrid (Recommended for Production)

1. **Create SendGrid Account:**
   - Sign up at https://sendgrid.com (free tier: 100 emails/day)
   - Verify your email
   - Create an API key in Settings > API Keys

2. **Add Environment Variables on Render:**
   ```
   EMAIL_PROVIDER=sendgrid
   SENDGRID_API_KEY=your-sendgrid-api-key
   EMAIL_FROM=noreply@easyshopping.com
   ```

### Option 3: Other Providers

**Mailgun:**
```
EMAIL_PROVIDER=mailgun
MAILGUN_API_KEY=your-mailgun-api-key
MAILGUN_DOMAIN=your-mailgun-domain
EMAIL_FROM=noreply@easyshopping.com
```

**Custom SMTP:**
```
EMAIL_PROVIDER=smtp
EMAIL_HOST=smtp.yourprovider.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-smtp-username
EMAIL_PASS=your-smtp-password
EMAIL_FROM=noreply@easyshopping.com
```

## Temporary Solution (Skip Emails)

If you want the newsletter subscription to work without sending emails, add this environment variable:

```
EMAIL_MOCK=true
```

This will:
- Allow newsletter subscriptions to succeed
- Log email details to console instead of sending
- Not require email credentials

## Restart Required

After adding environment variables on Render:
1. Render will automatically redeploy your service
2. Or manually trigger a redeploy if auto-deploy is disabled
3. Monitor the logs to confirm email configuration is working

## Testing

After configuration, test the newsletter subscription:
```bash
curl -X POST https://easy-shopping-5r5p.onrender.com/api/newsletter/subscribe \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com"}'
```

Expected response:
```json
{
  "message": "Successfully subscribed to our newsletter!",
  "subscription": {
    "email": "test@example.com",
    "subscribedAt": "2025-12-20T..."
  }
}
```

## Monitoring

Check your Render logs for email-related messages:
- `✅ Email sent to ...` - Success
- `⚠️ Email not configured - skipping email send` - Missing config
- `❌ Failed to send email to ...` - Send error
- `📧 [MOCK EMAIL]` - Mock mode enabled
