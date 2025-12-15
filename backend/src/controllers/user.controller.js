/**
 * ChainVerify AI - User Controller
 */

const { User, Certificate } = require('../models');
const path = require('path');
const fs = require('fs').promises;

/**
 * Get user profile
 */
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      data: { user }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Update user profile
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const allowedUpdates = [
      'firstName', 'lastName', 'organization', 'walletAddress'
    ];

    const updates = {};
    for (const key of allowedUpdates) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Upload profile picture
 */
exports.uploadProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    // Delete old profile picture if exists
    if (req.user.profilePicture) {
      try {
        const oldPath = path.join(__dirname, '../../', req.user.profilePicture);
        await fs.unlink(oldPath);
      } catch (error) {
        console.error('Failed to delete old profile picture:', error);
      }
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { profilePicture: `/uploads/${req.file.filename}` },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Profile picture updated',
      data: {
        profilePicture: user.profilePicture
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get user dashboard data
 */
exports.getDashboard = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Get user with stats
    const user = await User.findById(userId);

    // Get recent certificates
    let certificatesQuery = {};
    if (req.user.role === 'issuer') {
      certificatesQuery.issuerId = userId;
    } else {
      certificatesQuery.$or = [
        { holderId: userId },
        { holderEmail: req.user.email }
      ];
    }

    const [recentCertificates, certificateStats] = await Promise.all([
      Certificate.find(certificatesQuery)
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('issuerId', 'firstName lastName organization'),
      
      Certificate.aggregate([
        { $match: certificatesQuery },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            verified: { $sum: { $cond: [{ $eq: ['$status', 'verified'] }, 1, 0] } },
            pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            revoked: { $sum: { $cond: ['$isRevoked', 1, 0] } },
            onBlockchain: { $sum: { $cond: [{ $eq: ['$blockchainStatus', 'confirmed'] }, 1, 0] } }
          }
        }
      ])
    ]);

    // Get recent verifications (for issuers)
    let recentVerifications = [];
    if (req.user.role === 'issuer') {
      const issuedCertificates = await Certificate.find({ issuerId: userId })
        .select('certificateId title verificationHistory')
        .sort({ 'verificationHistory.verifiedAt': -1 })
        .limit(10);

      recentVerifications = issuedCertificates
        .flatMap(cert => 
          cert.verificationHistory.map(v => ({
            certificateId: cert.certificateId,
            title: cert.title,
            ...v.toObject()
          }))
        )
        .sort((a, b) => new Date(b.verifiedAt) - new Date(a.verifiedAt))
        .slice(0, 5);
    }

    res.json({
      success: true,
      data: {
        user: {
          fullName: user.fullName,
          role: user.role,
          organization: user.organization,
          stats: user.stats
        },
        certificates: {
          recent: recentCertificates,
          stats: certificateStats[0] || {
            total: 0,
            verified: 0,
            pending: 0,
            revoked: 0,
            onBlockchain: 0
          }
        },
        recentVerifications
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get user's certificates
 */
exports.getMyCertificates = async (req, res, next) => {
  try {
    const { type, status, page = 1, limit = 10 } = req.query;

    let query = {};

    if (req.user.role === 'issuer') {
      query.issuerId = req.user._id;
    } else {
      query.$or = [
        { holderId: req.user._id },
        { holderEmail: req.user.email }
      ];
    }

    if (type) query.certificateType = type;
    if (status) query.status = status;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [certificates, total] = await Promise.all([
      Certificate.find(query)
        .populate('issuerId', 'firstName lastName organization')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Certificate.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        certificates,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Update notification preferences
 */
exports.updateNotifications = async (req, res, next) => {
  try {
    const { email, certificateIssued, certificateVerified } = req.body;

    const updates = {};
    if (email !== undefined) updates['notifications.email'] = email;
    if (certificateIssued !== undefined) updates['notifications.certificateIssued'] = certificateIssued;
    if (certificateVerified !== undefined) updates['notifications.certificateVerified'] = certificateVerified;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Notification preferences updated',
      data: {
        notifications: user.notifications
      }
    });

  } catch (error) {
    next(error);
  }
};

// ============ Admin Functions ============

/**
 * Get all users (Admin)
 */
exports.getAllUsers = async (req, res, next) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;

    let query = {};

    if (role) query.role = role;
    if (search) {
      query.$or = [
        { email: { $regex: search, $options: 'i' } },
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [users, total] = await Promise.all([
      User.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get user by ID (Admin)
 */
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Get user's certificates count
    const certificatesCount = await Certificate.countDocuments({
      $or: [
        { issuerId: user._id },
        { holderId: user._id }
      ]
    });

    res.json({
      success: true,
      data: {
        user,
        certificatesCount
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Verify an issuer (Admin)
 */
exports.verifyIssuer = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    if (user.role !== 'issuer') {
      return res.status(400).json({
        success: false,
        error: 'User is not an issuer'
      });
    }

    user.issuerStatus.isVerified = true;
    user.issuerStatus.verifiedAt = new Date();
    user.issuerStatus.verifiedBy = req.user._id;
    await user.save();

    res.json({
      success: true,
      message: 'Issuer verified successfully',
      data: { user }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Deactivate a user (Admin)
 */
exports.deactivateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Prevent self-deactivation
    if (user._id.equals(req.user._id)) {
      return res.status(400).json({
        success: false,
        error: 'Cannot deactivate your own account'
      });
    }

    user.isActive = false;
    await user.save();

    res.json({
      success: true,
      message: 'User deactivated successfully'
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Activate a user (Admin)
 */
exports.activateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: true },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'User activated successfully',
      data: { user }
    });

  } catch (error) {
    next(error);
  }
};
