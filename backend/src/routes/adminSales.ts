import { Router } from 'express';
import { Sale } from '../models/Sale';
import jwt from 'jsonwebtoken';

const router = Router();

// Helper to verify admin
function verifyAdmin(req: any) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return null;

  const token = authHeader.split(' ')[1];
  if (!token) return null;

  try {
    const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
    if (!decoded || decoded.role !== 'admin') {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

// GET /api/admin/sales - get all sales with profit info
router.get('/', async (req, res) => {
  try {
    const user = verifyAdmin(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Get all sales sorted by date (newest first)
    const sales = await Sale.find()
      .sort({ createdAt: -1 })
      .populate('product', 'name')
      .populate('order');

    // Calculate totals
    const totalSales = sales.length;
    const totalRevenue = sales.reduce((sum, s) => sum + (s.originalPrice * s.quantity), 0);
    const totalProfit = sales.reduce((sum, s) => sum + s.profit, 0);
    const totalMarketplaceCost = sales.reduce((sum, s) => sum + (s.marketplacePrice * s.quantity), 0);

    // Get marketplace breakdown
    const marketplaceStats: { [key: string]: { count: number; profit: number; revenue: number } } = {};
    sales.forEach(sale => {
      if (!marketplaceStats[sale.marketplace]) {
        marketplaceStats[sale.marketplace] = { count: 0, profit: 0, revenue: 0 };
      }
      marketplaceStats[sale.marketplace].count++;
      marketplaceStats[sale.marketplace].profit += sale.profit;
      marketplaceStats[sale.marketplace].revenue += sale.originalPrice * sale.quantity;
    });

    res.json({
      sales: sales.map(s => ({
        id: s._id.toString(),
        orderId: s.order?._id?.toString() || s.order?.toString(),
        productId: s.product?._id?.toString() || s.product?.toString(),
        productName: s.productName,
        originalPrice: s.originalPrice,
        marketplacePrice: s.marketplacePrice,
        profit: s.profit,
        quantity: s.quantity,
        marketplace: s.marketplace,
        marketplaceOrderId: s.marketplaceOrderId,
        location: s.location,
        status: s.status,
        customerPaid: s.originalPrice * s.quantity,
        createdAt: s.createdAt
      })),
      stats: {
        totalSales,
        totalRevenue,
        totalProfit,
        totalMarketplaceCost,
        profitMargin: totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(2) : 0,
        marketplaceBreakdown: marketplaceStats
      }
    });
  } catch (error) {
    console.error('Error fetching sales:', error);
    res.status(500).json({ error: 'Failed to fetch sales' });
  }
});

// GET /api/admin/sales/:id - get single sale details
router.get('/:id', async (req, res) => {
  try {
    const user = verifyAdmin(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const sale = await Sale.findById(req.params.id)
      .populate('product')
      .populate('order');

    if (!sale) {
      return res.status(404).json({ error: 'Sale not found' });
    }

    res.json({
      sale: {
        id: sale._id.toString(),
        orderId: sale.order?._id?.toString(),
        productId: sale.product?._id?.toString(),
        productName: sale.productName,
        originalPrice: sale.originalPrice,
        marketplacePrice: sale.marketplacePrice,
        profit: sale.profit,
        quantity: sale.quantity,
        marketplace: sale.marketplace,
        marketplaceOrderId: sale.marketplaceOrderId,
        location: sale.location,
        status: sale.status,
        createdAt: sale.createdAt
      }
    });
  } catch (error) {
    console.error('Error fetching sale:', error);
    res.status(500).json({ error: 'Failed to fetch sale' });
  }
});

export default router;
