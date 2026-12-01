import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

/**
 * User Schema
 * Supports both Email & Password and Phone Number accounts
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your name'],
      trim: true
    },
    email: {
      type: String,
      unique: true,
      sparse: true, // Allows null/empty if registering via phone number
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      unique: true,
      sparse: true, // Allows null/empty if registering via email
      trim: true
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters long'],
      // select: false means this field won't be returned by default in queries
      select: false
    },
    role: {
      type: String,
      enum: ['customer', 'baker', 'admin'],
      default: 'customer'
    },
    walletBalance: {
      type: Number,
      default: () => Number(process.env.DEFAULT_WALLET_BALANCE ?? 10000),
      min: [0, 'Wallet balance cannot be negative']
    },
    // Saved default doorstep delivery address (optional until set in Profile)
    defaultAddress: {
      street: { type: String, trim: true, default: '' },
      apartment: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' },
      contactPhone: { type: String, trim: true, default: '' }
    },
    // Optional kitchen details for baker staff accounts
    bakerProfile: {
      specialty: { type: String, trim: true, default: '' },
      shift: { type: String, trim: true, default: '03:00 AM - 11:00 AM' },
      station: { type: String, trim: true, default: '' },
      experienceYears: { type: Number, min: 0, default: 0 },
      employeeCode: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, default: '' }
    },
    // OTP storage for phone number login
    otp: {
      code: String,
      expiresAt: Date
    }
  },
  {
    timestamps: true
  }
);

/**
 * Mongoose Pre-Save Hook (Middleware)
 * Automatically hashes the password before saving to MongoDB
 */
userSchema.pre('save', async function () {
  // Only hash the password if it was modified (or is newly created)
  if (!this.isModified('password') || !this.password) {
    return;
  }

  // Generate a salt with cost factor 10, then hash the password
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

/**
 * Helper Method on User document to verify passwords
 */
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;