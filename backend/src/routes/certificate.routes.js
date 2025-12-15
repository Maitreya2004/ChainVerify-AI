/**
 * ChainVerify AI - Certificate Routes
 */

const express = require('express');
const router = express.Router();
const { body, param, query } = require('express-validator');
const certificateController = require('../controllers/certificate.controller');
const { authenticateToken, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');

/**
 * @route   POST /api/certificates/upload
 * @desc    Upload and analyze a new certificate
 * @access  Private (Issuers)
 */
router.post('/upload',
  authenticateToken,
  requireRole(['issuer', 'admin']),
  upload.single('certificate'),
  [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Title is required')
      .isLength({ max: 200 })
      .withMessage('Title cannot exceed 200 characters'),
    body('description')
      .optional()
      .isLength({ max: 1000 })
      .withMessage('Description cannot exceed 1000 characters'),
    body('certificateType')
      .optional()
      .isIn(['ACADEMIC', 'PROFESSIONAL', 'IDENTITY', 'LICENSE', 'EXPERIENCE', 'OTHER'])
      .withMessage('Invalid certificate type'),
    body('holderEmail')
      .optional()
      .isEmail()
      .withMessage('Invalid holder email'),
    body('expiresAt')
      .optional()
      .isISO8601()
      .withMessage('Invalid expiration date'),
    validate
  ],
  certificateController.uploadCertificate
);

/**
 * @route   GET /api/certificates
 * @desc    Get all certificates (with filtering)
 * @access  Private
 */
router.get('/',
  authenticateToken,
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limit must be between 1 and 100'),
    query('status')
      .optional()
      .isIn(['pending', 'verified', 'rejected', 'revoked'])
      .withMessage('Invalid status'),
    query('type')
      .optional()
      .isIn(['ACADEMIC', 'PROFESSIONAL', 'IDENTITY', 'LICENSE', 'EXPERIENCE', 'OTHER'])
      .withMessage('Invalid type'),
    validate
  ],
  certificateController.getCertificates
);

/**
 * @route   GET /api/certificates/:id
 * @desc    Get certificate by ID
 * @access  Private
 */
router.get('/:id',
  authenticateToken,
  [
    param('id')
      .notEmpty()
      .withMessage('Certificate ID is required'),
    validate
  ],
  certificateController.getCertificateById
);

/**
 * @route   POST /api/certificates/:id/submit-blockchain
 * @desc    Submit certificate to blockchain
 * @access  Private (Issuers)
 */
router.post('/:id/submit-blockchain',
  authenticateToken,
  requireRole(['issuer', 'admin']),
  [
    param('id')
      .notEmpty()
      .withMessage('Certificate ID is required'),
    validate
  ],
  certificateController.submitToBlockchain
);

/**
 * @route   POST /api/certificates/:id/revoke
 * @desc    Revoke a certificate
 * @access  Private (Issuers, Admins)
 */
router.post('/:id/revoke',
  authenticateToken,
  requireRole(['issuer', 'admin']),
  [
    param('id')
      .notEmpty()
      .withMessage('Certificate ID is required'),
    body('reason')
      .trim()
      .notEmpty()
      .withMessage('Revocation reason is required'),
    validate
  ],
  certificateController.revokeCertificate
);

/**
 * @route   GET /api/certificates/:id/qr
 * @desc    Get QR code for certificate
 * @access  Private
 */
router.get('/:id/qr',
  authenticateToken,
  [
    param('id')
      .notEmpty()
      .withMessage('Certificate ID is required'),
    validate
  ],
  certificateController.getQRCode
);

/**
 * @route   POST /api/certificates/:id/analyze
 * @desc    Re-run AI analysis on certificate
 * @access  Private (Issuers, Admins)
 */
router.post('/:id/analyze',
  authenticateToken,
  requireRole(['issuer', 'admin']),
  [
    param('id')
      .notEmpty()
      .withMessage('Certificate ID is required'),
    validate
  ],
  certificateController.analyzeeCertificate
);

/**
 * @route   GET /api/certificates/user/:userId
 * @desc    Get certificates by user ID
 * @access  Private
 */
router.get('/user/:userId',
  authenticateToken,
  [
    param('userId')
      .notEmpty()
      .withMessage('User ID is required'),
    validate
  ],
  certificateController.getCertificatesByUser
);

/**
 * @route   DELETE /api/certificates/:id
 * @desc    Delete a certificate
 * @access  Private (Admins)
 */
router.delete('/:id',
  authenticateToken,
  requireRole(['admin']),
  [
    param('id')
      .notEmpty()
      .withMessage('Certificate ID is required'),
    validate
  ],
  certificateController.deleteCertificate
);

module.exports = router;
