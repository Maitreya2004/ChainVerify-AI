/**
 * ChainVerify AI - User Model
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic info
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false // Don't include password in queries by default
  },
  
  // Profile
  firstName: {
    type: String,
    required: [true, 'First name is required'],
    trim: true,
    maxlength: 50
  },
  lastName: {
    type: String,
    required: [true, 'Last name is required'],
    trim: true,
    maxlength: 50
  },
  
  // Role-based access
  role: {
    type: String,
    enum: ['user', 'issuer', 'verifier', 'admin'],
    default: 'user'
  },
  
  // Organization (for issuers)
  organization: {
    name: {
      type: String,
      default: null
    },
    type: {
      type: String,
      enum: ['university', 'company', 'government', 'certification_body', 'other', null],
      default: null
    },
    website: {
      type: String,
      default: null
    },
    address: {
      type: String,
      default: null
    }
  },
  
  // Issuer verification (for issuer role)
  issuerStatus: {
    isVerified: {
      type: Boolean,
      default: false
    },
    verifiedAt: {
      type: Date,
      default: null
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  
  // Blockchain wallet
  walletAddress: {
    type: String,
    default: null
  },
  
  // Account status
  isActive: {
    type: Boolean,
    default: true
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    type: String,
    default: null
  },
  emailVerificationExpires: {
    type: Date,
    default: null
  },
  
  // Password reset
  passwordResetToken: {
    type: String,
    default: null
  },
  passwordResetExpires: {
    type: Date,
    default: null
  },
  
  // Two-factor authentication
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String,
    default: null,
    select: false
  },
  
  // Activity tracking
  lastLogin: {
    type: Date,
    default: null
  },
  loginHistory: [{
    timestamp: Date,
    ipAddress: String,
    userAgent: String
  }],
  
  // Statistics
  stats: {
    certificatesIssued: {
      type: Number,
      default: 0
    },
    certificatesReceived: {
      type: Number,
      default: 0
    },
    verificationsPerformed: {
      type: Number,
      default: 0
    }
  },
  
  // Profile picture
  profilePicture: {
    type: String,
    default: null
  },
  
  // Notifications preferences
  notifications: {
    email: {
      type: Boolean,
      default: true
    },
    certificateIssued: {
      type: Boolean,
      default: true
    },
    certificateVerified: {
      type: Boolean,
      default: true
    }
  }
  
}, {
  timestamps: true
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ 'organization.name': 1 });
userSchema.index({ walletAddress: 1 });

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  // Only hash if password is modified
  if (!this.isModified('password')) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Record login
userSchema.methods.recordLogin = function(ipAddress, userAgent) {
  this.lastLogin = new Date();
  this.loginHistory.push({
    timestamp: new Date(),
    ipAddress,
    userAgent
  });
  
  // Keep only last 10 login records
  if (this.loginHistory.length > 10) {
    this.loginHistory = this.loginHistory.slice(-10);
  }
  
  return this.save();
};

// Increment stats
userSchema.methods.incrementStat = function(statName) {
  if (this.stats[statName] !== undefined) {
    this.stats[statName]++;
    return this.save();
  }
  return Promise.resolve(this);
};

// Generate password reset token
userSchema.methods.generatePasswordResetToken = function() {
  const crypto = require('crypto');
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
  
  this.passwordResetExpires = Date.now() + 3600000; // 1 hour
  
  return resetToken;
};

// Check if user is issuer
userSchema.methods.isIssuer = function() {
  return this.role === 'issuer' && this.issuerStatus.isVerified;
};

// Check if user is admin
userSchema.methods.isAdmin = function() {
  return this.role === 'admin';
};

// To JSON transform
userSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    delete ret.password;
    delete ret.twoFactorSecret;
    delete ret.emailVerificationToken;
    delete ret.passwordResetToken;
    return ret;
  }
});

const User = mongoose.model('User', userSchema);

module.exports = User;
