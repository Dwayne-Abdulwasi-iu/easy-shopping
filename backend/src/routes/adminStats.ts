import express from 'express';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { Order } from '../models/Order';
import { Sale } from '../models/Sale';

const router = express.Router();

// GET /api/admin/stats - return admin dashboard stats
router.get('/', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const token = authHeader.split(' ')[1];
    let user;
    try {
      user = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    } catch {
      return res.status(401).json({ error: 'Invalid token' });
    }
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: Admins only' });
    }

    // Get counts
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      activeUsers,
      deliveredOrders,
      pendingOrders,
      adminCount,
      totalRevenueResult,
      totalProfitResult,
      recentOrdersData
    ] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      User.countDocuments({ status: 'active' }),
      Order.countDocuments({ status: 'delivered' }),
      Order.countDocuments({ status: 'pending' }),
      User.countDocuments({ role: 'admin' }),
      Order.aggregate([{ $group: { _id: null, total: { $sum: '$total' } } }]),
      Sale.aggregate([{ $group: { _id: null, total: { $sum: '$profit' } } }]),
      Order.find().sort({ createdAt: -1 }).limit(10).populate('user', 'name email')
    ]);

    const totalRevenue = totalRevenueResult[0]?.total || 0;
    const totalProfit = totalProfitResult[0]?.total || 0;

    // Format recent orders for analytics
    const recentOrders = recentOrdersData.map(order => ({
      id: order._id.toString().slice(-8).toUpperCase(),
      total: order.total,
      status: order.status.charAt(0).toUpperCase() + order.status.slice(1),
      date: new Date(order.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }),
      userName: (order.user as any)?.name || 'Unknown',
      userEmail: (order.user as any)?.email || ''
    }));

    const stats = {
      totalUsers,
      totalProducts,
      totalOrders,
      activeUsers,
      deliveredOrders,
      pendingOrders,
      adminCount,
      totalRevenue,
      totalProfit,
      recentOrders
    };

    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

export default router;
