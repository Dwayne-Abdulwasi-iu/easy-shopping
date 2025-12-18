import mongoose, { Schema, Document } from 'mongoose';

export interface ISale extends Document {
  _id: mongoose.Types.ObjectId;
  order: mongoose.Types.ObjectId;
  product: mongoose.Types.ObjectId;
  productName: string;
  originalPrice: number;
  marketplacePrice: number;
  profit: number;
  quantity: number;
  marketplace: string;
  marketplaceOrderId: string;
  location: string;
  status: 'pending' | 'ordered' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

const saleSchema = new Schema<ISale>({
  order: {
    type: Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  product: {
    type: Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  originalPrice: {
    type: Number,
    required: true,
    min: 0
  },
  marketplacePrice: {
    type: Number,
    required: true,
    min: 0
  },
  profit: {
    type: Number,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  marketplace: {
    type: String,
    required: true,
    enum: ['AliExpress', 'Temu', 'Amazon', 'eBay', 'Walmart', 'Direct', 'Other']
  },
  marketplaceOrderId: {
    type: String,
    default: ''
  },
  location: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'ordered', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  }
}, {
  timestamps: true
});

// Indexes
saleSchema.index({ order: 1 });
saleSchema.index({ marketplace: 1 });
saleSchema.index({ createdAt: -1 });

export const Sale = mongoose.model<ISale>('Sale', saleSchema);
