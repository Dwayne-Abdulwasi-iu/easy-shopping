import { Router } from 'express';
import { Product } from '../models/Product';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// Get featured products
router.get('/featured', asyncHandler(async (req: any, res: any) => {
  const products = await Product.find({ 
    isActive: true, 
    featured: true 
  })
    .sort({ createdAt: -1 })
    .limit(8);

  res.json(products);
}));

// Get trending products (most viewed/purchased recently)
router.get('/trending', asyncHandler(async (req: any, res: any) => {
  const products = await Product.find({ isActive: true })
    .sort({ views: -1, purchases: -1 })
    .limit(8);

  res.json(products);
}));

// Get deals/discounted products
router.get('/deals', asyncHandler(async (req: any, res: any) => {
  const products = await Product.find({
    isActive: true,
    originalPrice: { $exists: true, $gt: 0 }
  })
    .sort({ originalPrice: -1 })
    .limit(8);

  res.json(products);
}));

// Get categories with product count
router.get('/categories', asyncHandler(async (req: any, res: any) => {
  const categories = await Product.aggregate([
    { $match: { isActive: true } },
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

// Get new arrivals
router.get('/new-arrivals', asyncHandler(async (req: any, res: any) => {
  const products = await Product.find({ isActive: true })
    .sort({ createdAt: -1 })
    .limit(8);

  res.json(products);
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
