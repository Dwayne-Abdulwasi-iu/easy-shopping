import express from 'express';
import { Product } from '../models/Product';

const router = express.Router();

// Helper function to verify admin token
const verifyAdmin = (req: express.Request): any => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.split(' ')[1];
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    if (!payload || payload.role !== 'admin') {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
};

// GET /api/admin/products - return all products
router.get('/', async (req, res) => {
  try {
    const user = verifyAdmin(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const products = await Product.find().sort({ createdAt: -1 });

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
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// POST /api/admin/products - create a new product
router.post('/', async (req, res) => {
  try {
    const user = verifyAdmin(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { name, description, price, category, stock, stockQuantity, image, imageUrl, featured } = req.body;

    if (!name || !price) {
      return res.status(400).json({ error: 'Name and price are required' });
    }

    const newProduct = new Product({
      name,
      description: description || '',
      price: parseFloat(price),
      category: category || 'Other',
      stock: parseInt(stock || stockQuantity) || 0,
      image: image || imageUrl || 'https://via.placeholder.com/400',
      rating: 0,
      reviews: 0,
      featured: featured || false
    });

    await newProduct.save();

    res.status(201).json({
      message: 'Product created successfully',
      product: {
        id: newProduct._id.toString(),
        name: newProduct.name,
        description: newProduct.description,
        price: newProduct.price,
        image: newProduct.image,
        category: newProduct.category,
        stock: newProduct.stock,
        featured: newProduct.featured
      }
    });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// PUT /api/admin/products/:id - update a product
router.put('/:id', async (req, res) => {
  try {
    const user = verifyAdmin(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const { name, description, price, category, stock, stockQuantity, image, imageUrl, featured } = req.body;

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Update fields
    if (name) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = parseFloat(price);
    if (category) product.category = category;
    if (stock !== undefined) product.stock = parseInt(stock);
    if (stockQuantity !== undefined) product.stock = parseInt(stockQuantity);
    if (image) product.image = image;
    if (imageUrl) product.image = imageUrl;
    if (featured !== undefined) product.featured = featured;

    await product.save();

    res.json({
      message: 'Product updated successfully',
      product: {
        id: product._id.toString(),
        name: product.name,
        description: product.description,
        price: product.price,
        image: product.image,
        category: product.category,
        stock: product.stock,
        featured: product.featured
      }
    });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// DELETE /api/admin/products/:id - delete a product
router.delete('/:id', async (req, res) => {
  try {
    const user = verifyAdmin(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json({
      message: 'Product deleted successfully',
      product: {
        id: product._id.toString(),
        name: product.name
      }
    });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

export default router;
