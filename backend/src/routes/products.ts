// Add a review to a product (one per user)

import { Router } from 'express';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest, authenticateToken } from '../middleware/auth';
import mongoose from 'mongoose';

const router = Router();

// Get popular/trending products (monthly update based on purchases and views)
router.get('/popular', asyncHandler(async (req: any, res: any) => {
  const { limit = 8 } = req.query;
  
  // Get date 30 days ago
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  // Calculate popularity score: (purchases * 10) + (views * 1)
  // Prioritize purchases over views
  let products = await Product.aggregate([
    {
      $addFields: {
        popularityScore: {
          $add: [
            { $multiply: ['$purchases', 10] },
            '$views'
          ]
        }
      }
    },
    { $sort: { popularityScore: -1, rating: -1 } },
    { $limit: Number(limit) }
  ]);
  
  // If no popular products found or all have zero popularity, fall back to top-rated products
  if (products.length === 0 || products.every(p => (p.popularityScore || 0) === 0)) {
    products = await Product.find()
      .sort({ rating: -1, reviews: -1, createdAt: -1 })
      .limit(Number(limit));
  }
  
  res.json(products);
}));

// Add a review to a product (one per user, requires authentication)
router.post('/:id/reviews', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const productId = req.params.id;
  const { rating, comment } = req.body;
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: 'Not authenticated' });
  if (!rating || !comment) return res.status(400).json({ error: 'Rating and comment required' });

  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  // Prevent multiple reviews by same user
  if (product.reviewsList && product.reviewsList.some((r: any) => r.user.toString() === userId)) {
    return res.status(400).json({ error: 'You have already reviewed this product.' });
  }

  const user = await User.findById(userId);
  const review = {
    user: new mongoose.Types.ObjectId(userId),
    name: user?.name || user?.email || 'User',
    rating: Number(rating),
    comment,
    createdAt: new Date()
  };
  product.reviewsList = product.reviewsList || [];
  product.reviewsList.push(review);
  // Update average rating and count
  product.reviews = product.reviewsList.length;
  product.rating = product.reviewsList.reduce((sum: number, r: any) => sum + r.rating, 0) / product.reviews;
  await product.save();
  res.json({ message: 'Review added', review });
}));

// Edit a review (only by the user who created it)
router.put('/:id/reviews', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const productId = req.params.id;
  const { rating, comment } = req.body;
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: 'Not authenticated' });
  if (!rating || !comment) return res.status(400).json({ error: 'Rating and comment required' });

  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const reviewIdx = product.reviewsList?.findIndex((r: any) => r.user.toString() === userId);
  if (reviewIdx === undefined || reviewIdx === -1) {
    return res.status(404).json({ error: 'Review not found' });
  }
  product.reviewsList![reviewIdx].rating = Number(rating);
  product.reviewsList![reviewIdx].comment = comment;
  product.reviewsList![reviewIdx].createdAt = new Date();
  product.rating = product.reviewsList!.reduce((sum: number, r: any) => sum + r.rating, 0) / product.reviewsList!.length;
  await product.save();
  res.json({ message: 'Review updated', review: product.reviewsList![reviewIdx] });
}));

// Delete a review (only by the user who created it)
router.delete('/:id/reviews', authenticateToken, asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const productId = req.params.id;
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: 'Not authenticated' });

  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const reviewIdx = product.reviewsList?.findIndex((r: any) => r.user.toString() === userId);
  if (reviewIdx === undefined || reviewIdx === -1) {
    return res.status(404).json({ error: 'Review not found' });
  }
  product.reviewsList!.splice(reviewIdx, 1);
  product.reviews = product.reviewsList!.length;
  product.rating = product.reviews > 0
    ? product.reviewsList!.reduce((sum: number, r: any) => sum + r.rating, 0) / product.reviews
    : 0;
  await product.save();
  res.json({ message: 'Review deleted' });
}));

