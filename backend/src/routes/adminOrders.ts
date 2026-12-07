import { Router } from 'express';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { AuthenticatedRequest, authenticateToken, requireAdmin } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { sendTrackingEmail } from '../utils/email';

const router = Router();

// All routes require admin authentication
router.use(authenticateToken);
router.use(requireAdmin);

// ============================================
// SUPPLIER SEARCH LINKS CONFIGURATION
// ============================================
const SUPPLIER_SEARCH_URLS: { [key: string]: string } = {
  amazon: 'https://www.amazon.com/s?k=',
  ebay: 'https://www.ebay.com/sch/i.html?_nkw=',
  temu: 'https://www.temu.com/search_result.html?search_key=',
  aliexpress: 'https://www.aliexpress.com/wholesale?SearchText=',
  walmart: 'https://www.walmart.com/search?q='
};

// Generate search URLs for a product
const generateSearchUrls = (productName: string) => {
  const encodedName = encodeURIComponent(productName);
  return {
    amazon: `${SUPPLIER_SEARCH_URLS.amazon}${encodedName}`,
    ebay: `${SUPPLIER_SEARCH_URLS.ebay}${encodedName}`,
    temu: `${SUPPLIER_SEARCH_URLS.temu}${encodedName}`,
    aliexpress: `${SUPPLIER_SEARCH_URLS.aliexpress}${encodedName}`,
    walmart: `${SUPPLIER_SEARCH_URLS.walmart}${encodedName}`
  };
};

// Tracking URL templates
const TRACKING_URLS: { [key: string]: string } = {
  amazon: 'https://www.amazon.com/gp/your-account/order-history',
  ebay: 'https://www.ebay.com/sh/ord/?filter=status:AWAITING_SHIPMENT,status:SHIPPED',
  temu: 'https://www.temu.com/orders.html',
  aliexpress: 'https://track.aliexpress.com/logisticsdetail.htm?tradeId=',
  walmart: 'https://www.walmart.com/orders',
  ups: 'https://www.ups.com/track?tracknum=',
  fedex: 'https://www.fedex.com/fedextrack/?trknbr=',
  usps: 'https://tools.usps.com/go/TrackConfirmAction?tLabels=',
  dhl: 'https://www.dhl.com/en/express/tracking.html?AWB='
};

