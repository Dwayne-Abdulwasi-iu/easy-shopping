import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    country: string;
  };
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;

    const user = await User.findById(decoded.userId);

    if (!user || user.status !== 'active') {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      country: user.country
    };
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

export const requireRole = (roles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
};

export const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  next();
};

// Alias for requireAdmin
export const isAdmin = requireAdmin;

export const requireCountryAccess = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  // Admin users bypass country restrictions
  if (req.user.role === 'admin') {
    return next();
  }

  const allowedCountries = process.env.ALLOWED_COUNTRIES?.split(',') || [];

  if (!allowedCountries.includes(req.user.country)) {
    return res.status(403).json({
      error: 'Service not available in your country',
      country: req.user.country
    });
  }

  next();
};

// Optional authentication - doesn't fail if no token, just sets req.user if valid token provided
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    // No token provided, continue without authentication
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
    
    // For optional auth, use decoded token data - matches JWT payload from auth.ts
    // JWT contains: userId, email, role (no country - that comes from DB in authenticateToken)
    if (decoded.userId) {
      req.user = {
        id: decoded.userId,
        email: decoded.email || '',
        role: decoded.role || 'user',
        country: '' // Country not stored in JWT, but not needed for cart/wishlist
      };
    }
  } catch (error) {
    // Invalid token - just continue without setting user
  }

  next();
};
