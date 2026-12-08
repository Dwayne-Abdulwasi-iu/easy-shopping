import { Router } from 'express';
import { Product } from '../models/Product';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();
const getCollectionLimit = (requested: unknown) => {
  const limit = Math.floor(Number(requested));
  return Number.isFinite(limit) && limit > 0 ? Math.min(limit, 500) : 8;
};

// Get featured products (refreshed weekly with newest first)
router.get('/featured', asyncHandler(async (req: any, res: any) => {
  const limit = getCollectionLimit(req.query.limit);
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  
  // Prioritize recent featured products, then older ones
  const recentProducts = await Product.find({ 
    featured: true,
    createdAt: { $gte: oneWeekAgo }
  })
    .sort({ createdAt: -1 })
    .limit(limit);
  
  // If not enough recent products, fill with older featured products
  if (recentProducts.length < limit) {
    const olderProducts = await Product.find({
      featured: true,
      createdAt: { $lt: oneWeekAgo }
    })
      .sort({ createdAt: -1 })
      .limit(limit - recentProducts.length);
    
    const products = [...recentProducts, ...olderProducts];
    return res.json(products);
  }
  
  res.json(recentProducts);
}));

// Get trending products (refreshed weekly with recent activity prioritized)
router.get('/trending', asyncHandler(async (req: any, res: any) => {
  const limit = getCollectionLimit(req.query.limit);
  // Combine recent products with high activity
  const products = await Product.find({})
    .sort({ 
      createdAt: -1,  // Recent products first
      views: -1,      // Then by views
      purchases: -1   // Then by purchases
    })
    .limit(limit);

  res.json(products);
}));

// Get deals/discounted products (refreshed weekly with newest deals first)
router.get('/deals', asyncHandler(async (req: any, res: any) => {
  const limit = getCollectionLimit(req.query.limit);
  const products = await Product.find({
    originalPrice: { $exists: true, $gt: 0 },
    $expr: { $gt: ['$originalPrice', '$price'] }
  })
    .sort({ createdAt: -1 })  // Newest deals first
    .limit(limit);

  res.json(products);
}));

// Get categories with product count
router.get('/categories', asyncHandler(async (req: any, res: any) => {
  const categories = await Product.aggregate([
    {
      $group: {
        _id: '$category',
        count: { $sum: 1 },
        image: { $first: '$image' }
      }
    },
    { $sort: { count: -1 } },
    { $limit: 8 }
  ]);

  const formattedCategories = categories.map(cat => ({
    name: cat._id,
    count: cat.count,
    image: cat.image
  }));

  res.json(formattedCategories);
}));

// Get new arrivals (products from last 30 days, refreshed weekly)
router.get('/new-arrivals', asyncHandler(async (req: any, res: any) => {
  const limit = getCollectionLimit(req.query.limit);
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const recentProducts = await Product.find({
    createdAt: { $gte: thirtyDaysAgo }
  })
    .sort({ createdAt: -1 })
    .limit(limit);
  
  res.json(recentProducts);
}));

// Get site statistics
router.get('/stats', asyncHandler(async (req: any, res: any) => {
  const totalProducts = await Product.countDocuments({ isActive: true });
  const totalCategories = await Product.distinct('category').then(cats => cats.length);
  
  res.json({
    products: totalProducts,
    categories: totalCategories,
    countries: 195,
    rating: 4.9
  });
}));

export default router;
