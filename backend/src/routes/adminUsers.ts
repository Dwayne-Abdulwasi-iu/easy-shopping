import express from 'express';
import { User } from '../models/User';
import { Order } from '../models/Order';

const router = express.Router();

// Helper to verify admin
function verifyAdmin(req: any) {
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
}

// GET /api/admin/users - return all users (admin only)
router.get('/', async (req, res) => {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const users = await User.find().select('-password').sort({ createdAt: -1 });

    res.json({
      users: users.map(u => ({
        id: u._id.toString(),
        email: u.email,
        name: u.name,
        firstName: u.name.split(' ')[0],
        lastName: u.name.split(' ').slice(1).join(' '),
        role: u.role,
        country: u.country,
        profileImage: u.profileImage || '',
        isActive: u.status === 'active',
        emailVerified: u.emailVerified,
        isMainAdmin: u.isMainAdmin,
        createdAt: u.createdAt
      }))
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// In-memory store for pending deletion requests (in production, use a database collection)
interface PendingDeletion {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  requestedBy: string;
  requestedByEmail: string;
  requestedAt: Date;
  reason?: string;
}

const pendingDeletions: Map<string, PendingDeletion> = new Map();

// GET /api/admin/users/pending-deletions - get all pending deletion requests (main admin only)
// MUST be before /:id route to avoid conflict
router.get('/pending-deletions', async (req, res) => {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if current admin is the main admin
    const currentAdmin = await User.findById(admin.userId);
    if (!currentAdmin || !currentAdmin.isMainAdmin) {
      return res.status(403).json({ error: 'Only the main admin can view pending deletions' });
    }

    const pending = Array.from(pendingDeletions.values());
    console.log('Pending deletions:', pending); // Debug log
    res.json({ pendingDeletions: pending });
  } catch (error) {
    console.error('Error fetching pending deletions:', error);
    res.status(500).json({ error: 'Failed to fetch pending deletions' });
  }
});

// GET /api/admin/users/:id - get user details with orders (admin only)
router.get('/:id', async (req, res) => {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const user = await User.findById(id).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Get user's orders with product details
    const orders = await Order.find({ user: id })
      .populate('items.product', 'name image price')
      .sort({ createdAt: -1 });

    // Calculate stats
    const totalOrders = orders.length;
    const totalSpent = orders.reduce((sum, order) => sum + order.total, 0);
    const completedOrders = orders.filter(o => o.status === 'delivered').length;
    const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'processing').length;
    const cancelledOrders = orders.filter(o => o.status === 'cancelled').length;

    res.json({
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        firstName: user.name.split(' ')[0],
        lastName: user.name.split(' ').slice(1).join(' '),
        role: user.role,
        country: user.country,
        profileImage: user.profileImage || '',
        isActive: user.status === 'active',
        emailVerified: user.emailVerified,
        isMainAdmin: user.isMainAdmin,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      },
      stats: {
        totalOrders,
        totalSpent,
        completedOrders,
        pendingOrders,
        cancelledOrders,
        averageOrderValue: totalOrders > 0 ? totalSpent / totalOrders : 0
      },
      orders: orders.map(order => ({
        id: order._id.toString(),
        items: order.items.map(item => ({
          productId: item.product?._id?.toString() || '',
          productName: item.productName,
          quantity: item.quantity,
          price: item.price,
          productImage: (item.product as any)?.image || ''
        })),
        total: order.total,
        currency: order.currency,
        currencySymbol: order.currencySymbol,
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        shippingAddress: order.shippingAddress,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt
      }))
    });
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ error: 'Failed to fetch user details' });
  }
});

// POST /api/admin/users/:id/approve-deletion - approve a pending deletion (main admin only)
router.post('/:id/approve-deletion', async (req, res) => {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if current admin is the main admin
    const currentAdmin = await User.findById(admin.userId);
    if (!currentAdmin || !currentAdmin.isMainAdmin) {
      return res.status(403).json({ error: 'Only the main admin can approve deletions' });
    }

    const { id } = req.params;
    const pending = pendingDeletions.get(id);

    if (!pending) {
      return res.status(404).json({ error: 'No pending deletion request found for this user' });
    }

    // Delete the user
    const userToDelete = await User.findById(id);
    if (!userToDelete) {
      pendingDeletions.delete(id);
      return res.status(404).json({ error: 'User not found' });
    }

    await User.findByIdAndDelete(id);
    pendingDeletions.delete(id);

    res.json({
      success: true,
      message: `User ${userToDelete.email} has been deleted (approved by main admin)`,
      deletedUser: {
        id: userToDelete._id.toString(),
        email: userToDelete.email,
        name: userToDelete.name
      }
    });
  } catch (error) {
    console.error('Error approving deletion:', error);
    res.status(500).json({ error: 'Failed to approve deletion' });
  }
});

