import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { User } from './models/User';
import { Product } from './models/Product';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/easy_shopping';

// Initial admin user
const adminUser = {
  name: 'Admin User',
  email: 'admin@easyshopping.com',
  password: 'admin123456', // Will be hashed by User model pre-save hook
  role: 'admin',
  country: 'US',
  status: 'active',
  isMainAdmin: true,
  emailVerified: true
};

// Initial products
const products = [
  {
    name: 'Wireless Bluetooth Headphones',
    description: 'High-quality wireless headphones with noise cancellation, 30-hour battery life, and premium sound quality. Perfect for music lovers and professionals.',
    price: 79.99,
    originalPrice: 129.99,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400',
    category: 'Electronics',
    stock: 50,
    rating: 4.5,
    reviews: 128,
    featured: true,
    views: 1542,
    purchases: 89
  },
  {
    name: 'Smart Watch Pro',
    description: 'Advanced smartwatch with health monitoring, GPS tracking, water resistance, and a stunning AMOLED display. Stay connected on the go.',
    price: 199.99,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400',
    category: 'Electronics',
    stock: 30,
    rating: 4.7,
    reviews: 256,
    featured: true,
    views: 2341,
    purchases: 156
  },
  {
    name: 'Premium Leather Jacket',
    description: 'Genuine leather jacket with a modern fit. Timeless style meets comfort. Perfect for any occasion.',
    price: 249.99,
    originalPrice: 399.99,
    image: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400',
    category: 'Clothing',
    stock: 25,
    rating: 4.8,
    reviews: 89,
    featured: true,
    views: 987,
    purchases: 45
  },
  {
    name: 'Portable Bluetooth Speaker',
    description: 'Compact and powerful Bluetooth speaker with 360° sound, waterproof design, and 20-hour playtime.',
    price: 59.99,
    originalPrice: 89.99,
    image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=400',
    category: 'Electronics',
    stock: 100,
    rating: 4.4,
    reviews: 312,
    featured: true,
    views: 1876,
    purchases: 234
  },
  {
    name: 'Running Shoes Ultra',
    description: 'Lightweight running shoes with advanced cushioning technology. Designed for maximum comfort and performance.',
    price: 129.99,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400',
    category: 'Sports',
    stock: 75,
    rating: 4.6,
    reviews: 445,
    featured: true,
    views: 3421,
    purchases: 312
  },
  {
    name: 'Organic Face Serum',
    description: 'All-natural face serum with vitamin C and hyaluronic acid. Brightens and hydrates for a youthful glow.',
    price: 34.99,
    originalPrice: 54.99,
    image: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400',
    category: 'Beauty',
    stock: 200,
    rating: 4.9,
    reviews: 178,
    featured: true,
    views: 2156,
    purchases: 421
  },
  {
    name: 'Mechanical Gaming Keyboard',
    description: 'RGB backlit mechanical keyboard with programmable keys, N-key rollover, and cherry MX switches.',
    price: 89.99,
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400',
    category: 'Electronics',
    stock: 45,
    rating: 4.7,
    reviews: 234,
    featured: false,
    views: 1234,
    purchases: 67
  },
  {
    name: 'Yoga Mat Premium',
    description: 'Extra thick yoga mat with non-slip surface. Perfect for yoga, pilates, and home workouts.',
    price: 39.99,
    image: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400',
    category: 'Sports',
    stock: 150,
    rating: 4.5,
    reviews: 167,
    featured: false,
    views: 876,
    purchases: 145
  },
  {
    name: 'Stainless Steel Water Bottle',
    description: 'Insulated water bottle keeps drinks cold for 24 hours or hot for 12 hours. Eco-friendly and durable.',
    price: 24.99,
    originalPrice: 39.99,
    image: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=400',
    category: 'Home & Garden',
    stock: 300,
    rating: 4.6,
    reviews: 521,
    featured: false,
    views: 2987,
    purchases: 678
  },
  {
    name: 'Wireless Charging Pad',
    description: 'Fast wireless charging pad compatible with all Qi-enabled devices. Sleek design with LED indicator.',
    price: 29.99,
    image: 'https://images.unsplash.com/photo-1586816879360-004f5b0c51e5?w=400',
    category: 'Electronics',
    stock: 80,
    rating: 4.3,
    reviews: 189,
    featured: false,
    views: 1543,
    purchases: 234
  },
  {
    name: 'Denim Jeans Classic Fit',
    description: 'Classic fit denim jeans made from premium cotton. Comfortable, durable, and stylish.',
    price: 69.99,
    originalPrice: 99.99,
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=400',
    category: 'Clothing',
    stock: 120,
    rating: 4.4,
    reviews: 278,
    featured: false,
    views: 1876,
    purchases: 198
  },
  {
    name: 'LED Desk Lamp',
    description: 'Adjustable LED desk lamp with multiple brightness levels and color temperatures. Eye-friendly design.',
    price: 44.99,
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=400',
    category: 'Home & Garden',
    stock: 60,
    rating: 4.5,
    reviews: 145,
    featured: false,
    views: 987,
    purchases: 89
  },
  {
    name: 'Fitness Tracker Band',
    description: 'Slim fitness tracker with heart rate monitor, sleep tracking, and 7-day battery life.',
    price: 49.99,
    originalPrice: 79.99,
    image: 'https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=400',
    category: 'Electronics',
    stock: 90,
    rating: 4.2,
    reviews: 356,
    featured: false,
    views: 2134,
    purchases: 267
  },
  {
    name: 'Canvas Backpack',
    description: 'Durable canvas backpack with laptop compartment. Perfect for work, school, or travel.',
    price: 54.99,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400',
    category: 'Clothing',
    stock: 85,
    rating: 4.6,
    reviews: 203,
    featured: false,
    views: 1432,
    purchases: 176
  },
  {
    name: 'Electric Toothbrush',
    description: 'Sonic electric toothbrush with 5 cleaning modes, 2-minute timer, and 30-day battery life.',
    price: 39.99,
    image: 'https://images.unsplash.com/photo-1559650656-5d1d361ad10e?w=400',
    category: 'Beauty',
    stock: 110,
    rating: 4.7,
    reviews: 412,
    featured: false,
    views: 1654,
    purchases: 298
  }
];

async function seed() {
  try {
    console.log('🌱 Starting database seed...');
    console.log(`📦 Connecting to MongoDB: ${MONGODB_URI}`);

    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('🧹 Clearing existing data...');
    await User.deleteMany({});
    await Product.deleteMany({});

    // Create admin user
    console.log('👤 Creating admin user...');
    const admin = new User(adminUser);
    await admin.save();
    console.log(`✅ Admin created: ${admin.email}`);

    // Create products
    console.log('📦 Creating products...');
    for (const productData of products) {
      const product = new Product(productData);
      await product.save();
      console.log(`  ✅ Created: ${product.name}`);
    }

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📋 Summary:');
    console.log(`   - Admin user: admin@easyshopping.com / admin123456`);
    console.log(`   - Products created: ${products.length}`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  }
}

seed();
