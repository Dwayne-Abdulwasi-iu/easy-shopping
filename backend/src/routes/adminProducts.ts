
import express from 'express';
import { Product } from '../models/Product';
import { uploadProductMedia } from '../middleware/upload';

const router = express.Router();

// GET /api/admin/products/:id - return a single product
router.get('/:id', async (req, res) => {
  try {
    const user = verifyAdmin(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const { id } = req.params;
    const product = await Product.findById(id);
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
        images: product.images || [],
        videos: product.videos || [],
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
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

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
        images: p.images || [],
        videos: p.videos || [],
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
router.post('/', uploadProductMedia, async (req, res) => {
  try {
    const user = verifyAdmin(req);
    if (!user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { name, description, price, category, stock, stockQuantity, image, imageUrl, featured } = req.body;

    if (!name || !price) {
      return res.status(400).json({ error: 'Name and price are required' });
    }

    // Handle uploaded files
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    const imageFiles = files?.images || [];
    const videoFiles = files?.videos || [];

    // Create arrays of file paths
    const imagePaths = imageFiles.map(file => `/uploads/products/${file.filename}`);
    const videoPaths = videoFiles.map(file => `/uploads/products/${file.filename}`);

    // Use first uploaded image as main image, fallback to provided URL or placeholder
    let mainImage = image || imageUrl || 'https://via.placeholder.com/400';
    if (imagePaths.length > 0) {
      mainImage = imagePaths[0];
    }

    const newProduct = new Product({
      name,
      description: description || '',
      price: parseFloat(price),
      category: category || 'Other',
      stock: parseInt(stock || stockQuantity) || 0,
      image: mainImage,
      images: imagePaths,
      videos: videoPaths,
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
        images: newProduct.images,
        videos: newProduct.videos,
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
router.put('/:id', uploadProductMedia, async (req, res) => {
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

    // Handle uploaded files
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    const imageFiles = files?.images || [];
    const videoFiles = files?.videos || [];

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

    // Update images and videos if new files uploaded
    if (imageFiles.length > 0) {
      const newImagePaths = imageFiles.map(file => `/uploads/products/${file.filename}`);
      product.images = [...(product.images || []), ...newImagePaths];
      
      // Update main image if new images uploaded and no specific image provided
      if (!image && !imageUrl) {
        product.image = newImagePaths[0];
      }
    }

    if (videoFiles.length > 0) {
      const newVideoPaths = videoFiles.map(file => `/uploads/products/${file.filename}`);
      product.videos = [...(product.videos || []), ...newVideoPaths];
    }

    await product.save();

    res.json({
      message: 'Product updated successfully',
      product: {
        id: product._id.toString(),
        name: product.name,
        description: product.description,
        price: product.price,
        image: product.image,
        images: product.images,
        videos: product.videos,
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
