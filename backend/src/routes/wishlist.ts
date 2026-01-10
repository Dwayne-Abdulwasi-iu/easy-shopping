import { Router } from 'express';
import { Wishlist } from '../models/Wishlist';
import { Product } from '../models/Product';
import { AuthenticatedRequest, optionalAuth } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// Apply optional authentication to all routes
router.use(optionalAuth);

// Get user's wishlist
router.get('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  // For guest users, return empty wishlist (they'll use localStorage)
  if (!userId) {
    return res.json({ success: true, wishlist: { items: [], itemCount: 0 } });
  }

  let wishlist = await Wishlist.findOne({ userId }).populate({
    path: 'items.productId',
    model: 'Product',
    select: 'name price originalPrice imageUrl image category inStock stockQuantity stock rating reviews'
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ userId, items: [] });
  }

  // Transform the response
  const items = wishlist.items
    .filter(item => item.productId) // Filter out null products (deleted products)
    .map(item => {
      const product = item.productId as any;
      return {
        id: product._id,
        productId: product._id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        imageUrl: product.imageUrl || product.image,
        category: product.category,
        inStock: product.inStock,
        stockQuantity: product.stockQuantity || product.stock,
        rating: product.rating,
        reviews: product.reviews,
        addedAt: item.addedAt
      };
    });

  res.json({
    success: true,
    wishlist: {
      id: wishlist._id,
      items,
      itemCount: items.length
    }
  });
}));

// Add item to wishlist
router.post('/add', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { productId } = req.body;

  // Guests should use localStorage, return success for API compatibility
  if (!userId) {
    return res.json({ success: true, message: 'Wishlist managed locally', itemCount: 0 });
  }

  if (!productId) {
    return res.status(400).json({ error: 'Product ID is required' });
  }

  // Check if product exists
  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  // Find or create wishlist
  let wishlist = await Wishlist.findOne({ userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ userId, items: [] });
  }

  // Check if product already in wishlist
  const existingItem = wishlist.items.find(
    item => item.productId.toString() === productId
  );

  if (existingItem) {
    return res.status(400).json({ error: 'Product already in wishlist' });
  }

  // Add to wishlist
  wishlist.items.push({
    productId,
    addedAt: new Date()
  });

  await wishlist.save();

  res.json({
    success: true,
    message: 'Product added to wishlist',
    itemCount: wishlist.items.length
  });
}));

// Remove item from wishlist
router.delete('/remove/:productId', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { productId } = req.params;

  // Guests should use localStorage, return success for API compatibility
  if (!userId) {
    return res.json({ success: true, message: 'Wishlist managed locally', itemCount: 0 });
  }

  const wishlist = await Wishlist.findOne({ userId });
  if (!wishlist) {
    return res.status(404).json({ error: 'Wishlist not found' });
  }

  // Remove item
  wishlist.items = wishlist.items.filter(
    item => item.productId.toString() !== productId
  );

  await wishlist.save();

  res.json({
    success: true,
    message: 'Product removed from wishlist',
    itemCount: wishlist.items.length
  });
}));

// Toggle wishlist item (add if not exists, remove if exists)
router.post('/toggle', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { productId } = req.body;

  // Guests should use localStorage, return success for API compatibility
  if (!userId) {
    return res.json({ success: true, added: false, message: 'Wishlist managed locally', itemCount: 0 });
  }

  if (!productId) {
    return res.status(400).json({ error: 'Product ID is required' });
  }

  // Check if product exists
  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  // Find or create wishlist
  let wishlist = await Wishlist.findOne({ userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ userId, items: [] });
  }

  // Check if product already in wishlist
  const existingIndex = wishlist.items.findIndex(
    item => item.productId.toString() === productId
  );

  let added = false;
  if (existingIndex > -1) {
    // Remove from wishlist
    wishlist.items.splice(existingIndex, 1);
  } else {
    // Add to wishlist
    wishlist.items.push({
      productId,
      addedAt: new Date()
    });
    added = true;
  }

  await wishlist.save();

  res.json({
    success: true,
    added,
    message: added ? 'Product added to wishlist' : 'Product removed from wishlist',
    itemCount: wishlist.items.length
  });
}));

// Check if product is in wishlist
router.get('/check/:productId', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { productId } = req.params;

  // Guests should use localStorage
  if (!userId) {
    return res.json({ success: true, isInWishlist: false });
  }

  const wishlist = await Wishlist.findOne({ userId });
  
  const isInWishlist = wishlist?.items.some(
    item => item.productId.toString() === productId
  ) || false;

  res.json({
    success: true,
    isInWishlist
  });
}));

// Clear entire wishlist
router.delete('/clear', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  // Guests should use localStorage, return success for API compatibility
  if (!userId) {
    return res.json({ success: true, message: 'Wishlist managed locally' });
  }

  const wishlist = await Wishlist.findOne({ userId });
  if (wishlist) {
    wishlist.items = [];
    await wishlist.save();
  }

  res.json({
    success: true,
    message: 'Wishlist cleared'
  });
}));

export default router;
