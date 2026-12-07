import { Router } from 'express';
import { Cart } from '../models/Cart';
import { Product } from '../models/Product';
import { AuthenticatedRequest, optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// Apply optional authentication to all routes
router.use(optionalAuth);

// Get user cart
router.get('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  // For guest users, return empty cart (they'll use localStorage)
  if (!userId) {
    return res.json({ items: [], total: 0 });
  }

  let cart = await Cart.findOne({ user: userId }).populate('items.product');

  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
    await cart.save();
  }

  const cartItems = cart.items
    .filter(item => item.product) // Filter out items with deleted products
    .map(item => {
      const product = item.product as any;
      return {
        productId: product._id.toString(),
        name: product.name || 'Unknown Product',
        price: product.price || 0,
        image: product.image || '',
        quantity: item.quantity,
        size: item.size || ''
      };
    });

  res.json({
    items: cartItems,
    total: cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  });
}));

// Add item to cart
router.post('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { productId, quantity = 1 } = req.body;
  const size = typeof req.body.size === 'string' ? req.body.size.trim() : '';

  // Guests should use localStorage, return success for API compatibility
  if (!userId) {
    return res.status(200).json({ message: 'Cart managed locally', cart: { items: 0, total: 0 } });
  }

  // Verify product exists
  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  if (product.category.toLowerCase() === 'clothing' && product.availableSizes.length > 0 && !size) {
    return res.status(400).json({ error: 'Select a clothing size before adding this item to your cart' });
  }
  if (size && !product.availableSizes.includes(size)) {
    return res.status(400).json({ error: 'Selected size is not available for this product' });
  }

  // Find or create cart
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
  }

  // Check if item already in cart
  const existingItemIndex = cart.items.findIndex(
    item => item.product.toString() === productId && (item.size || '') === size
  );

  if (existingItemIndex > -1) {
    cart.items[existingItemIndex].quantity += quantity;
  } else {
    cart.items.push({ product: productId, quantity, size });
  }

  await cart.save();

  res.json({
    message: 'Item added to cart',
    cart: {
      items: cart.items.length,
      total: cart.items.reduce((sum, item) => sum + item.quantity, 0)
    }
  });
}));

// Update cart item quantity
router.put('/:productId', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { productId } = req.params;
  const { quantity } = req.body;
  const size = typeof req.body.size === 'string' ? req.body.size.trim() : '';

  // Guests should use localStorage, return success for API compatibility
  if (!userId) {
    return res.status(200).json({ message: 'Cart managed locally' });
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    return res.status(404).json({ error: 'Cart not found' });
  }

  const itemIndex = cart.items.findIndex(
    item => item.product.toString() === productId && (item.size || '') === size
  );

  if (itemIndex === -1) {
    return res.status(404).json({ error: 'Item not found in cart' });
  }

  if (quantity <= 0) {
    cart.items.splice(itemIndex, 1);
  } else {
    cart.items[itemIndex].quantity = quantity;
  }

  await cart.save();

  res.json({ message: 'Cart updated' });
}));

// Remove item from cart
router.delete('/:productId', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { productId } = req.params;
  const size = typeof req.query.size === 'string' ? req.query.size.trim() : '';

  // Guests should use localStorage, return success for API compatibility
  if (!userId) {
    return res.status(200).json({ message: 'Cart managed locally' });
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    return res.status(404).json({ error: 'Cart not found' });
  }

  cart.items = cart.items.filter(
    item => item.product.toString() !== productId || (item.size || '') !== size
  );

  await cart.save();

  res.json({ message: 'Item removed from cart' });
}));

// Clear cart
router.delete('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  // Guests should use localStorage, return success for API compatibility
  if (!userId) {
    return res.status(200).json({ message: 'Cart managed locally' });
  }

  await Cart.findOneAndUpdate(
    { user: userId },
    { items: [] },
    { upsert: true }
  );

  res.json({ message: 'Cart cleared' });
}));

export default router;
