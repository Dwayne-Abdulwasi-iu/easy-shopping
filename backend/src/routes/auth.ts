import { Router } from 'express';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { User } from '../models/User';
import { asyncHandler } from '../middleware/errorHandler';
import { sendOTPEmail, sendWelcomeEmail, sendPasswordResetEmail } from '../utils/email';
import { validateCountryAccess } from '../utils/country';

const router = Router();

// Store pending registrations (in production, use Redis)
const pendingRegistrations: Map<string, {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  country: string;
  otp: string;
  expiresAt: Date;
}> = new Map();

// Generate 6-digit OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Register new user - Step 1: Send OTP
router.post('/register', asyncHandler(async (req: any, res: any) => {
  const { email, password, confirmPassword, firstName, lastName, phone } = req.body;

  // Validate password confirmation
  if (password !== confirmPassword) {
    return res.status(400).json({
      error: 'Passwords do not match',
      field: 'confirmPassword'
    });
  }

  // Validate password strength
  if (password.length < 8) {
    return res.status(400).json({
      error: 'Password must be at least 8 characters long',
      field: 'password'
    });
  }

  // Auto-detect country from IP address
  const clientIp = req.headers['x-forwarded-for']?.split(',')[0] || req.connection.remoteAddress || req.ip;
  let detectedCountry = 'US'; // Default fallback
  
  try {
    // Use ip-api.com for free IP geolocation (no API key required)
    const geoResponse = await axios.get<{ status: string; countryCode?: string }>(
      `http://ip-api.com/json/${clientIp}?fields=status,countryCode`,
      { timeout: 5000 }
    );
    
    if (geoResponse.data.status === 'success' && geoResponse.data.countryCode) {
      detectedCountry = geoResponse.data.countryCode.toUpperCase();
      console.log(`IP ${clientIp} detected as ${detectedCountry}`);
    }
  } catch (error) {
    console.error('IP geolocation failed:', error);
    // Continue with default country if geolocation fails
  }

  // Validate country access (block African countries)
  if (!validateCountryAccess(detectedCountry)) {
    return res.status(403).json({
      error: 'Service not available in your country. Our platform is currently not available in African countries.',
      blockedRegion: 'Africa',
      detectedCountry: detectedCountry,
      message: 'Please try again from a non-African country or contact support for assistance.'
    });
  }

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return res.status(409).json({ error: 'User already exists with this email' });
  }

  // Generate OTP
  const otp = generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

  // Store pending registration
  pendingRegistrations.set(email.toLowerCase(), {
    email: email.toLowerCase(),
    password,
    firstName,
    lastName,
    phone,
    country: detectedCountry, // Use auto-detected country
    otp,
    expiresAt
  });

  // Send OTP email
  await sendOTPEmail(email, otp, firstName);

  console.log(`OTP for ${email}: ${otp}`); // For development/testing

  res.status(200).json({
    message: 'OTP sent to your email. Please verify to complete registration.',
    email: email,
    requiresVerification: true
  });
}));

// Verify OTP and complete registration
router.post('/verify-otp', asyncHandler(async (req: any, res: any) => {
  const { email, otp } = req.body;
  const emailLower = email.toLowerCase();

  const pendingReg = pendingRegistrations.get(emailLower);

  if (!pendingReg) {
    return res.status(400).json({
      error: 'No pending registration found. Please register again.',
      expired: true
    });
  }

  // Check if OTP expired
  if (new Date() > pendingReg.expiresAt) {
    pendingRegistrations.delete(emailLower);
    return res.status(400).json({
      error: 'OTP has expired. Please register again.',
      expired: true
    });
  }

  // Verify OTP
  if (pendingReg.otp !== otp) {
    return res.status(400).json({
      error: 'Invalid OTP. Please try again.',
      invalid: true
    });
  }

  // Create the user in MongoDB
  const newUser = new User({
    name: `${pendingReg.firstName} ${pendingReg.lastName}`,
    email: pendingReg.email,
    password: pendingReg.password, // Will be hashed by pre-save hook
    country: pendingReg.country,
    role: 'customer',
    status: 'active',
    emailVerified: true,
    isMainAdmin: false
  });

  await newUser.save();

  // Clean up pending registration
  pendingRegistrations.delete(emailLower);

  // Send welcome email (don't await, let it run in background)
  sendWelcomeEmail(pendingReg.email, pendingReg.firstName).catch(err => 
    console.error('Failed to send welcome email:', err)
  );

  res.status(201).json({
    message: 'Email verified successfully! Your account has been created.',
    user: {
      id: newUser._id.toString(),
      email: newUser.email,
      name: newUser.name,
      country: newUser.country,
      role: newUser.role
    }
  });
}));

