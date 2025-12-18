import { Router } from 'express';
import { User } from '../models/User';
import { asyncHandler } from '../middleware/errorHandler';
import { AuthenticatedRequest } from '../middleware/auth';
import mongoose from 'mongoose';

const router = Router();

// Get all addresses for the authenticated user
router.get('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const user = await User.findById(userId).select('addresses');
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({ addresses: user.addresses || [] });
}));

// Add a new address
router.post('/', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const { fullName, phone, address, city, state, country, postalCode, isDefault } = req.body;

  // Validate required fields
  if (!fullName || !phone || !address || !city || !state || !country || !postalCode) {
    return res.status(400).json({ error: 'All address fields are required' });
  }

  const user = await User.findById(userId);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  // If this is set as default, unset other default addresses
  if (isDefault) {
    user.addresses.forEach(addr => {
      addr.isDefault = false;
    });
  }

  // If this is the first address, make it default
  const shouldBeDefault = user.addresses.length === 0 || isDefault;

  // Add the new address
  user.addresses.push({
    fullName,
    phone,
    address,
    city,
    state,
    country,
    postalCode,
    isDefault: shouldBeDefault
  });

  await user.save();

  res.status(201).json({
    message: 'Address added successfully',
    address: user.addresses[user.addresses.length - 1]
  });
}));

// Update an address
router.put('/:addressId', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { addressId } = req.params;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const { fullName, phone, address, city, state, country, postalCode, isDefault } = req.body;

  const user = await User.findById(userId);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const addressIndex = user.addresses.findIndex(
    addr => addr._id?.toString() === addressId
  );

  if (addressIndex === -1) {
    return res.status(404).json({ error: 'Address not found' });
  }

  // If setting as default, unset other default addresses
  if (isDefault) {
    user.addresses.forEach(addr => {
      addr.isDefault = false;
    });
  }

  // Update the address
  user.addresses[addressIndex] = {
    ...user.addresses[addressIndex],
    fullName: fullName || user.addresses[addressIndex].fullName,
    phone: phone || user.addresses[addressIndex].phone,
    address: address || user.addresses[addressIndex].address,
    city: city || user.addresses[addressIndex].city,
    state: state || user.addresses[addressIndex].state,
    country: country || user.addresses[addressIndex].country,
    postalCode: postalCode || user.addresses[addressIndex].postalCode,
    isDefault: isDefault !== undefined ? isDefault : user.addresses[addressIndex].isDefault
  };

  await user.save();

  res.json({
    message: 'Address updated successfully',
    address: user.addresses[addressIndex]
  });
}));

// Delete an address
router.delete('/:addressId', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { addressId } = req.params;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const user = await User.findById(userId);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const addressIndex = user.addresses.findIndex(
    addr => addr._id?.toString() === addressId
  );

  if (addressIndex === -1) {
    return res.status(404).json({ error: 'Address not found' });
  }

  const wasDefault = user.addresses[addressIndex].isDefault;
  
  // Remove the address
  user.addresses.splice(addressIndex, 1);

  // If the deleted address was default and there are other addresses, make the first one default
  if (wasDefault && user.addresses.length > 0) {
    user.addresses[0].isDefault = true;
  }

  await user.save();

  res.json({ message: 'Address deleted successfully' });
}));

// Set an address as default
router.patch('/:addressId/default', asyncHandler(async (req: AuthenticatedRequest, res: any) => {
  const userId = req.user?.id;
  const { addressId } = req.params;

  if (!userId) {
    return res.status(401).json({ error: 'User not authenticated' });
  }

  const user = await User.findById(userId);
  
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const addressIndex = user.addresses.findIndex(
    addr => addr._id?.toString() === addressId
  );

  if (addressIndex === -1) {
    return res.status(404).json({ error: 'Address not found' });
  }

  // Unset all default addresses
  user.addresses.forEach(addr => {
    addr.isDefault = false;
  });

  // Set the selected address as default
  user.addresses[addressIndex].isDefault = true;

  await user.save();

  res.json({
    message: 'Default address updated successfully',
    address: user.addresses[addressIndex]
  });
}));

export default router;
