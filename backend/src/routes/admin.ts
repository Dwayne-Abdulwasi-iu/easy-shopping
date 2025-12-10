import { Router } from 'express';
import { Order } from '../models/Order';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { asyncHandler } from '../middleware/errorHandler';
import { requireRole, AuthenticatedRequest } from '../middleware/auth';
import { sendOrderStatusEmail } from '../utils/email';

const router = Router();

// Admin Dashboard - Get overview stats
router.get('/dashboard', requireRole(['admin']), asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const [totalUsers, totalOrders, orders, users] = await Promise.all([
    User.countDocuments(),
    Order.countDocuments(),
    Order.find().sort({ createdAt: -1 }).limit(10).populate('user'),
    User.find().select('-password')
  ]);

  const totalRevenue = await Order.aggregate([
    { $group: { _id: null, total: { $sum: '$total' } } }
  ]);

  const completedOrders = await Order.countDocuments({ status: 'delivered' });

  // User locations for map display
  const userLocations = orders
    .filter(o => o.shippingAddress)
    .map(o => ({
      orderId: o._id.toString(),
      location: {
        country: o.shippingAddress.country,
        city: o.shippingAddress.city
      },
      amount: o.total,
      date: o.createdAt
    }));

  res.json({
    stats: {
      totalUsers,
      totalOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
      completedOrders,
      conversionRate: totalUsers > 0 ? (totalOrders / totalUsers * 100).toFixed(2) : 0
    },
    userLocations,
    recentOrders: orders.map(o => {
      const user = o.user as any;
      return {
        id: o._id.toString(),
        total: o.total,
        status: o.status,
        paymentStatus: o.paymentStatus,
        createdAt: o.createdAt,
        userName: user?.name || 'Unknown',
        userEmail: user?.email || 'Unknown'
      };
    })
  });
}));

// Get all orders with user details and product images
router.get('/orders', requireRole(['admin']), asyncHandler(async (req: any, res: any) => {
  const orders = await Order.find()
    .sort({ createdAt: -1 })
    .populate('user', 'name email country');

  // Fetch all products to get images
  const allProductIds = orders.flatMap(order => order.items.map(item => item.product)).filter(Boolean);
  const products = await Product.find({ _id: { $in: allProductIds } }).lean();
  const productMap: Record<string, { name: string; image: string }> = {};
  products.forEach(p => {
    productMap[p._id.toString()] = { name: p.name, image: p.image || '' };
  });

  const ordersWithUsers = orders.map(order => {
    const user = order.user as any;
    
    // Map items with product images and IDs
    const itemsWithImages = order.items.map((item: any) => {
      const pid = item.product ? item.product.toString() : '';
      const prod = productMap[pid];
      return {
        productName: item.productName,
        quantity: item.quantity,
        price: item.price,
        productId: pid,
        product: prod ? { id: pid, name: prod.name, image: prod.image } : { id: pid, name: item.productName, image: '' }
      };
    });

    return {
      id: order._id.toString(),
      _id: order._id.toString(),
      total: order.total,
      currency: order.currency || 'USD',
      currencySymbol: order.currencySymbol || '$',
      status: order.status,
      fulfillmentStatus: (order as any).fulfillmentStatus || 'unfulfilled',
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      items: itemsWithImages,
      shippingAddress: order.shippingAddress,
      supplierOrder: (order as any).supplierOrder,
      profit: (order as any).profit,
      profitMargin: (order as any).profitMargin,
      trackingEmailSent: (order as any).trackingEmailSent,
      createdAt: order.createdAt,
      user: user ? {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        country: user.country
      } : null
    };
  });

  // Get fulfillment stats
  const stats = {
    unfulfilled: orders.filter((o: any) => !o.fulfillmentStatus || o.fulfillmentStatus === 'unfulfilled').length,
    ordered: orders.filter((o: any) => o.fulfillmentStatus === 'ordered').length,
    shipped: orders.filter((o: any) => o.fulfillmentStatus === 'shipped').length,
    delivered: orders.filter((o: any) => o.fulfillmentStatus === 'delivered').length
  };

  res.json({ orders: ordersWithUsers, stats });
}));

// Get all users
router.get('/users', requireRole(['admin']), asyncHandler(async (req: any, res: any) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });

  const usersWithStats = await Promise.all(users.map(async (user) => {
    const userOrders = await Order.find({ user: user._id });
    const totalSpent = userOrders.reduce((sum, order) => sum + order.total, 0);

    return {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      country: user.country,
      role: user.role,
      isActive: user.status === 'active',
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      stats: {
        totalOrders: userOrders.length,
        totalSpent
      }
    };
  }));

  res.json({ users: usersWithStats });
}));

// Update user status
router.put('/users/:id/status', requireRole(['admin']), asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;
  const { isActive } = req.body;

  const user = await User.findById(id);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (user.isMainAdmin) {
    return res.status(403).json({ error: 'Cannot modify main admin status' });
  }

  user.status = isActive ? 'active' : 'inactive';
  await user.save();

  res.json({
    message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
    user: {
      id: user._id.toString(),
      email: user.email,
      status: user.status
    }
  });
}));

// Update order status
router.put('/orders/:id/status', requireRole(['admin']), asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;
  const { status, trackingNumber } = req.body;

  const order = await Order.findById(id).populate('user', 'email');

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const previousStatus = order.status;
  order.status = status;
  await order.save();

  // Send status update email if status changed
  if (previousStatus !== status) {
    const user = order.user as any;
    if (user?.email) {
      sendOrderStatusEmail(user.email, {
        id: order._id.toString(),
        status: order.status,
        trackingNumber
      }).catch(err => console.error('Failed to send order status email:', err));
    }
  }

  res.json({
    message: 'Order status updated successfully',
    order: {
      id: order._id.toString(),
      status: order.status
    }
  });
}));

export default router;
