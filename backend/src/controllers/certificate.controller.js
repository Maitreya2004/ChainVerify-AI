/**
 * ChainVerify AI - Certificate Controller
 */

const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs').promises;
const { Certificate, User } = require('../models');
const aiService = require('../services/ai.service');
const blockchainService = require('../services/blockchain.service');
const hashService = require('../services/hash.service');

/**
 * Upload and analyze a new certificate
 */
exports.uploadCertificate = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const { title, description, certificateType, holderEmail, expiresAt } = req.body;

    // Generate unique certificate ID
    const certificateId = uuidv4();

    // Generate hash of the certificate file
    const hash = await hashService.generateFileHash(req.file.path);

    // Check if certificate with same hash already exists
    const existingCert = await Certificate.findByHash(hash);
    if (existingCert) {
      // Clean up uploaded file
      await fs.unlink(req.file.path);
      
      return res.status(400).json({
        success: false,
        error: 'A certificate with this content already exists',
        certificateId: existingCert.certificateId
      });
    }

    // Perform AI analysis
    let aiAnalysis = null;
    try {
      aiAnalysis = await aiService.analyzeCertificate(req.file.path);
    } catch (aiError) {
      console.error('AI analysis failed:', aiError);
      // Continue without AI analysis
    }

    // Generate verification URL
    const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify/${certificateId}`;

    // Generate QR code
    const qrCode = await QRCode.toDataURL(verificationUrl);

    // Find holder by email if provided
    let holderId = null;
    if (holderEmail) {
      const holder = await User.findOne({ email: holderEmail.toLowerCase() });
      if (holder) {
        holderId = holder._id;
      }
    }

    // Create certificate record
    const certificate = new Certificate({
      certificateId,
      hash,
      issuerId: req.user._id,
      holderId,
      holderEmail,
      title,
      description,
      certificateType: certificateType || 'OTHER',
      fileUrl: `/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      aiAnalysis: aiAnalysis ? {
        isAuthentic: aiAnalysis.result?.isAuthentic,
        confidenceScore: aiAnalysis.result?.confidenceScore,
        riskLevel: aiAnalysis.result?.overallRisk,
        analysisDate: new Date(),
        details: aiAnalysis.result?.analysis
      } : null,
      qrCode,
      verificationUrl,
      expiresAt: expiresAt || null,
      status: aiAnalysis?.result?.isAuthentic ? 'verified' : 'pending'
    });

    await certificate.save();

    // Update issuer stats
    await req.user.incrementStat('certificatesIssued');

    // Update holder stats if exists
    if (holderId) {
      await User.findByIdAndUpdate(holderId, {
        $inc: { 'stats.certificatesReceived': 1 }
      });
    }

    res.status(201).json({
      success: true,
      message: 'Certificate uploaded successfully',
      data: {
        certificateId: certificate.certificateId,
        hash: certificate.hash,
        title: certificate.title,
        status: certificate.status,
        aiAnalysis: certificate.aiAnalysis,
        qrCode: certificate.qrCode,
        verificationUrl: certificate.verificationUrl
      }
    });

  } catch (error) {
    // Clean up uploaded file on error
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Failed to delete file:', unlinkError);
      }
    }
    next(error);
  }
};

/**
 * Get all certificates with filtering
 */
