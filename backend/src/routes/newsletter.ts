import { Router } from 'express'
import Newsletter from '../models/Newsletter'
import { asyncHandler } from '../middleware/errorHandler'
import { sendNewsletterEmail, sendWelcomeNewsletterEmail } from '../utils/email'
import { Product } from '../models/Product'

const router = Router()

// Subscribe to newsletter
router.post('/subscribe', asyncHandler(async (req, res) => {
  const { email } = req.body

  if (!email) {
    res.status(400)
    throw new Error('Email is required')
  }

  // Validate email format
  const emailRegex = /^\S+@\S+\.\S+$/
  if (!emailRegex.test(email)) {
    res.status(400)
    throw new Error('Please provide a valid email address')
  }

  // Check if email already exists
  const existingSubscription = await Newsletter.findOne({ email })
  
  if (existingSubscription) {
    if (existingSubscription.isActive) {
      return res.status(400).json({
        message: 'This email is already subscribed to our newsletter!'
      })
    } else {
      // Reactivate subscription
      existingSubscription.isActive = true
      existingSubscription.subscribedAt = new Date()
      await existingSubscription.save()
      
      // Send welcome email (non-blocking)
      sendWelcomeNewsletterEmail(email).catch(emailError => {
        console.error('Failed to send welcome email:', emailError)
      })
      
      return res.status(200).json({
        message: 'Welcome back! Your subscription has been reactivated.',
        subscription: {
          email: existingSubscription.email,
          subscribedAt: existingSubscription.subscribedAt
        }
      })
    }
  }

  // Create new subscription
  const subscription = await Newsletter.create({ email })

  // Send welcome email (non-blocking)
  sendWelcomeNewsletterEmail(email).catch(emailError => {
    console.error('Failed to send welcome email:', emailError)
  })

  res.status(201).json({
    message: 'Successfully subscribed to our newsletter!',
    subscription: {
      email: subscription.email,
      subscribedAt: subscription.subscribedAt
    }
  })
}))

// Unsubscribe from newsletter
router.post('/unsubscribe', asyncHandler(async (req, res) => {
  const { email } = req.body

  if (!email) {
    res.status(400)
    throw new Error('Email is required')
  }

  const subscription = await Newsletter.findOne({ email })

  if (!subscription) {
    res.status(404)
    throw new Error('Email not found in our subscriber list')
  }

  subscription.isActive = false
  await subscription.save()

  res.status(200).json({
    message: 'Successfully unsubscribed from newsletter'
  })
}))

// Get all subscribers (admin only)
router.get('/subscribers', asyncHandler(async (req, res) => {
  const subscribers = await Newsletter.find({ isActive: true })
    .select('email subscribedAt')
    .sort({ subscribedAt: -1 })

  res.status(200).json({
    count: subscribers.length,
    subscribers
  })
}))

// Send newsletter to all subscribers
router.post('/send', asyncHandler(async (req, res) => {
  try {
    // Get all active subscribers
    const subscribers = await Newsletter.find({ isActive: true })

    if (subscribers.length === 0) {
      return res.status(404).json({
        error: 'No active subscribers found'
      })
    }

    console.log(`📧 Sending newsletter to ${subscribers.length} subscribers`)

    // Get hot deals (products with original price, sorted by newest)
    const deals = await Product.find({ 
      stock: { $gt: 0 },
      originalPrice: { $exists: true, $ne: null }
    })
      .sort({ createdAt: -1 })
      .limit(4)
      .lean()

    // Get new arrivals (newest products from last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const newArrivals = await Product.find({
      stock: { $gt: 0 },
      createdAt: { $gte: thirtyDaysAgo }
    })
      .sort({ createdAt: -1 })
      .limit(4)
      .lean()

    console.log(`📦 Found ${deals.length} deals and ${newArrivals.length} new arrivals`)

    if (deals.length === 0 && newArrivals.length === 0) {
      return res.status(400).json({
        error: 'No deals or new arrivals available to send. Please add products first.'
      })
    }

    // Send response immediately to prevent timeout
    res.status(200).json({
      message: `Sending newsletter to ${subscribers.length} subscribers`,
      totalSubscribers: subscribers.length,
      dealsCount: deals.length,
      newArrivalsCount: newArrivals.length,
      status: 'processing'
    })

    // Send emails in background (non-blocking)
    Promise.all(
      subscribers.map(subscriber => 
        sendNewsletterEmail(subscriber.email, deals, newArrivals)
          .catch(error => {
            console.error(`Failed to send email to ${subscriber.email}:`, error)
            return { success: false, email: subscriber.email }
          })
      )
    ).then(results => {
      const successCount = results.filter(r => r && r.success).length
      const failCount = results.length - successCount
      console.log(`✅ Newsletter sent: ${successCount} success, ${failCount} failed`)
    }).catch(error => {
      console.error('Background email sending error:', error)
    })

  } catch (error: any) {
    console.error('Newsletter send error:', error)
    res.status(500).json({
      error: 'Failed to send newsletter',
      message: error.message
    })
  }
}))

export default router
