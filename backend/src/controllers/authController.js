import User from '../models/User.js';
import WalletTransaction from '../models/WalletTransaction.js';
import { generateToken } from '../utils/generateToken.js';
import {
  DEFAULT_DEV_WALLET_BALANCE,
  ensureUserWalletInitialized
} from '../services/walletService.js';

/**
 * Helper: Build a sanitized user response payload (never leaks password)
 */
const formatUserPayload = (user, token = null) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  ...(user.role === 'customer'
    ? {
        walletBalance:
          typeof user.walletBalance === 'number' ? user.walletBalance : DEFAULT_DEV_WALLET_BALANCE
      }
    : {}),
  defaultAddress: user.defaultAddress || {
    street: '',
    apartment: '',
    city: '',
    postalCode: '',
    contactPhone: ''
  },
  ...(user.role === 'baker' && user.bakerProfile ? { bakerProfile: user.bakerProfile } : {}),
  createdAt: user.createdAt,
  ...(token ? { token } : {})
});

/**
 * @desc   Register a new customer (starts with default ₹10,000 dev wallet balance)
 * @route  POST /api/auth/register
 * @access Public
 */
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !password || (!email && !phone)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, password, and either an email or phone number'
      });
    }

    if (email) {
      const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email already exists'
        });
      }
    }

    if (phone) {
      const existingPhone = await User.findOne({ phone: phone.trim() });
      if (existingPhone) {
        return res.status(400).json({
          success: false,
          message: 'An account with this phone number already exists'
        });
      }
    }

    const user = await User.create({
      name,
      email: email || undefined,
      phone: phone || undefined,
      password,
      walletBalance: DEFAULT_DEV_WALLET_BALANCE
    });

    await WalletTransaction.create({
      user: user._id,
      type: 'credit',
      amount: DEFAULT_DEV_WALLET_BALANCE,
      balanceAfter: user.walletBalance,
      reason: 'initial_dev_grant',
      description: 'Welcome development wallet balance'
    });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: formatUserPayload(user, token)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: error.message
    });
  }
};

/**
 * @desc   Authenticate user & get token
 * @route  POST /api/auth/login
 * @access Public
 */
export const loginUser = async (req, res) => {
  try {
    const { email, phone, password } = req.body;

    if ((!email && !phone) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email/phone and password'
      });
    }

    const query = email ? { email: email.toLowerCase().trim() } : { phone: phone.trim() };
    const user = await User.findOne(query).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const initializedUser = (await ensureUserWalletInitialized(user._id)) || user;
    const token = generateToken(initializedUser._id, initializedUser.role);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: formatUserPayload(initializedUser, token)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

/**
 * @desc   Get current logged-in user profile
 * @route  GET /api/auth/me
 * @access Private (Protected)
 */
export const getMe = async (req, res) => {
  const initializedUser = (await ensureUserWalletInitialized(req.user._id)) || req.user;
  res.status(200).json({
    success: true,
    data: formatUserPayload(initializedUser)
  });
};

/**
 * @desc   Update current logged-in user's profile details
 * @route  PATCH /api/auth/me
 * @access Private (Protected)
 */
export const updateMe = async (req, res) => {
  try {
    const { name, email, phone, password, defaultAddress } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User account not found'
      });
    }

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Name cannot be empty'
        });
      }
      user.name = name.trim();
    }

    if (email !== undefined && email.trim() !== (user.email || '')) {
      const normalizedEmail = email.toLowerCase().trim();
      if (normalizedEmail) {
        const duplicateEmail = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: user._id }
        });
        if (duplicateEmail) {
          return res.status(400).json({
            success: false,
            message: 'Another account is already using this email address'
          });
        }
        user.email = normalizedEmail;
      }
    }

    if (phone !== undefined && phone.trim() !== (user.phone || '')) {
      const trimmedPhone = phone.trim();
      if (trimmedPhone) {
        const duplicatePhone = await User.findOne({
          phone: trimmedPhone,
          _id: { $ne: user._id }
        });
        if (duplicatePhone) {
          return res.status(400).json({
            success: false,
            message: 'Another account is already using this phone number'
          });
        }
        user.phone = trimmedPhone;
      } else {
        user.phone = undefined;
      }
    }

    if (password && password.trim()) {
      if (password.trim().length < 6) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 6 characters long'
        });
      }
      user.password = password.trim();
    }

    if (defaultAddress && typeof defaultAddress === 'object') {
      user.defaultAddress = {
        street: (defaultAddress.street ?? user.defaultAddress?.street ?? '').trim(),
        apartment: (defaultAddress.apartment ?? user.defaultAddress?.apartment ?? '').trim(),
        city: (defaultAddress.city ?? user.defaultAddress?.city ?? '').trim(),
        postalCode: (defaultAddress.postalCode ?? user.defaultAddress?.postalCode ?? '').trim(),
        contactPhone: (defaultAddress.contactPhone ?? user.defaultAddress?.contactPhone ?? '').trim()
      };
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: formatUserPayload(user)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: error.message
    });
  }
};
