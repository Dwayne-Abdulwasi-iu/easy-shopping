
import express from 'express';
import { Product } from '../models/Product';
import { uploadProductMedia } from '../middleware/upload';

const router = express.Router();

const parseStringList = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map(item => String(item).trim()).filter(Boolean);
  }
  if (typeof value !== 'string' || !value.trim()) return [];

  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.map(item => String(item).trim()).filter(Boolean);
    }
  } catch {
    // URL and form fields may be entered one per line or comma-separated.
  }
  return value.split(/[\n,]+/).map(item => item.trim()).filter(Boolean);
};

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

    const {
      name, description, price, originalPrice, category, subcategory,
      availableSizes, imageUrls, videoUrls, stock, stockQuantity, image, imageUrl, featured
    } = req.body;

    if (!name || !price) {
      return res.status(400).json({ error: 'Name and price are required' });
    }
    if (originalPrice && Number(originalPrice) <= Number(price)) {
      return res.status(400).json({ error: 'Original price must be greater than selling price' });
    }

    const sizes = category?.toLowerCase() === 'clothing' ? parseStringList(availableSizes) : [];
    if (category?.toLowerCase() === 'clothing' && sizes.length === 0) {
      return res.status(400).json({ error: 'Select at least one available clothing size' });
    }

    // Handle uploaded files
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    const imageFiles = files?.images || [];
    const videoFiles = files?.videos || [];

    // Create arrays of file paths
    const imagePaths = [
      ...imageFiles.map(file => `/uploads/products/${file.filename}`),
      ...parseStringList(imageUrls)
    ];
    const videoPaths = [
      ...videoFiles.map(file => `/uploads/products/${file.filename}`),
      ...parseStringList(videoUrls)
    ];

    // Use first uploaded image as main image, fallback to provided URL or placeholder
    let mainImage = image || imageUrl || 'https://via.placeholder.com/400';
    if (imagePaths.length > 0) {
      mainImage = imagePaths[0];
    }

    const newProduct = new Product({
      name,
      description: description || '',
      price: parseFloat(price),
      originalPrice: originalPrice ? parseFloat(originalPrice) : undefined,
      category: category || 'Other',
      subcategory: subcategory || '',
      availableSizes: sizes,
      stock: parseInt(stock || stockQuantity) || 0,
      image: mainImage,
      images: imagePaths,
      videos: videoPaths,
      rating: 0,
      reviews: 0,
      featured: featured === true || featured === 'true'
    });

    await newProduct.save();

    res.status(201).json({
      message: 'Product created successfully',
      product: {
        id: newProduct._id.toString(),
        name: newProduct.name,
        description: newProduct.description,
        price: newProduct.price,
        originalPrice: newProduct.originalPrice,
        image: newProduct.image,
        images: newProduct.images,
        videos: newProduct.videos,
        category: newProduct.category,
        subcategory: newProduct.subcategory,
        availableSizes: newProduct.availableSizes,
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
    const {
      name, description, price, originalPrice, category, subcategory,
      availableSizes, imageUrls, videoUrls, stock, stockQuantity, image, imageUrl, featured
    } = req.body;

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
    if (subcategory !== undefined) product.subcategory = subcategory;
    if (availableSizes !== undefined || category?.toLowerCase() === 'clothing') {
      product.availableSizes = category?.toLowerCase() === 'clothing'
        ? parseStringList(availableSizes)
        : [];
    }
    if (category?.toLowerCase() === 'clothing' && product.availableSizes.length === 0) {
      return res.status(400).json({ error: 'Select at least one available clothing size' });
    }
    if (stock !== undefined) product.stock = parseInt(stock);
    if (stockQuantity !== undefined) product.stock = parseInt(stockQuantity);
    if (image) product.image = image;
    if (imageUrl) product.image = imageUrl;
    if (featured !== undefined) product.featured = featured === true || featured === 'true';
    if (originalPrice !== undefined) {
      if (originalPrice && Number(originalPrice) <= product.price) {
        return res.status(400).json({ error: 'Original price must be greater than selling price' });
      }
      product.originalPrice = originalPrice ? parseFloat(originalPrice) : undefined;
    }

    // Update images and videos if new files uploaded
    const newImagePaths = [
      ...imageFiles.map(file => `/uploads/products/${file.filename}`),
      ...parseStringList(imageUrls)
    ];
    if (newImagePaths.length > 0) {
      product.images = [...(product.images || []), ...newImagePaths];
      
      // Update main image if new images uploaded and no specific image provided
      if (!image && !imageUrl) {
        product.image = newImagePaths[0];
      }
    }

    const newVideoPaths = [
      ...videoFiles.map(file => `/uploads/products/${file.filename}`),
      ...parseStringList(videoUrls)
    ];
    if (newVideoPaths.length > 0) {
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
        originalPrice: product.originalPrice,
        image: product.image,
        images: product.images,
        videos: product.videos,
        category: product.category,
        subcategory: product.subcategory,
        availableSizes: product.availableSizes,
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
