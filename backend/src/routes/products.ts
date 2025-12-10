import { Router } from 'express';
import { Product } from '../models/Product';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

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
      image: p.image,
      imageUrl: p.image,
      category: p.category,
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
      image: p.image,
      imageUrl: p.image,
      category: p.category,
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

  res.json({
    product: {
      id: product._id.toString(),
      name: product.name,
      description: product.description,
      price: product.price,
      image: product.image,
      imageUrl: product.image,
      category: product.category,
      stock: product.stock,
      stockQuantity: product.stock,
      inStock: product.stock > 0,
      isActive: true,
      rating: product.rating,
      reviews: product.reviews,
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
      image: p.image,
      imageUrl: p.image,
      category: p.category,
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