// Resend OTP
router.post('/resend-otp', asyncHandler(async (req: any, res: any) => {
  const { email } = req.body;
  const emailLower = email.toLowerCase();

  const pendingReg = pendingRegistrations.get(emailLower);

  if (!pendingReg) {
    return res.status(400).json({
      error: 'No pending registration found. Please register again.',
      expired: true
    });
  }

  // Generate new OTP
  const newOtp = generateOTP();
  pendingReg.otp = newOtp;
  pendingReg.expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  // Send new OTP
  await sendOTPEmail(email, newOtp, pendingReg.firstName);

  console.log(`New OTP for ${email}: ${newOtp}`); // For development/testing

  res.status(200).json({
    message: 'New OTP sent to your email.',
    email: email
  });
}));

// Login user
router.post('/login', asyncHandler(async (req: any, res: any) => {
  const { email, password } = req.body;

  console.log('Login attempt:', { email, password: password ? '***' : 'missing' });

  // Find user
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    console.log('User not found:', email);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  // Compare password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    console.log('Password mismatch for user:', email);
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  if (!user.emailVerified) {
    return res.status(401).json({ error: 'Please verify your email' });
  }

  if (user.status !== 'active') {
    return res.status(401).json({ error: 'Account is deactivated' });
  }

  // Generate token
  const accessToken = jwt.sign(
    { userId: user._id.toString(), email: user.email, role: user.role },
    process.env.JWT_SECRET || 'fallback-secret',
    { expiresIn: '24h' }
  );

  res.json({
    message: 'Login successful',
    user: {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      role: user.role,
      country: user.country,
      isMainAdmin: user.isMainAdmin || false,
    },
    token: accessToken
  });
}));

// Get current user
router.get('/me', asyncHandler(async (req: any, res: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
        country: user.country,
      }
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
}));

// Store password reset tokens (in production, use Redis or DB)
const passwordResetTokens: Map<string, {
  userId: string;
  email: string;
  expiresAt: Date;
}> = new Map();

// Forgot Password - Request reset
router.post('/forgot-password', asyncHandler(async (req: any, res: any) => {
  const { email } = req.body;
  
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  const user = await User.findOne({ email: email.toLowerCase() });
  
  // Always return success to prevent email enumeration
  if (!user) {
    return res.status(200).json({ 
      message: 'If an account exists with this email, you will receive a password reset link.' 
    });
  }

  // Generate reset token
  const resetToken = jwt.sign(
    { userId: user._id.toString(), type: 'password-reset' },
    process.env.JWT_SECRET || 'fallback-secret',
    { expiresIn: '1h' }
  );

  // Store token
  passwordResetTokens.set(resetToken, {
    userId: user._id.toString(),
    email: user.email,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000) // 1 hour
  });

  // Send password reset email
  const emailResult = await sendPasswordResetEmail(user.email, resetToken);
  
  if (!emailResult.success) {
    console.error('Failed to send password reset email:', emailResult.error);
  }

  res.status(200).json({ 
    message: 'If an account exists with this email, you will receive a password reset link.' 
  });
}));

// Reset Password - Complete reset
router.post('/reset-password', asyncHandler(async (req: any, res: any) => {
  const { token, password, confirmPassword } = req.body;

  if (!token || !password) {
    return res.status(400).json({ error: 'Token and password are required' });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match' });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters long' });
  }

  // Verify token
  const storedToken = passwordResetTokens.get(token);
  
  if (!storedToken) {
    return res.status(400).json({ error: 'Invalid or expired reset token' });
  }

  if (new Date() > storedToken.expiresAt) {
    passwordResetTokens.delete(token);
    return res.status(400).json({ error: 'Reset token has expired' });
  }

  // Verify JWT token
  try {
    jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret');
  } catch {
    passwordResetTokens.delete(token);
    return res.status(400).json({ error: 'Invalid reset token' });
  }

  // Update password
  const user = await User.findById(storedToken.userId);
  
  if (!user) {
    return res.status(400).json({ error: 'User not found' });
  }

  user.password = password; // Will be hashed by pre-save hook
  await user.save();

  // Clean up token
  passwordResetTokens.delete(token);

  res.status(200).json({ message: 'Password has been reset successfully. You can now log in.' });
}));

export default router;
