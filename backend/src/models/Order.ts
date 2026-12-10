import mongoose, { Schema, Document } from 'mongoose';

export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  productName: string;
  quantity: number;
  price: number;
  size?: string;
}

// Supplier fulfillment tracking
export interface ISupplierOrder {
  supplier: 'amazon' | 'ebay' | 'temu' | 'aliexpress' | 'walmart' | 'other';
  supplierOrderId?: string;
  supplierCost: number;
  supplierCurrency: string;
  trackingNumber?: string;
  trackingUrl?: string;
  orderedAt?: Date;
  estimatedDelivery?: Date;
  notes?: string;
}

export interface IOrder extends Document {
  _id: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  items: IOrderItem[];
  total: number;
  currency: string;
  currencySymbol: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  };
  paymentMethod: string;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  paymentReference?: string;
  paymentAmount?: number;
  paymentCurrency?: string;
  // Fulfillment/Arbitrage fields
  fulfillmentStatus: 'unfulfilled' | 'ordered' | 'shipped' | 'delivered' | 'issue';
  supplierOrder?: ISupplierOrder;
  profit?: number;
  profitMargin?: number;
  customerNotified: boolean;
  trackingEmailSent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>({
  product: {
    type: Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  size: {
    type: String,
    default: ''
  }
}, { _id: false });

const orderSchema = new Schema<IOrder>({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  items: [orderItemSchema],
  total: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'USD'
  },
  currencySymbol: {
    type: String,
    default: '$'
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  },
  shippingAddress: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    country: { type: String, required: true },
    zipCode: { type: String, required: true },
    phone: { type: String, required: false, default: '' }
  },
  paymentMethod: {
    type: String,
    required: true,
    default: 'card'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentReference: {
    type: String,
    default: null
  },
  paymentAmount: {
    type: Number,
    default: null
  },
  paymentCurrency: {
    type: String,
    default: null
  },
  // Fulfillment/Arbitrage fields
  fulfillmentStatus: {
    type: String,
    enum: ['unfulfilled', 'ordered', 'shipped', 'delivered', 'issue'],
    default: 'unfulfilled'
  },
  supplierOrder: {
    supplier: {
      type: String,
      enum: ['amazon', 'ebay', 'temu', 'aliexpress', 'walmart', 'other']
    },
    supplierOrderId: String,
    supplierCost: {
      type: Number,
      default: 0
    },
    supplierCurrency: {
      type: String,
      default: 'USD'
    },
    trackingNumber: String,
    trackingUrl: String,
    orderedAt: Date,
    estimatedDelivery: Date,
    notes: String
  },
  profit: {
    type: Number,
    default: 0
  },
  profitMargin: {
    type: Number,
    default: 0
  },
  customerNotified: {
    type: Boolean,
    default: false
  },
  trackingEmailSent: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes
orderSchema.index({ user: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ fulfillmentStatus: 1 });
orderSchema.index({ createdAt: -1 });

export const Order = mongoose.model<IOrder>('Order', orderSchema);