// ============================================
// GET ALL ORDERS FOR FULFILLMENT
// ============================================
router.get('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  console.log('=== ADMIN ORDERS ROUTE HIT - DEBUG V2 ===');
  
  const { 
    page = 1, 
    limit = 20, 
    status, 
    fulfillmentStatus,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  const query: any = {};

  // Filter by order status
  if (status && status !== 'all') {
    query.status = status;
  }

  // Filter by fulfillment status
  if (fulfillmentStatus && fulfillmentStatus !== 'all') {
    query.fulfillmentStatus = fulfillmentStatus;
  }

  // Search by order ID or customer email
  if (search) {
    query.$or = [
      { _id: { $regex: search, $options: 'i' } },
      { 'supplierOrder.trackingNumber': { $regex: search, $options: 'i' } }
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const sortOptions: any = { [sortBy as string]: sortOrder === 'asc' ? 1 : -1 };

  const [orders, total] = await Promise.all([
    Order.find(query)
      .populate('user', 'firstName lastName email profileImage')
      .sort(sortOptions)
      .skip(skip)
      .limit(Number(limit)),
    Order.countDocuments(query)
  ]);

  // Manually fetch product images
  const allProductIds = orders.flatMap(order => order.items.map(item => item.product)).filter(Boolean);
  console.log('Product IDs to fetch:', allProductIds.map(id => id?.toString()));
  
  const products = await Product.find({ _id: { $in: allProductIds } }).lean();
  console.log('Found products:', products.length, products.map(p => ({ id: p._id.toString(), name: p.name, image: p.image })));
  
  const productMap: Record<string, { name: string; image: string }> = {};
  products.forEach(p => {
    productMap[p._id.toString()] = { name: p.name, image: p.image || '' };
  });

  // Placeholder image for missing products
  const PLACEHOLDER_IMAGE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Crect fill='%23e5e7eb' width='60' height='60'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239ca3af' font-size='8'%3ENo Image%3C/text%3E%3C/svg%3E";

  // Add search URLs and product images to each order
  const ordersWithData = orders.map(order => {
    const orderObj = order.toObject();
    const itemsWithImages = orderObj.items.map((item: any) => {
      const pid = item.product ? item.product.toString() : '';
      const prod = productMap[pid];
      const productImage = prod?.image || PLACEHOLDER_IMAGE;
      return {
        productId: pid,
        productName: item.productName,
        quantity: item.quantity,
        price: item.price,
        size: item.size || '',
        product: { 
          name: prod?.name || item.productName, 
          image: productImage 
        },
        searchUrls: generateSearchUrls(item.productName)
      };
    });
    // Map user info for frontend, fallback to ObjectId or 'Unknown'
    let user = null;
    const populatedUser = orderObj.user && typeof orderObj.user === 'object' ? (orderObj.user as any) : null;
    if (populatedUser && populatedUser.email) {
      user = {
        firstName: populatedUser.firstName || '',
        lastName: populatedUser.lastName || '',
        email: populatedUser.email || '',
        profileImage: populatedUser.profileImage || null
      };
    } else if (orderObj.user) {
      // If not populated, show ObjectId as fallback
      user = {
        firstName: '',
        lastName: '',
        email: orderObj.user.toString(),
        profileImage: null
      };
    } else {
      user = {
        firstName: '',
        lastName: '',
        email: 'Unknown',
        profileImage: null
      };
    }
    // Debug log
    console.log('Order user field:', orderObj.user, 'Mapped user:', user);
    return {
      ...orderObj,
      items: itemsWithImages,
      user
    };
  });

  // Get fulfillment stats
  const stats = await Order.aggregate([
    {
      $group: {
        _id: '$fulfillmentStatus',
        count: { $sum: 1 }
      }
    }
  ]);

  const fulfillmentStats = {
    unfulfilled: 0,
    ordered: 0,
    shipped: 0,
    delivered: 0,
    issue: 0
  };

  stats.forEach((stat: any) => {
    if (stat._id && fulfillmentStats.hasOwnProperty(stat._id)) {
      fulfillmentStats[stat._id as keyof typeof fulfillmentStats] = stat.count;
    }
  });

  res.json({
    orders: ordersWithData,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit))
    },
    stats: fulfillmentStats
  });
}));

// ============================================
// GET SINGLE ORDER WITH FULL DETAILS
// ============================================
router.get('/:id', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'firstName lastName email phone profileImage')
    .populate('items.product', 'name images price');

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const orderObj = order.toObject();
  
  // Add search URLs for each item
  const itemsWithUrls = orderObj.items.map((item: any) => ({
    ...item,
    searchUrls: generateSearchUrls(item.productName)
  }));

  // Calculate potential profit if supplier cost is set
  let potentialProfit = 0;
  let profitMargin = 0;
  if (order.supplierOrder?.supplierCost) {
    potentialProfit = order.total - order.supplierOrder.supplierCost;
    profitMargin = (potentialProfit / order.total) * 100;
  }

  res.json({
    ...orderObj,
    items: itemsWithUrls,
    potentialProfit,
    profitMargin,
    trackingUrls: TRACKING_URLS
  });
}));

// ============================================
// UPDATE SUPPLIER ORDER INFO
// ============================================
router.put('/:id/supplier', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { 
    supplier, 
    supplierOrderId, 
    supplierCost, 
    supplierCurrency = 'USD',
    notes 
  } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  // Update supplier order info
  order.supplierOrder = {
    ...order.supplierOrder,
    supplier,
    supplierOrderId,
    supplierCost: Number(supplierCost),
    supplierCurrency,
    orderedAt: new Date(),
    notes
  };

  // Calculate profit
  if (supplierCost) {
    order.profit = order.total - Number(supplierCost);
    order.profitMargin = (order.profit / order.total) * 100;
  }

  // Update fulfillment status to 'ordered'
  order.fulfillmentStatus = 'ordered';
  order.status = 'processing';

  await order.save();

  res.json({
    message: 'Supplier order info updated',
    order,
    profit: order.profit,
    profitMargin: order.profitMargin
  });
}));

