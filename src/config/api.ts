// API Configuration
// Use environment variable or fallback to localhost for development
const getAPIUrl = () => {
  // In browser, use window check
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
  }
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
};

export const API_URL = getAPIUrl();

export const API_ENDPOINTS = {
  auth: {
    login: `${API_URL}/api/auth/login`,
    register: `${API_URL}/api/auth/register`,
    logout: `${API_URL}/api/auth/logout`,
    forgotPassword: `${API_URL}/api/auth/forgot-password`,
    resetPassword: `${API_URL}/api/auth/reset-password`,
  },
  users: {
    me: `${API_URL}/api/users/me`,
    profile: `${API_URL}/api/users/profile`,
    orders: `${API_URL}/api/users/orders`,
  },
  products: {
    list: `${API_URL}/api/products`,
    popular: `${API_URL}/api/products/popular`,
    featured: `${API_URL}/api/products/featured`,
    single: (id: string) => `${API_URL}/api/products/${id}`,
  },
  cart: {
    get: `${API_URL}/api/cart`,
    add: `${API_URL}/api/cart`,
    update: (id: string) => `${API_URL}/api/cart/${id}`,
    remove: (id: string) => `${API_URL}/api/cart/${id}`,
    clear: `${API_URL}/api/cart/clear`,
  },
  orders: {
    list: `${API_URL}/api/orders`,
    create: `${API_URL}/api/orders`,
    single: (id: string) => `${API_URL}/api/orders/${id}`,
  },
  payments: {
    config: `${API_URL}/api/payments/config`,
    exchangeRates: `${API_URL}/api/payments/exchange-rates`,
    initiate: `${API_URL}/api/payments/initiate`,
  },
  geo: {
    country: `${API_URL}/api/geo/country`,
  },
  wishlist: {
    get: `${API_URL}/api/wishlist`,
    add: `${API_URL}/api/wishlist`,
    remove: (id: string) => `${API_URL}/api/wishlist/${id}`,
  },
  admin: {
    products: `${API_URL}/api/admin/products`,
    users: `${API_URL}/api/admin/users`,
    orders: `${API_URL}/api/admin/orders`,
    stats: `${API_URL}/api/admin/stats`,
  },
};
 