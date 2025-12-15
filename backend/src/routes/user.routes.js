/**
 * ChainVerify AI - User Routes
 */

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const userController = require('../controllers/user.controller');
const { requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');

/**
 * @route   GET /api/users/profile
 * @desc    Get current user's profile
 * @access  Private
 */
router.get('/profile', userController.getProfile);

/**
 * @route   PUT /api/users/profile
 * @desc    Update current user's profile
 * @access  Private
 */
router.put('/profile', [
  body('firstName')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('First name cannot exceed 50 characters'),
  body('lastName')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Last name cannot exceed 50 characters'),
  body('organization.name')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Organization name cannot exceed 100 characters'),
  body('walletAddress')
    .optional()
    .matches(/^0x[a-fA-F0-9]{40}$/)
    .withMessage('Invalid wallet address'),
  validate
], userController.updateProfile);

/**
 * @route   POST /api/users/profile/picture
 * @desc    Upload profile picture
 * @access  Private
 */
router.post('/profile/picture',
  upload.single('picture'),
  userController.uploadProfilePicture
);

/**
 * @route   GET /api/users/dashboard
 * @desc    Get user dashboard data
 * @access  Private
 */
router.get('/dashboard', userController.getDashboard);

/**
 * @route   GET /api/users/certificates
 * @desc    Get user's certificates
 * @access  Private
 */
router.get('/certificates', userController.getMyCertificates);

/**
 * @route   PUT /api/users/notifications
 * @desc    Update notification preferences
 * @access  Private
 */
router.put('/notifications', [
  body('email')
    .optional()
    .isBoolean()
    .withMessage('Email must be a boolean'),
  body('certificateIssued')
    .optional()
    .isBoolean()
    .withMessage('certificateIssued must be a boolean'),
  body('certificateVerified')
    .optional()
    .isBoolean()
    .withMessage('certificateVerified must be a boolean'),
  validate
], userController.updateNotifications);

// ============ Admin Routes ============

/**
 * @route   GET /api/users
 * @desc    Get all users (Admin only)
 * @access  Private (Admin)
 */
router.get('/',
  requireRole(['admin']),
  userController.getAllUsers
);

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID (Admin only)
 * @access  Private (Admin)
 */
router.get('/:id',
  requireRole(['admin']),
  [
    param('id')
      .isMongoId()
      .withMessage('Invalid user ID'),
    validate
  ],
  userController.getUserById
);

/**
 * @route   PUT /api/users/:id/verify-issuer
 * @desc    Verify an issuer (Admin only)
 * @access  Private (Admin)
 */
router.put('/:id/verify-issuer',
  requireRole(['admin']),
  [
    param('id')
      .isMongoId()
      .withMessage('Invalid user ID'),
    validate
  ],
  userController.verifyIssuer
);

/**
 * @route   PUT /api/users/:id/deactivate
 * @desc    Deactivate a user (Admin only)
 * @access  Private (Admin)
 */
router.put('/:id/deactivate',
  requireRole(['admin']),
  [
    param('id')
      .isMongoId()
      .withMessage('Invalid user ID'),
    validate
  ],
  userController.deactivateUser
);

/**
 * @route   PUT /api/users/:id/activate
 * @desc    Activate a user (Admin only)
 * @access  Private (Admin)
 */
router.put('/:id/activate',
  requireRole(['admin']),
  [
    param('id')
      .isMongoId()
      .withMessage('Invalid user ID'),
    validate
  ],
  userController.activateUser
);

module.exports = router;
