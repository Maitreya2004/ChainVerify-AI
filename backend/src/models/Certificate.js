/**
 * ChainVerify AI - Certificate Model
 */

const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  // Certificate identification
  certificateId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // Certificate hash (SHA-256)
  hash: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // Blockchain reference
  blockchainTxHash: {
    type: String,
    default: null
  },
  blockchainCertId: {
    type: String,
    default: null
  },
  
  // User references
  issuerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  holderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  holderEmail: {
    type: String,
    default: null
  },
  
  // Certificate metadata
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    default: '',
    maxlength: 1000
  },
  certificateType: {
    type: String,
    enum: ['ACADEMIC', 'PROFESSIONAL', 'IDENTITY', 'LICENSE', 'EXPERIENCE', 'OTHER'],
    default: 'OTHER'
  },
  
  // Extracted data (from OCR)
  extractedData: {
    holderName: String,
    issuerName: String,
    issueDate: String,
    expiryDate: String,
    certificateNumber: String,
    grade: String,
    course: String,
    additionalInfo: mongoose.Schema.Types.Mixed
  },
  
  // File information
  fileUrl: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileType: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  
  // AI Analysis results
  aiAnalysis: {
    isAuthentic: {
      type: Boolean,
      default: null
    },
    confidenceScore: {
      type: Number,
      default: null
    },
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical', null],
      default: null
    },
    analysisDate: {
      type: Date,
      default: null
    },
    details: mongoose.Schema.Types.Mixed
  },
  
  // Verification QR code
  qrCode: {
    type: String,
    default: null
  },
  verificationUrl: {
    type: String,
    default: null
  },
  
  // Status
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected', 'revoked'],
    default: 'pending'
  },
  
  // Blockchain status
  blockchainStatus: {
    type: String,
    enum: ['pending', 'submitted', 'confirmed', 'failed'],
    default: 'pending'
  },
  
  // Expiration
  expiresAt: {
    type: Date,
    default: null
  },
  
  // Revocation
  isRevoked: {
    type: Boolean,
    default: false
  },
  revokedAt: {
    type: Date,
    default: null
  },
  revokedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  revocationReason: {
    type: String,
    default: null
  },
  
  // Verification history
  verificationHistory: [{
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    verifiedAt: {
      type: Date,
      default: Date.now
    },
    result: {
      type: Boolean
    },
    ipAddress: String,
    userAgent: String
  }],
  
  // Metadata
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
  
}, {
  timestamps: true
});

// Indexes for efficient querying
certificateSchema.index({ issuerId: 1, createdAt: -1 });
certificateSchema.index({ holderId: 1, createdAt: -1 });
certificateSchema.index({ status: 1 });
certificateSchema.index({ certificateType: 1 });
certificateSchema.index({ 'aiAnalysis.isAuthentic': 1 });

// Virtual for verification count
certificateSchema.virtual('verificationCount').get(function() {
  return this.verificationHistory ? this.verificationHistory.length : 0;
});

// Pre-save middleware
certificateSchema.pre('save', function(next) {
  // Generate verification URL if not exists
  if (!this.verificationUrl) {
    this.verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify/${this.certificateId}`;
  }
  next();
});

// Methods
certificateSchema.methods.addVerification = function(userId, result, ipAddress, userAgent) {
  this.verificationHistory.push({
    verifiedBy: userId,
    result,
    ipAddress,
    userAgent
  });
  return this.save();
};

certificateSchema.methods.revoke = function(userId, reason) {
  this.isRevoked = true;
  this.revokedAt = new Date();
  this.revokedBy = userId;
  this.revocationReason = reason;
  this.status = 'revoked';
  return this.save();
};

// Static methods
certificateSchema.statics.findByHash = function(hash) {
  return this.findOne({ hash });
};

certificateSchema.statics.findByCertificateId = function(certificateId) {
  return this.findOne({ certificateId });
};

certificateSchema.statics.findByIssuer = function(issuerId) {
  return this.find({ issuerId }).sort({ createdAt: -1 });
};

certificateSchema.statics.findByHolder = function(holderId) {
  return this.find({ holderId }).sort({ createdAt: -1 });
};

const Certificate = mongoose.model('Certificate', certificateSchema);

module.exports = Certificate;
