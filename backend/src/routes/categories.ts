import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticateToken, requireRole, AuthenticatedRequest } from '../middleware/auth';

const router = Router();

// Mock category data (in a real app, this would come from a database)
const categories = [
  {
    id: '1',
    name: 'Electronics',
    description: 'Mobile phones, laptops, tablets, and electronic accessories',
    image: '/images/categories/electronics.jpg',
    parentId: null,
    isActive: true,
    productCount: 1250,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    id: '2',
    name: 'Fashion & Clothing',
    description: 'African and international fashion, traditional wear, and accessories',
    image: '/images/categories/fashion.jpg',
    parentId: null,
    isActive: true,
    productCount: 3400,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    id: '3',
    name: 'Home & Garden',
    description: 'Furniture, home decor, garden tools, and household items',
    image: '/images/categories/home.jpg',
    parentId: null,
    isActive: true,
    productCount: 890,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    id: '4',
    name: 'African Crafts',
    description: 'Traditional African crafts, art, sculptures, and handmade items',
    image: '/images/categories/crafts.jpg',
    parentId: null,
    isActive: true,
    productCount: 567,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    id: '5',
    name: 'Beauty & Health',
    description: 'Cosmetics, skincare, traditional medicines, and health products',
    image: '/images/categories/beauty.jpg',
    parentId: null,
    isActive: true,
    productCount: 2100,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    id: '6',
    name: 'Food & Beverages',
    description: 'African spices, traditional foods, beverages, and specialty items',
    image: '/images/categories/food.jpg',
    parentId: null,
    isActive: true,
    productCount: 780,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  // Subcategories
  {
    id: '7',
    name: 'Mobile Phones',
    description: 'Smartphones and feature phones',
    image: '/images/categories/phones.jpg',
    parentId: '1',
    isActive: true,
    productCount: 450,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  },
  {
    id: '8',
    name: 'Traditional Wear',
    description: 'Dashiki, Kente, Agbada, and other traditional African clothing',
    image: '/images/categories/traditional.jpg',
    parentId: '2',
    isActive: true,
    productCount: 890,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01')
  }
];

// GET /api/categories - Get all categories
router.get('/', asyncHandler(async (req: any, res: any) => {
  const { parentId, active } = req.query;
  
  let filteredCategories = [...categories];
  
  // Filter by parent ID
  if (parentId !== undefined) {
    filteredCategories = filteredCategories.filter(cat => 
      parentId === 'null' ? cat.parentId === null : cat.parentId === parentId
    );
  }
  
  // Filter by active status
  if (active !== undefined) {
    filteredCategories = filteredCategories.filter(cat => 
      cat.isActive === (active === 'true')
    );
  }
  
  // Build category tree if no parentId filter
  if (parentId === undefined) {
    const categoryTree = filteredCategories
      .filter(cat => cat.parentId === null)
      .map(parent => ({
        ...parent,
        subcategories: filteredCategories.filter(cat => cat.parentId === parent.id)
      }));
    
    return res.json({
      categories: categoryTree,
      total: categoryTree.length
    });
  }
  
  res.json({
    categories: filteredCategories,
    total: filteredCategories.length
  });
}));

// GET /api/categories/:id - Get specific category
router.get('/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;
  
  const category = categories.find(cat => cat.id === id);
  
  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }
  
  // Include subcategories if it's a parent category
  const subcategories = categories.filter(cat => cat.parentId === id);
  
  res.json({
    ...category,
    subcategories: subcategories.length > 0 ? subcategories : undefined
  });
}));

// POST /api/categories - Create new category (Admin only)
router.post('/', authenticateToken, requireRole(['admin', 'super_admin']), asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { name, description, image, parentId, isActive = true } = req.body;
  
  if (!name || !description) {
    return res.status(400).json({ 
      error: 'Name and description are required' 
    });
  }
  
  // Check if parent category exists (if parentId provided)
  if (parentId && !categories.find(cat => cat.id === parentId)) {
    return res.status(400).json({ 
      error: 'Parent category not found' 
    });
  }
  
  const newCategory = {
    id: (categories.length + 1).toString(),
    name,
    description,
    image: image || '/images/categories/default.jpg',
    parentId: parentId || null,
    isActive,
    productCount: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  };
  
  categories.push(newCategory);
  
  res.status(201).json({
    message: 'Category created successfully',
    category: newCategory
  });
}));

// PUT /api/categories/:id - Update category (Admin only)
router.put('/:id', authenticateToken, requireRole(['admin', 'super_admin']), asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { id } = req.params;
  const { name, description, image, parentId, isActive } = req.body;
  
  const categoryIndex = categories.findIndex(cat => cat.id === id);
  
  if (categoryIndex === -1) {
    return res.status(404).json({ error: 'Category not found' });
  }
  
  // Check if parent category exists (if parentId provided)
  if (parentId && parentId !== categories[categoryIndex].parentId) {
    if (!categories.find(cat => cat.id === parentId)) {
      return res.status(400).json({ 
        error: 'Parent category not found' 
      });
    }
  }
  
  // Update category
  const updatedCategory = {
    ...categories[categoryIndex],
    ...(name && { name }),
    ...(description && { description }),
    ...(image && { image }),
    ...(parentId !== undefined && { parentId: parentId || null }),
    ...(isActive !== undefined && { isActive }),
    updatedAt: new Date()
  };
  
  categories[categoryIndex] = updatedCategory;
  
  res.json({
    message: 'Category updated successfully',
    category: updatedCategory
  });
}));

// DELETE /api/categories/:id - Delete category (Admin only)
router.delete('/:id', authenticateToken, requireRole(['admin', 'super_admin']), asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const { id } = req.params;
  
  const categoryIndex = categories.findIndex(cat => cat.id === id);
  
  if (categoryIndex === -1) {
    return res.status(404).json({ error: 'Category not found' });
  }
  
  // Check if category has subcategories
  const hasSubcategories = categories.some(cat => cat.parentId === id);
  
  if (hasSubcategories) {
    return res.status(400).json({ 
      error: 'Cannot delete category with subcategories. Delete subcategories first.' 
    });
  }
  
  // In a real app, check if category has products
  const category = categories[categoryIndex];
  if (category.productCount > 0) {
    return res.status(400).json({ 
      error: `Cannot delete category with ${category.productCount} products. Move or delete products first.` 
    });
  }
  
  categories.splice(categoryIndex, 1);
  
  res.json({
    message: 'Category deleted successfully'
  });
}));

// GET /api/categories/:id/products - Get products in category
router.get('/:id/products', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;
  const { page = 1, limit = 20, sort = 'name' } = req.query;
  
  const category = categories.find(cat => cat.id === id);
  
  if (!category) {
    return res.status(404).json({ error: 'Category not found' });
  }
  
  // In a real app, this would fetch products from database
  // For now, return mock response
  res.json({
    category: {
      id: category.id,
      name: category.name
    },
    products: [],
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: 0,
      pages: 0
    }
  });
}));

export default router;