import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  image: string; // Kept for backward compatibility (main image)
  images: string[]; // Array of image URLs/paths
  videos: string[]; // Array of video URLs/paths
  category: string;
  subcategory?: string;
  availableSizes: string[];
  stock: number;
  rating: number;
  reviews: number;
  reviewsList?: Array<{
    user: mongoose.Types.ObjectId;
    name: string;
    rating: number;
    comment: string;
    createdAt: Date;
  }>;
  featured: boolean;
  views: number;
  purchases: number;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Product description is required']
  },
  price: {
    type: Number,
    required: [true, 'Product price is required'],
    min: [0, 'Price cannot be negative']
  },
  originalPrice: {
    type: Number,
    min: [0, 'Original price cannot be negative']
  },
  image: {
    type: String,
    required: [true, 'Product image is required']
  },
  images: {
    type: [String],
    default: []
  },
  videos: {
    type: [String],
    default: []
  },
  category: {
    type: String,
    required: [true, 'Product category is required'],
    enum: [
      'Electronics', 'electronics',
      'Clothing', 'clothing',
      'Home & Garden', 'home & garden',
      'Sports', 'sports',
      'Beauty', 'beauty',
      'Books', 'books',
      'Toys', 'toys',
      'Automotive', 'automotive',
      'home',
      'gift-cards', 'Gift Cards', 'gift cards',
      'Other', 'other'
    ]
  },
  subcategory: {
    type: String,
    trim: true,
    default: ''
  },
  availableSizes: {
    type: [String],
    default: []
  },
  stock: {
    type: Number,
    required: true,
    default: 0,
    min: [0, 'Stock cannot be negative']
  },
  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  },
  reviews: {
    type: Number,
    default: 0,
    min: 0
  },
  reviewsList: [
    {
      user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
      name: { type: String, required: true },
      rating: { type: Number, required: true, min: 1, max: 5 },
      comment: { type: String, required: true },
      createdAt: { type: Date, default: Date.now }
    }
  ],
  featured: {
    type: Boolean,
    default: false
  },
  views: {
    type: Number,
    default: 0,
    min: 0
  },
  purchases: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true
});

// Indexes for faster queries
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ featured: 1 });
productSchema.index({ views: -1 });
productSchema.index({ purchases: -1 });
productSchema.index({ name: 'text', description: 'text' });

export const Product = mongoose.model<IProduct>('Product', productSchema);
