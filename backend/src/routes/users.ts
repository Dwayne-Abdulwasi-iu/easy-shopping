import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { User } from '../models/User';
import { Order } from '../models/Order';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// Configure multer for profile image uploads
const uploadDir = path.join(__dirname, '../../uploads/profiles');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req: any, file, cb) => {
    const userId = req.user?.id || 'unknown';
    const ext = path.extname(file.originalname);
    cb(null, `profile-${userId}-${Date.now()}${ext}`);
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Get current user profile
router.get('/profile', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const user = await User.findById(userId).select('-password');

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({
    user: {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      country: user.country,
      role: user.role,
      status: user.status,
      profileImage: user.profileImage || '',
      emailVerified: user.emailVerified,
      createdAt: user.createdAt
    }
  });
}));

// Upload profile image
router.post('/profile/image', upload.single('profileImage'), asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided' });
  }

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  // Delete old profile image if exists
  if (user.profileImage) {
    const oldImagePath = path.join(uploadDir, path.basename(user.profileImage));
    if (fs.existsSync(oldImagePath)) {
      fs.unlinkSync(oldImagePath);
    }
  }

  // Save new image path
  const imageUrl = `/uploads/profiles/${req.file.filename}`;
  user.profileImage = imageUrl;
  await user.save();

  res.json({
    message: 'Profile image updated successfully',
    profileImage: imageUrl
  });
}));

// Delete profile image
router.delete('/profile/image', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (user.profileImage) {
    const imagePath = path.join(uploadDir, path.basename(user.profileImage));
    if (fs.existsSync(imagePath)) {
      fs.unlinkSync(imagePath);
    }
    user.profileImage = '';
    await user.save();
  }

  res.json({ message: 'Profile image removed successfully' });
}));

// Update user profile
router.put('/profile', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { name, country } = req.body;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  if (name) user.name = name;
  if (country) user.country = country;

  await user.save();

  res.json({
    message: 'Profile updated successfully',
    user: {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      country: user.country
    }
  });
}));

// Get user orders
router.get('/orders', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const orders = await Order.find({ user: userId })
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({
    orders: orders.map(order => ({
      id: order._id.toString(),
      total: order.total,
      status: order.status,
      paymentStatus: order.paymentStatus,
      itemCount: order.items.length,
      createdAt: order.createdAt
    }))
  });
}));

// Change password
router.put('/password', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { currentPassword, newPassword } = req.body;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new passwords are required' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }

  user.password = newPassword; // Will be hashed by pre-save hook
  await user.save();

  res.json({ message: 'Password changed successfully' });
}));

// Alias route for change-password
router.put('/change-password', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { currentPassword, newPassword } = req.body;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current and new passwords are required' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  const user = await User.findById(userId);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return res.status(400).json({ error: 'Current password is incorrect' });
  }

  user.password = newPassword; // Will be hashed by pre-save hook
  await user.save();

  res.json({ message: 'Password changed successfully' });
}));

export default router;
