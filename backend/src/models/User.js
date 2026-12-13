import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    pseudonym: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      minlength: 3,
      maxlength: 32,
    },
    fullName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['patient', 'doctor', 'admin'],
      default: 'patient',
      index: true,
    },
    // Email 2FA verification (Brevo)
    isVerified: {
      type: Boolean,
      default: false,
    },
    // Doctor credential verification (Admin approval adds verified doctor mark)
    isDoctorVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    doctorVerificationStatus: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none',
      index: true,
    },
    specialization: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    licenseNumber: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: 600,
    },
    sessionFee: {
      type: Number,
      default: 25,
      min: 0,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    isSuspended: {
      type: Boolean,
      default: false,
    },
    twoFactorEnabled: {
      type: Boolean,
      default: true,
    },
    trustedDevices: [
      {
        deviceHash: { type: String, required: true },
        label: { type: String, default: 'Browser Device' },
        lastUsedAt: { type: Date, default: Date.now },
      },
    ],
    otpHash: {
      type: String,
      default: null,
    },
    otpExpiresAt: {
      type: Date,
      default: null,
    },
    otpPurpose: {
      type: String,
      enum: ['register', 'login', 'admin-login', null],
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