// Get all products (public)
router.get('/', asyncHandler(async (req: any, res: any) => {
  const { category, search, minPrice, maxPrice, sort, limit = 50 } = req.query;

  // Build query
  const query: any = {};

  if (category && category !== 'all') {
    query.category = category;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];
  }

  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }

  // Build sort
  let sortOption: any = { createdAt: -1 };
  if (sort === 'price-asc') sortOption = { price: 1 };
  if (sort === 'price-desc') sortOption = { price: -1 };
  if (sort === 'name') sortOption = { name: 1 };
  if (sort === 'rating') sortOption = { rating: -1 };

  const products = await Product.find(query)
    .sort(sortOption)
    .limit(Number(limit));

  res.json({
    products: products.map(p => ({
      id: p._id.toString(),
      name: p.name,
      description: p.description,
      price: p.price,
      originalPrice: p.originalPrice,
      image: p.image,
      imageUrl: p.image,
      images: p.images || [],
      videos: p.videos || [],
      category: p.category,
      subcategory: p.subcategory || '',
      availableSizes: p.availableSizes || [],
      stock: p.stock,
      stockQuantity: p.stock,
      inStock: p.stock > 0,
      isActive: true,
      rating: p.rating,
      reviews: p.reviews,
      featured: p.featured
    }))
  });
}));

// Get featured products
router.get('/featured', asyncHandler(async (req: any, res: any) => {
  const products = await Product.find({ featured: true }).limit(8);

  res.json({
    products: products.map(p => ({
      id: p._id.toString(),
      name: p.name,
      description: p.description,
      price: p.price,
      originalPrice: p.originalPrice,
      image: p.image,
      imageUrl: p.image,
      images: p.images || [],
      videos: p.videos || [],
      category: p.category,
      subcategory: p.subcategory || '',
      availableSizes: p.availableSizes || [],
      stock: p.stock,
      stockQuantity: p.stock,
      inStock: p.stock > 0,
      isActive: true,
      rating: p.rating,
      reviews: p.reviews,
      featured: p.featured
    }))
  });
}));

// Get categories
router.get('/categories', asyncHandler(async (req: any, res: any) => {
  const categories = await Product.distinct('category');
  res.json({ categories });
}));

// Get single product
router.get('/:id', asyncHandler(async (req: any, res: any) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  // Increment view count
  product.views = (product.views || 0) + 1;
  await product.save();

  res.json({
    product: {
      id: product._id.toString(),
      name: product.name,
      description: product.description,
      price: product.price,
      originalPrice: product.originalPrice,
      image: product.image,
      imageUrl: product.image,
      images: product.images || [],
      videos: product.videos || [],
      category: product.category,
      subcategory: product.subcategory || '',
      availableSizes: product.availableSizes || [],
      stock: product.stock,
      stockQuantity: product.stock,
      inStock: product.stock > 0,
      isActive: true,
      rating: product.rating,
      reviews: product.reviews,
      reviewsList: product.reviewsList || [],
      featured: product.featured
    }
  });
}));

// Search products
router.get('/search/:query', asyncHandler(async (req: any, res: any) => {
  const query = req.params.query;

  const products = await Product.find({
    $or: [
      { name: { $regex: query, $options: 'i' } },
      { description: { $regex: query, $options: 'i' } },
      { category: { $regex: query, $options: 'i' } }
    ]
  }).limit(50);

  res.json({
    products: products.map(p => ({
      id: p._id.toString(),
      name: p.name,
      description: p.description,
      price: p.price,
      originalPrice: p.originalPrice,
      image: p.image,
      imageUrl: p.image,
      category: p.category,
      subcategory: p.subcategory || '',
      availableSizes: p.availableSizes || [],
      stock: p.stock,
      stockQuantity: p.stock,
      inStock: p.stock > 0,
      isActive: true,
      rating: p.rating,
      reviews: p.reviews,
      featured: p.featured
    }))
  });
}));

export default router;
