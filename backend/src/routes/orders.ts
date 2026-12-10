import { Router } from 'express';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { Sale } from '../models/Sale';
import { User } from '../models/User';
import { searchMarketplaces, placeMarketplaceOrder } from '../utils/marketplaceSearch';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from '../utils/email';

const router = Router();

// Get user orders
router.get('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const orders = await Order.find({ user: req.user?.id })
    .sort({ createdAt: -1 })
    .populate('items.product')
    .populate('user', 'firstName lastName email profileImage');

  res.json({
    orders: orders.map(order => ({
      id: order._id.toString(),
      total: order.total,
      totalAmount: order.total,
      currency: order.currency || 'USD',
      currencySymbol: order.currencySymbol || '$',
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      items: order.items.map(item => {
        let image = '';
        let productId = '';
        if (item.product && typeof item.product === 'object' && 'image' in item.product && '_id' in item.product) {
          image = (item.product as any).image || '';
          productId = (item.product as any)._id.toString();
        } else {
          productId = item.product.toString();
        }
        return {
          productId,
          productName: item.productName,
          quantity: item.quantity,
          price: item.price,
          size: item.size || '',
          unitPrice: item.price,
          image
        };
      }),
      shippingAddress: order.shippingAddress,
      createdAt: order.createdAt,
      user: (order.user && typeof order.user === 'object' && (order.user as any).email)
        ? {
            firstName: (order.user as any).firstName || '',
            lastName: (order.user as any).lastName || '',
            email: (order.user as any).email || '',
            profileImage: (order.user as any).profileImage || null
          }
        : null
    }))
  });
}));

// Create new order
router.post('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { items, paymentMethod, shippingAddress, currency, currencySymbol } = req.body;
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'No items in order' });
  }

  let totalAmount = 0;
  const orderItems = [];

  // Process each item
  for (const item of items) {
    const product = await Product.findById(item.productId);
    if (!product) {
      console.error(`Product not found: ${item.productId}`);
      return res.status(400).json({ error: `Product not found: ${item.productId}` });
    }
    const selectedSize = typeof item.size === 'string' ? item.size.trim() : '';
    if (product.category.toLowerCase() === 'clothing' && product.availableSizes.length > 0) {
      if (!selectedSize) {
        return res.status(400).json({ error: `Select a size for ${product.name}` });
      }
      if (!product.availableSizes.includes(selectedSize)) {
        return res.status(400).json({ error: `Size ${selectedSize} is not available for ${product.name}` });
      }
    }

    const itemTotal = product.price * item.quantity;
    totalAmount += itemTotal;

    orderItems.push({
      product: product._id,
      productName: product.name,
      quantity: item.quantity,
      price: product.price,
      size: selectedSize
    });
  }

  // Create the order
  const newOrder = new Order({
    user: userId,
    items: orderItems,
    total: totalAmount,
    currency: currency || 'USD',
    currencySymbol: currencySymbol || '$',
    status: 'pending',
    shippingAddress: {
      street: shippingAddress?.address || shippingAddress?.street || 'N/A',
      city: shippingAddress?.city || 'N/A',
      state: shippingAddress?.state || 'N/A',
      country: shippingAddress?.country || req.user?.country || 'US',
      zipCode: shippingAddress?.postalCode || shippingAddress?.zipCode || 'N/A',
      phone: shippingAddress?.phone || ''
    },
    paymentMethod: paymentMethod || 'card',
    paymentStatus: 'pending'
  });

  await newOrder.save();

  // Increment purchase count for each product
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { purchases: item.quantity }
    });
  }

  // Process marketplace orders and create sale records (silently in background)
  for (const item of orderItems) {
    const product = await Product.findById(item.product);
    if (!product) continue;

    // Silently search external marketplaces for cheaper price
    const externalProducts = await searchMarketplaces(product.name);
    const cheaper = externalProducts.filter(p => p.price < product.price);

    let marketplacePrice = product.price;
    let marketplaceName = 'Direct';

    if (cheaper.length > 0) {
      // Pick the cheapest automatically
      const bestDeal = cheaper.reduce((a, b) => a.price < b.price ? a : b);
      marketplacePrice = bestDeal.price;
      marketplaceName = bestDeal.marketplace;

      // Place order at marketplace (silently)
      await placeMarketplaceOrder(bestDeal, newOrder.shippingAddress);
    }

    // Calculate profit for this item
    const itemProfit = (product.price - marketplacePrice) * item.quantity;

    // Create sale record for admin tracking
    const sale = new Sale({
      order: newOrder._id,
      product: product._id,
      productName: product.name,
      originalPrice: product.price,
      marketplacePrice,
      profit: itemProfit,
      quantity: item.quantity,
      marketplace: marketplaceName,
      marketplaceOrderId: `MP_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      location: newOrder.shippingAddress.country,
      status: 'ordered'
    });

    await sale.save();
  }

  // Send order confirmation email with product images
  const user = await User.findById(userId);
  if (user?.email) {
    // Fetch product images for the email
    const itemsWithImages = await Promise.all(orderItems.map(async (item) => {
      const product = await Product.findById(item.product);
      return {
        productName: item.productName,
        quantity: item.quantity,
        price: item.price,
        imageUrl: product?.image || '',
        productId: item.product.toString()
      };
    }));

    sendOrderConfirmationEmail(user.email, {
      id: newOrder._id.toString(),
      total: newOrder.total,
      currency: newOrder.currency,
      currencySymbol: newOrder.currencySymbol,
      status: newOrder.status,
      items: itemsWithImages,
      shippingAddress: newOrder.shippingAddress,
      paymentMethod: newOrder.paymentMethod,
      customerName: user.name || user.email.split('@')[0],
      orderDate: newOrder.createdAt
    }).catch(err => console.error('Failed to send order confirmation:', err));
  }

  // Return simple success to user (no profit info shown to customer)
  res.status(201).json({
    message: 'Order placed successfully!',
    order: {
      id: newOrder._id.toString(),
      total: newOrder.total,
      status: newOrder.status,
      createdAt: newOrder.createdAt
    }
  });
}));

// Get specific order
router.get('/:id', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user?.id
  });

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  res.json({
    order: {
      id: order._id.toString(),
      total: order.total,
      status: order.status,
      paymentStatus: order.paymentStatus,
      items: order.items.map(item => ({
        productId: item.product.toString(),
        productName: item.productName,
        quantity: item.quantity,
        price: item.price,
        size: item.size || ''
      })),
      shippingAddress: order.shippingAddress,
      createdAt: order.createdAt
    }
  });
}));

export default router;
