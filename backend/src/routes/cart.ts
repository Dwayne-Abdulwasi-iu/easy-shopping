import { Router } from 'express';
import { Cart } from '../models/Cart';
import { Product } from '../models/Product';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// Get user cart
router.get('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  let cart = await Cart.findOne({ user: userId }).populate('items.product');

  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
    await cart.save();
  }

  const cartItems = cart.items.map(item => {
    const product = item.product as any;
    return {
      productId: product._id.toString(),
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: item.quantity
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

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  // Verify product exists
  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  // Find or create cart
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
  }

  // Check if item already in cart
  const existingItemIndex = cart.items.findIndex(
    item => item.product.toString() === productId
  );

  if (existingItemIndex > -1) {
    cart.items[existingItemIndex].quantity += quantity;
  } else {
    cart.items.push({ product: productId, quantity });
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

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    return res.status(404).json({ error: 'Cart not found' });
  }

  const itemIndex = cart.items.findIndex(
    item => item.product.toString() === productId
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

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    return res.status(404).json({ error: 'Cart not found' });
  }

  cart.items = cart.items.filter(
    item => item.product.toString() !== productId
  );

  await cart.save();

  res.json({ message: 'Item removed from cart' });
}));

// Clear cart
router.delete('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  await Cart.findOneAndUpdate(
    { user: userId },
    { items: [] },
    { upsert: true }
  );

  res.json({ message: 'Cart cleared' });
}));

export default router;
