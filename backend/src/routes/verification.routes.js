/**
 * ChainVerify AI - Verification Routes
 */

const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const verificationController = require('../controllers/verification.controller');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');

/**
 * @route   POST /api/verify/certificate
 * @desc    Verify a certificate by uploading it
 * @access  Public (optional auth for logging)
 */
router.post('/certificate',
  optionalAuth,
  upload.single('certificate'),
  verificationController.verifyCertificate
);

/**
 * @route   POST /api/verify/hash
 * @desc    Verify a certificate by its hash
 * @access  Public
 */
router.post('/hash',
  optionalAuth,
  [
    body('hash')
      .notEmpty()
      .withMessage('Certificate hash is required')
      .matches(/^(0x)?[a-fA-F0-9]{64}$/)
      .withMessage('Invalid hash format'),
    validate
  ],
  verificationController.verifyByHash
);

/**
 * @route   GET /api/verify/:certificateId
 * @desc    Verify a certificate by its ID
 * @access  Public
 */
router.get('/:certificateId',
  optionalAuth,
  [
    param('certificateId')
      .notEmpty()
      .withMessage('Certificate ID is required'),
    validate
  ],
  verificationController.verifyById
);

/**
 * @route   POST /api/verify/blockchain/:hash
 * @desc    Verify directly on blockchain
 * @access  Public
 */
router.post('/blockchain/:hash',
  [
    param('hash')
      .notEmpty()
      .withMessage('Hash is required')
      .matches(/^(0x)?[a-fA-F0-9]{64}$/)
      .withMessage('Invalid hash format'),
    validate
  ],
  verificationController.verifyOnBlockchain
);

/**
 * @route   POST /api/verify/qr
 * @desc    Verify by QR code data
 * @access  Public
 */
router.post('/qr',
  optionalAuth,
  [
    body('qrData')
      .notEmpty()
      .withMessage('QR code data is required'),
    validate
  ],
  verificationController.verifyByQR
);

/**
 * @route   GET /api/verify/stats/summary
 * @desc    Get verification statistics
 * @access  Private (Admin)
 */
router.get('/stats/summary',
  authenticateToken,
  verificationController.getVerificationStats
);

module.exports = router;
