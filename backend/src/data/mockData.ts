export interface User {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  country: string;
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  isActive: boolean;
  emailVerified: boolean;
  createdAt: Date;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  imageUrl: string;
  category: string;
  isActive: boolean;
  inStock: boolean;
  stockQuantity: number;
  marketplaceLink?: string;
  marketplaceName?: 'temu' | 'aliexpress' | 'other';
}

export interface Order {
  id: string;
  userId: string;
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED';
  totalAmount: number;
  paymentMethod: 'STRIPE_CARD' | 'PAYPAL' | 'AMAZON_PAY' | 'PAYSTACK';
  paymentStatus: 'PENDING' | 'COMPLETED' | 'FAILED';
  userIpAddress?: string;
  userLocation?: any;
  items: OrderItem[];
  createdAt: Date;
}

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Sale {
  id: string;
  orderId: string;
  userId: string;
  productId: string;
  productName: string;
  originalPrice: number;
  marketplacePrice: number;
  profit: number;
  marketplace: string;
  customerPaid: number;
  quantity: number;
  location: {
    country?: string;
    city?: string;
    address?: string;
  };
  createdAt: Date;
}

// Mock users
export const users: User[] = [
  {
    id: '1',
    email: 'admin@easyshopping.com',
    password: 'admin123',
    firstName: 'Admin',
    lastName: 'User',
    country: 'NG',
    role: 'ADMIN',
    isActive: true,
    emailVerified: true,
    createdAt: new Date('2024-01-01')
  },
  {
    id: '2',
    email: 'user@example.com',
    password: 'user123',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+234123456789',
    country: 'NG',
    role: 'USER',
    isActive: true,
    emailVerified: true,
    createdAt: new Date('2024-01-15')
  }
];

// Mock products
export const products: Product[] = [
  {
    id: '1',
    name: 'Premium Wireless Headphones',
    description: 'High-quality wireless headphones with noise cancellation',
    price: 199.99,
    originalPrice: 249.99,
    imageUrl: 'https://placehold.co/400x300/ee751a/white?text=Headphones',
    category: 'Electronics',
    isActive: true,
    inStock: true,
    stockQuantity: 50,
    marketplaceLink: 'https://www.aliexpress.com/item/headphones',
    marketplaceName: 'aliexpress'
  },
  {
    id: '2',
    name: 'Smart Phone Case',
    description: 'Protective case for smartphones',
    price: 29.99,
    imageUrl: 'https://placehold.co/400x300/0ea5e9/white?text=Phone+Case',
    category: 'Accessories',
    isActive: true,
    inStock: true,
    stockQuantity: 100,
    marketplaceLink: 'https://www.temu.com/phone-case',
    marketplaceName: 'temu'
  }
];

// Mock orders
export const orders: Order[] = [
  {
    id: '1',
    userId: '2',
    status: 'DELIVERED',
    totalAmount: 229.98,
    paymentMethod: 'PAYSTACK',
    paymentStatus: 'COMPLETED',
    userIpAddress: '197.210.85.0',
    userLocation: { country: 'NG', city: 'Lagos', lat: 6.5244, lng: 3.3792 },
    items: [
      { id: '1', productId: '1', quantity: 1, unitPrice: 199.99, totalPrice: 199.99 },
      { id: '2', productId: '2', quantity: 1, unitPrice: 29.99, totalPrice: 29.99 }
    ],
    createdAt: new Date('2024-02-01')
  }
];

// Mock sales (profit tracking)
export const sales: Sale[] = [
  {
    id: 'sale_1',
    orderId: '1',
    userId: '2',
    productId: '1',
    productName: 'Premium Wireless Headphones',
    originalPrice: 199.99,
    marketplacePrice: 85.50,
    profit: 114.49,
    marketplace: 'AliExpress',
    customerPaid: 199.99,
    quantity: 1,
    location: { country: 'NG', city: 'Lagos', address: '123 Main St' },
    createdAt: new Date('2024-02-01')
  }
];