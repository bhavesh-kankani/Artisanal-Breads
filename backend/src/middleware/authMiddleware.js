import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * Protect middleware: Verifies JWT and attaches logged-in user to req.user
 * Handles Authentication ("Who are you?")
 */
export const protect = async (req, res, next) => {
  let token;

  // 1. Check if Authorization header exists and starts with "Bearer"
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // 2. Extract token from header ("Bearer <token>")
      token = req.headers.authorization.split(' ')[1];

      // 3. Verify token with secret key
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // 4. Find user by ID from token payload and attach to req.user (excluding password)
      req.user = await User.findById(decoded.id);

      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'User belonging to this token no longer exists'
        });
      }

      // 5. Success: Pass control to the next function/controller
      return next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized: Invalid or expired token'
      });
    }
  }

  // If no token was found in the header
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Not authorized: No token provided'
    });
  }
};

/**
 * Authorize middleware: Checks if logged-in user has the required role
 * Handles Authorization ("Are you permitted to perform this action?")
 * Example: authorize('baker', 'admin')
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Role '${req.user?.role || 'guest'}' is not authorized to access this route`
      });
    }
    next();
  };
};
