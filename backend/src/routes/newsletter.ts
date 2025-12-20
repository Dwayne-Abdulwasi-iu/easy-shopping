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

  try {
    // Check if email already exists
    const existingSubscription = await Newsletter.findOne({ email })
    
    if (existingSubscription) {
      if (existingSubscription.isActive) {
        res.status(400)
        throw new Error('This email is already subscribed')
      } else {
        // Reactivate subscription
        existingSubscription.isActive = true
        existingSubscription.subscribedAt = new Date()
        await existingSubscription.save()
        
        // Send welcome email (non-blocking)
        sendWelcomeNewsletterEmail(email).catch(emailError => {
          console.error('Failed to send welcome email:', emailError)
        })
        
        res.status(200).json({
          message: 'Welcome back! Your subscription has been reactivated.',
          subscription: {
            email: existingSubscription.email,
            subscribedAt: existingSubscription.subscribedAt
          }
        })
        return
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
  } catch (error: any) {
    console.error('Newsletter subscription error:', error)
    // Re-throw to be handled by error handler
    throw error
  }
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
  // Get all active subscribers
  const subscribers = await Newsletter.find({ isActive: true })

  if (subscribers.length === 0) {
    res.status(404)
    throw new Error('No active subscribers found')
  }

  // Get hot deals (products with original price, sorted by newest)
  const deals = await Product.find({ 
    isActive: true, 
    inStock: true,
    originalPrice: { $exists: true, $ne: null }
  })
    .sort({ createdAt: -1 })
    .limit(4)
    .lean()

  // Get new arrivals (newest products from last 30 days)
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  
  const newArrivals = await Product.find({
    isActive: true,
    inStock: true,
    createdAt: { $gte: thirtyDaysAgo }
  })
    .sort({ createdAt: -1 })
    .limit(4)
    .lean()

  if (deals.length === 0 && newArrivals.length === 0) {
    res.status(400)
    throw new Error('No deals or new arrivals to send')
  }

  // Send emails to all subscribers
  const emailPromises = subscribers.map(subscriber => 
    sendNewsletterEmail(subscriber.email, deals, newArrivals)
      .catch(error => {
        console.error(`Failed to send email to ${subscriber.email}:`, error)
        return { success: false, email: subscriber.email }
      })
  )

  const results = await Promise.all(emailPromises)
  const successCount = results.filter(r => r.success).length
  const failCount = results.length - successCount

  res.status(200).json({
    message: `Newsletter sent successfully`,
    totalSubscribers: subscribers.length,
    successCount,
    failCount,
    dealsCount: deals.length,
    newArrivalsCount: newArrivals.length
  })
}))

export default router
