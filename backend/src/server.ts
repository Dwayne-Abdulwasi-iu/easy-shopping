import adminStatsRouter from './routes/adminStats';
import geoRouter from './routes/geo';
import adminUsersRouter from './routes/adminUsers';
import adminSalesRouter from './routes/adminSales';
import adminOrdersRouter from './routes/adminOrders';
import wishlistRoutes from './routes/wishlist';
import addressRoutes from './routes/addresses';
import homeRoutes from './routes/home';
import newsletterRoutes from './routes/newsletter';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';

// Suppress specific deprecation warning for util._extend
const originalEmit = process.emit;
(process.emit as any) = function (name: string, data: any, ...args: any[]) {
  if (name === 'warning' && typeof data === 'object' && data.name === 'DeprecationWarning' && data.message.includes('util._extend')) {
    return false;
  }
  return originalEmit.apply(process, [name, data, ...args] as any);
};

// Import database connection
import connectDatabase from './config/database';

// Import routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import productRoutes from './routes/products';
import cartRoutes from './routes/cart';
import orderRoutes from './routes/orders';
import paymentRoutes from './routes/payments';
import adminRoutes from './routes/admin';
import adminProductsRouter from './routes/adminProducts';
import categoryRoutes from './routes/categories';

// Import middleware
import { errorHandler } from './middleware/errorHandler';
import { getProductImageBucket } from './middleware/upload';
import { authenticateToken } from './middleware/auth';
import { verifyEmailConnection } from './utils/email';

dotenv.config();

const app = express();
// Backend always uses port 5000 internally (Next.js proxies to it)
// Next.js uses the PORT environment variable (10000 on Render)
const PORT = 5000;

// Security middleware - Allow multiple origins
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'https://easy-shopping-5r5p.onrender.com',
  'https://easy-shopping-o9o8.onrender.com',
  'http://localhost:3000',
  'http://localhost:3001'
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}));

// Geo proxy route (for CORS-safe geolocation)
app.use('/api/geo', geoRouter);

// Rate limiting (simplified for demo)
const rateLimit = (req: any, res: any, next: any) => next();
app.use('/api/', rateLimit);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve product images from MongoDB GridFS, then fall through to legacy disk uploads.
app.get('/uploads/products/:filename', async (req, res, next) => {
  try {
    const bucket = getProductImageBucket();
    const files = await bucket.find({ filename: req.params.filename })
      .sort({ uploadDate: -1 })
      .limit(1)
      .toArray();

    if (files.length === 0) {
      next();
      return;
    }

    const file = files[0];
    const contentType = file.metadata?.contentType;
    res.setHeader('Content-Type', typeof contentType === 'string' ? contentType : 'application/octet-stream');
    res.setHeader('Content-Length', file.length);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

    const downloadStream = bucket.openDownloadStream(file._id);
    downloadStream.on('error', next);
    downloadStream.pipe(res);
  } catch (error) {
    next(error);
  }
});

// Serve legacy product uploads, videos, and profile images from disk.
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    message: '🌍 Easy Shopping API - Global Marketplace (Excluding Africa)'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', authenticateToken, userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/home', homeRoutes);
app.use('/api/cart', cartRoutes); // Cart handles auth internally for guest/user support
app.use('/api/orders', authenticateToken, orderRoutes);
app.use('/api/payments', paymentRoutes); // Payment routes handle their own auth
app.use('/api/admin', authenticateToken, adminRoutes);
app.use('/api/admin/products', adminProductsRouter);
app.use('/api/admin/users', adminUsersRouter);
app.use('/api/admin/stats', adminStatsRouter);
app.use('/api/admin/sales', adminSalesRouter);
app.use('/api/admin/orders', adminOrdersRouter);
app.use('/api/categories', categoryRoutes);
app.use('/api/wishlist', wishlistRoutes); // Wishlist handles auth at route level
app.use('/api/addresses', authenticateToken, addressRoutes);
app.use('/api/newsletter', newsletterRoutes);

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'Easy Shopping API is running!',
    features: [
      '🌍 African country restrictions (blocked)',
      '👨‍💼 Admin dashboard with user locations',
      '💳 Multiple payment gateways',
      '🛒 Marketplace integration (Temu/AliExpress)',
      '📧 Email verification system',
      '🔐 JWT authentication'
    ]
  });
});

// 404 handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
    availableEndpoints: [
      '/api/auth/*',
      '/api/products/*',
      '/api/cart/*',
      '/api/orders/*',
      '/api/payments/*',
      '/api/admin/*'
    ]
  });
});

// Global error handler
app.use(errorHandler);

// Connect to database and start server
const startServer = async () => {
  try {
    await connectDatabase();
    
    // Verify email connection (non-blocking)
    verifyEmailConnection().then(connected => {
      if (connected) {
        console.log('📧 Email server connected');
      } else {
        console.log('⚠️  Email server not configured (emails will be logged)');
      }
    });
    
    app.listen(PORT, () => {
      console.log('🚀 Server running on port ' + PORT);
      console.log('📊 Environment: ' + (process.env.NODE_ENV || 'development'));
      console.log('🌍 Frontend URL: ' + process.env.FRONTEND_URL);
      console.log('🛡️  African countries blocked');
      console.log('💳 Payment gateways: PayPal, Paystack, Stripe, Amazon Pay, Authorize.Net');
      console.log('📦 MongoDB connected');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

export default app;