exports.getCertificates = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, type, search } = req.query;

    // Build query based on user role
    let query = {};

    if (req.user.role === 'issuer') {
      query.issuerId = req.user._id;
    } else if (req.user.role === 'user') {
      query.$or = [
        { holderId: req.user._id },
        { holderEmail: req.user.email }
      ];
    }
    // Admin can see all

    // Apply filters
    if (status) {
      query.status = status;
    }
    if (type) {
      query.certificateType = type;
    }
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { certificateId: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [certificates, total] = await Promise.all([
      Certificate.find(query)
        .populate('issuerId', 'firstName lastName email organization')
        .populate('holderId', 'firstName lastName email')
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
 * Get certificate by ID
 */
exports.getCertificateById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const certificate = await Certificate.findOne({ certificateId: id })
      .populate('issuerId', 'firstName lastName email organization')
      .populate('holderId', 'firstName lastName email');

    if (!certificate) {
      return res.status(404).json({
        success: false,
        error: 'Certificate not found'
      });
    }

    // Check access permissions
    const hasAccess = 
      req.user.role === 'admin' ||
      certificate.issuerId._id.equals(req.user._id) ||
      (certificate.holderId && certificate.holderId._id.equals(req.user._id)) ||
      certificate.holderEmail === req.user.email;

    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { certificate }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Submit certificate to blockchain
 */
exports.submitToBlockchain = async (req, res, next) => {
  try {
    const { id } = req.params;

    const certificate = await Certificate.findOne({ certificateId: id });

    if (!certificate) {
      return res.status(404).json({
        success: false,
        error: 'Certificate not found'
      });
    }

    // Check if already on blockchain
    if (certificate.blockchainStatus === 'confirmed') {
      return res.status(400).json({
        success: false,
        error: 'Certificate already on blockchain'
      });
    }

    // Check ownership
    if (!certificate.issuerId.equals(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to submit this certificate'
      });
    }

    // Submit to blockchain
    certificate.blockchainStatus = 'submitted';
    await certificate.save();

    try {
      const txResult = await blockchainService.submitCertificate(
        certificate.hash,
        certificate.holderId?.toString() || '0x0000000000000000000000000000000000000000',
        certificate.certificateType
      );

      certificate.blockchainTxHash = txResult.transactionHash;
      certificate.blockchainCertId = txResult.certificateId;
      certificate.blockchainStatus = 'confirmed';
      certificate.status = 'verified';
      await certificate.save();

      res.json({
        success: true,
        message: 'Certificate submitted to blockchain successfully',
        data: {
          transactionHash: txResult.transactionHash,
          blockchainCertId: txResult.certificateId
        }
      });

    } catch (blockchainError) {
      certificate.blockchainStatus = 'failed';
      await certificate.save();

      return res.status(500).json({
        success: false,
        error: 'Failed to submit to blockchain',
        details: blockchainError.message
      });
    }

  } catch (error) {
    next(error);
  }
};

/**
 * Revoke a certificate
 */
exports.revokeCertificate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const certificate = await Certificate.findOne({ certificateId: id });

    if (!certificate) {
      return res.status(404).json({
        success: false,
        error: 'Certificate not found'
      });
    }

    // Check authorization
    if (!certificate.issuerId.equals(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to revoke this certificate'
      });
    }

    // Check if already revoked
    if (certificate.isRevoked) {
      return res.status(400).json({
        success: false,
        error: 'Certificate is already revoked'
      });
    }

    // Revoke on blockchain if applicable
    if (certificate.blockchainCertId) {
      try {
        await blockchainService.revokeCertificate(certificate.blockchainCertId);
      } catch (blockchainError) {
        console.error('Blockchain revocation failed:', blockchainError);
        // Continue with local revocation
      }
    }

    // Revoke certificate
    await certificate.revoke(req.user._id, reason);

    res.json({
      success: true,
      message: 'Certificate revoked successfully',
      data: {
        certificateId: certificate.certificateId,
        revokedAt: certificate.revokedAt
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get QR code for certificate
 */
exports.getQRCode = async (req, res, next) => {
  try {
    const { id } = req.params;

    const certificate = await Certificate.findOne({ certificateId: id });

    if (!certificate) {
      return res.status(404).json({
        success: false,
        error: 'Certificate not found'
      });
    }

    // Generate fresh QR code if not exists
    if (!certificate.qrCode) {
      certificate.qrCode = await QRCode.toDataURL(certificate.verificationUrl);
      await certificate.save();
    }

    res.json({
      success: true,
      data: {
        qrCode: certificate.qrCode,
        verificationUrl: certificate.verificationUrl
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Re-run AI analysis on certificate
 */
exports.analyzeeCertificate = async (req, res, next) => {
  try {
    const { id } = req.params;

    const certificate = await Certificate.findOne({ certificateId: id });

    if (!certificate) {
      return res.status(404).json({
        success: false,
        error: 'Certificate not found'
      });
    }

    // Get file path
    const filePath = path.join(__dirname, '../../', certificate.fileUrl);

    // Run AI analysis
    const aiAnalysis = await aiService.analyzeCertificate(filePath);

    // Update certificate
    certificate.aiAnalysis = {
      isAuthentic: aiAnalysis.result?.isAuthentic,
      confidenceScore: aiAnalysis.result?.confidenceScore,
      riskLevel: aiAnalysis.result?.overallRisk,
      analysisDate: new Date(),
      details: aiAnalysis.result?.analysis
    };
    
    if (aiAnalysis.result?.isAuthentic && certificate.status === 'pending') {
      certificate.status = 'verified';
    }

    await certificate.save();

    res.json({
      success: true,
      message: 'Analysis completed',
      data: {
        aiAnalysis: certificate.aiAnalysis
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get certificates by user
 */
exports.getCertificatesByUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    // Check access
    if (req.user._id.toString() !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    const certificates = await Certificate.find({
      $or: [
        { issuerId: userId },
        { holderId: userId }
      ]
    })
    .populate('issuerId', 'firstName lastName email organization')
    .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: { certificates }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Delete a certificate (Admin only)
 */
exports.deleteCertificate = async (req, res, next) => {
  try {
    const { id } = req.params;

    const certificate = await Certificate.findOne({ certificateId: id });

    if (!certificate) {
      return res.status(404).json({
        success: false,
        error: 'Certificate not found'
      });
    }

    // Delete file
    try {
      const filePath = path.join(__dirname, '../../', certificate.fileUrl);
      await fs.unlink(filePath);
    } catch (unlinkError) {
      console.error('Failed to delete file:', unlinkError);
    }

    // Delete certificate record
    await Certificate.deleteOne({ certificateId: id });

    res.json({
      success: true,
      message: 'Certificate deleted successfully'
    });

  } catch (error) {
    next(error);
  }
};