// POST /api/admin/users/:id/reject-deletion - reject a pending deletion (main admin only)
router.post('/:id/reject-deletion', async (req, res) => {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if current admin is the main admin
    const currentAdmin = await User.findById(admin.userId);
    if (!currentAdmin || !currentAdmin.isMainAdmin) {
      return res.status(403).json({ error: 'Only the main admin can reject deletions' });
    }

    const { id } = req.params;
    const pending = pendingDeletions.get(id);

    if (!pending) {
      return res.status(404).json({ error: 'No pending deletion request found for this user' });
    }

    pendingDeletions.delete(id);

    res.json({
      success: true,
      message: `Deletion request for ${pending.userEmail} has been rejected`
    });
  } catch (error) {
    console.error('Error rejecting deletion:', error);
    res.status(500).json({ error: 'Failed to reject deletion' });
  }
});

// DELETE /api/admin/users/:id - delete a user or request deletion
router.delete('/:id', async (req, res) => {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const { confirmationCode } = req.body;

    // Get the current admin
    const currentAdmin = await User.findById(admin.userId);
    if (!currentAdmin) {
      return res.status(401).json({ error: 'Admin not found' });
    }

    // Step 1: If no confirmation code, generate one and return it
    if (!confirmationCode) {
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      return res.json({
        requiresConfirmation: true,
        confirmationCode: code,
        message: 'Please confirm deletion by providing this code'
      });
    }

    // Step 2: Find the user to delete
    const userToDelete = await User.findById(id);

    if (!userToDelete) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Prevent deleting the main admin account
    if (userToDelete.isMainAdmin) {
      return res.status(403).json({ error: 'The main admin account cannot be deleted' });
    }

    // Prevent deleting yourself
    if (userToDelete._id.toString() === admin.userId) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }

    // Normal admin trying to delete another admin - not allowed
    if (!currentAdmin.isMainAdmin && userToDelete.role === 'admin') {
      return res.status(403).json({ error: 'Only the main admin can delete other admin accounts' });
    }

    // If main admin - delete directly
    if (currentAdmin.isMainAdmin) {
      await User.findByIdAndDelete(id);
      pendingDeletions.delete(id); // Remove from pending if exists

      return res.json({
        success: true,
        message: `User ${userToDelete.email} has been permanently deleted`,
        deletedUser: {
          id: userToDelete._id.toString(),
          email: userToDelete.email,
          name: userToDelete.name
        }
      });
    }

    // Normal admin - create deletion request for main admin approval
    const pendingRequest: PendingDeletion = {
      id: id,
      userId: userToDelete._id.toString(),
      userEmail: userToDelete.email,
      userName: userToDelete.name,
      requestedBy: currentAdmin._id.toString(),
      requestedByEmail: currentAdmin.email,
      requestedAt: new Date()
    };

    pendingDeletions.set(id, pendingRequest);

    res.json({
      success: true,
      pendingApproval: true,
      message: `Deletion request for ${userToDelete.email} has been submitted. Waiting for main admin approval.`,
      user: {
        id: userToDelete._id.toString(),
        email: userToDelete.email,
        name: userToDelete.name
      }
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// PUT /api/admin/users/:id/toggle-status - toggle user active status
router.put('/:id/toggle-status', async (req, res) => {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Prevent deactivating the main admin account
    if (user.isMainAdmin) {
      return res.status(403).json({ error: 'The main admin account cannot be deactivated' });
    }

    user.status = user.status === 'active' ? 'inactive' : 'active';
    await user.save();

    res.json({
      success: true,
      message: `User ${user.email} is now ${user.status}`,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        status: user.status,
        isActive: user.status === 'active'
      }
    });
  } catch (error) {
    console.error('Error toggling user status:', error);
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

// PUT /api/admin/users/:id/role - change user role (promote/demote admin)
// Only main admin can change user roles
router.put('/:id/role', async (req, res) => {
  try {
    const admin = verifyAdmin(req);
    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if current admin is the main admin
    const currentAdmin = await User.findById(admin.userId);
    if (!currentAdmin || !currentAdmin.isMainAdmin) {
      return res.status(403).json({ error: 'Only the main admin can change user roles' });
    }

    const { id } = req.params;
    const { role } = req.body;

    if (!role || !['customer', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be "customer" or "admin"' });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Prevent changing the main admin's role
    if (user.isMainAdmin) {
      return res.status(403).json({ error: 'The main admin account role cannot be changed' });
    }

    // Prevent demoting yourself
    if (user._id.toString() === admin.userId && role === 'customer') {
      return res.status(400).json({ error: 'You cannot demote yourself' });
    }

    const oldRole = user.role;
    user.role = role;
    await user.save();

    res.json({
      success: true,
      message: `User ${user.email} role changed from ${oldRole} to ${role}`,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Error changing user role:', error);
    res.status(500).json({ error: 'Failed to change user role' });
  }
});

export default router;