// ============================================
// ADD TRACKING NUMBER & NOTIFY CUSTOMER
// ============================================
router.put('/:id/tracking', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { 
    trackingNumber, 
    trackingUrl,
    estimatedDelivery,
    sendEmail = true 
  } = req.body;

  if (!trackingNumber) {
    return res.status(400).json({ error: 'Tracking number is required' });
  }

  const order = await Order.findById(req.params.id)
    .populate('user', 'firstName lastName email');

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  // Update tracking info
  if (!order.supplierOrder) {
    order.supplierOrder = {
      supplier: 'other',
      supplierCost: 0,
      supplierCurrency: 'USD'
    };
  }

  order.supplierOrder.trackingNumber = trackingNumber;
  order.supplierOrder.trackingUrl = trackingUrl;
  
  if (estimatedDelivery) {
    order.supplierOrder.estimatedDelivery = new Date(estimatedDelivery);
  }

  // Update statuses
  order.fulfillmentStatus = 'shipped';
  order.status = 'shipped';

  // Send tracking email to customer
  const user = order.user as any;
  if (sendEmail && user?.email) {
    try {
      await sendTrackingEmail(user.email, {
        id: order._id.toString().slice(-8).toUpperCase(),
        customerName: user.firstName || 'Customer',
        trackingNumber,
        trackingUrl,
        supplier: order.supplierOrder.supplier || 'other',
        estimatedDelivery: estimatedDelivery 
          ? new Date(estimatedDelivery).toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })
          : undefined,
        items: order.items.map(item => ({
          name: item.productName,
          quantity: item.quantity
        }))
      });
      
      order.trackingEmailSent = true;
      order.customerNotified = true;
      console.log(`📧 Tracking email sent to ${user.email}`);
    } catch (emailError) {
      console.error('Failed to send tracking email:', emailError);
    }
  }

  await order.save();

  res.json({
    message: 'Tracking info updated' + (order.trackingEmailSent ? ' and customer notified' : ''),
    order,
    emailSent: order.trackingEmailSent
  });
}));

// ============================================
// MARK ORDER AS DELIVERED
// ============================================
router.put('/:id/delivered', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const order = await Order.findById(req.params.id);
  
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  order.fulfillmentStatus = 'delivered';
  order.status = 'delivered';
  
  await order.save();

  res.json({
    message: 'Order marked as delivered',
    order
  });
}));

// ============================================
// MARK ORDER AS ISSUE
// ============================================
router.put('/:id/issue', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { notes } = req.body;
  
  const order = await Order.findById(req.params.id);
  
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  order.fulfillmentStatus = 'issue';
  
  if (order.supplierOrder) {
    order.supplierOrder.notes = notes || order.supplierOrder.notes;
  }
  
  await order.save();

  res.json({
    message: 'Order marked as having an issue',
    order
  });
}));

// ============================================
// GET PROFIT SUMMARY
// ============================================
router.get('/stats/profit', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { startDate, endDate } = req.query;
  
  const dateFilter: any = {};
  if (startDate) dateFilter.$gte = new Date(startDate as string);
  if (endDate) dateFilter.$lte = new Date(endDate as string);
  
  const matchStage: any = {
    fulfillmentStatus: { $in: ['ordered', 'shipped', 'delivered'] },
    profit: { $exists: true, $gt: 0 }
  };
  
  if (Object.keys(dateFilter).length > 0) {
    matchStage.createdAt = dateFilter;
  }

  const profitStats = await Order.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$total' },
        totalCost: { $sum: '$supplierOrder.supplierCost' },
        totalProfit: { $sum: '$profit' },
        orderCount: { $sum: 1 },
        avgProfitMargin: { $avg: '$profitMargin' }
      }
    }
  ]);

  // Profit by supplier
  const profitBySupplier = await Order.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$supplierOrder.supplier',
        totalProfit: { $sum: '$profit' },
        orderCount: { $sum: 1 },
        avgMargin: { $avg: '$profitMargin' }
      }
    },
    { $sort: { totalProfit: -1 } }
  ]);

  // Daily profit (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const dailyProfit = await Order.aggregate([
    { 
      $match: { 
        ...matchStage, 
        createdAt: { $gte: thirtyDaysAgo } 
      } 
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        profit: { $sum: '$profit' },
        orders: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);

  res.json({
    summary: profitStats[0] || {
      totalRevenue: 0,
      totalCost: 0,
      totalProfit: 0,
      orderCount: 0,
      avgProfitMargin: 0
    },
    bySupplier: profitBySupplier,
    dailyProfit
  });
}));

export default router;
