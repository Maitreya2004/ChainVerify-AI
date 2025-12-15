/**
 * ChainVerify AI - Verification Controller
 */

const { Certificate } = require('../models');
const aiService = require('../services/ai.service');
const blockchainService = require('../services/blockchain.service');
const hashService = require('../services/hash.service');
const fs = require('fs').promises;

/**
 * Verify a certificate by uploading it
 */
exports.verifyCertificate = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    // Generate hash of uploaded file
    const hash = await hashService.generateFileHash(req.file.path);

    // Look up certificate by hash
    const certificate = await Certificate.findByHash(hash)
      .populate('issuerId', 'firstName lastName email organization issuerStatus');

    // Clean up uploaded file
    await fs.unlink(req.file.path);

    if (!certificate) {
      // Certificate not found in database
      // Could still run AI analysis to check for tampering
      return res.json({
        success: true,
        data: {
          isVerified: false,
          source: 'database',
          message: 'Certificate not found in registry',
          recommendations: [
            'This certificate has not been registered in the ChainVerify system',
            'Contact the issuing authority to verify authenticity',
            'Request the issuer to register the certificate'
          ]
        }
      });
    }

    // Check revocation status
    if (certificate.isRevoked) {
      return res.json({
        success: true,
        data: {
          isVerified: false,
          source: 'database',
          message: 'Certificate has been REVOKED',
          certificateId: certificate.certificateId,
          revokedAt: certificate.revokedAt,
          revocationReason: certificate.revocationReason,
          issuer: {
            name: `${certificate.issuerId.firstName} ${certificate.issuerId.lastName}`,
            organization: certificate.issuerId.organization?.name
          }
        }
      });
    }

    // Check expiration
    const isExpired = certificate.expiresAt && new Date() > certificate.expiresAt;

    // Record verification
    await certificate.addVerification(
      req.user?._id || null,
      true,
      req.ip,
      req.get('User-Agent')
    );

    // Verify on blockchain if applicable
    let blockchainVerification = null;
    if (certificate.blockchainCertId) {
      try {
        blockchainVerification = await blockchainService.verifyCertificate(hash);
      } catch (error) {
        console.error('Blockchain verification failed:', error);
      }
    }

    res.json({
      success: true,
      data: {
        isVerified: true,
        isExpired,
        source: blockchainVerification ? 'blockchain' : 'database',
        message: isExpired ? 'Certificate is VALID but EXPIRED' : 'Certificate is VALID and AUTHENTIC',
        certificate: {
          certificateId: certificate.certificateId,
          title: certificate.title,
          certificateType: certificate.certificateType,
          issuedAt: certificate.createdAt,
          expiresAt: certificate.expiresAt,
          hash: certificate.hash
        },
        issuer: {
          name: `${certificate.issuerId.firstName} ${certificate.issuerId.lastName}`,
          organization: certificate.issuerId.organization?.name,
          isVerified: certificate.issuerId.issuerStatus?.isVerified
        },
        aiAnalysis: certificate.aiAnalysis ? {
          isAuthentic: certificate.aiAnalysis.isAuthentic,
          confidenceScore: certificate.aiAnalysis.confidenceScore,
          riskLevel: certificate.aiAnalysis.riskLevel
        } : null,
        blockchain: blockchainVerification ? {
          isOnChain: true,
          transactionHash: certificate.blockchainTxHash,
          certificateId: certificate.blockchainCertId
        } : null,
        verificationCount: certificate.verificationCount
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
 * Verify a certificate by its hash
 */
exports.verifyByHash = async (req, res, next) => {
  try {
    const { hash } = req.body;

    // Normalize hash
    const normalizedHash = hash.toLowerCase().replace('0x', '');

    // Look up in database
    const certificate = await Certificate.findOne({
      hash: { $regex: new RegExp(normalizedHash, 'i') }
    }).populate('issuerId', 'firstName lastName email organization issuerStatus');

    if (!certificate) {
      // Try blockchain verification
      try {
        const blockchainResult = await blockchainService.verifyCertificate(`0x${normalizedHash}`);
        
        if (blockchainResult.isValid) {
          return res.json({
            success: true,
            data: {
              isVerified: true,
              source: 'blockchain',
              message: 'Certificate verified on blockchain',
              blockchain: blockchainResult
            }
          });
        }
      } catch (error) {
        console.error('Blockchain verification failed:', error);
      }

      return res.json({
        success: true,
        data: {
          isVerified: false,
          message: 'Certificate not found',
          hash: normalizedHash
        }
      });
    }

    // Check status
    if (certificate.isRevoked) {
      return res.json({
        success: true,
        data: {
          isVerified: false,
          message: 'Certificate has been REVOKED',
          certificateId: certificate.certificateId,
          revokedAt: certificate.revokedAt
        }
      });
    }

    const isExpired = certificate.expiresAt && new Date() > certificate.expiresAt;

    // Record verification
    await certificate.addVerification(
      req.user?._id || null,
      true,
      req.ip,
      req.get('User-Agent')
    );

    res.json({
      success: true,
      data: {
        isVerified: true,
        isExpired,
        message: isExpired ? 'Certificate is VALID but EXPIRED' : 'Certificate is VALID',
        certificate: {
          certificateId: certificate.certificateId,
          title: certificate.title,
          certificateType: certificate.certificateType,
          issuedAt: certificate.createdAt,
          expiresAt: certificate.expiresAt
        },
        issuer: {
          name: `${certificate.issuerId.firstName} ${certificate.issuerId.lastName}`,
          organization: certificate.issuerId.organization?.name,
          isVerified: certificate.issuerId.issuerStatus?.isVerified
        }
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Verify a certificate by its ID
 */
exports.verifyById = async (req, res, next) => {
  try {
    const { certificateId } = req.params;

    const certificate = await Certificate.findOne({ certificateId })
      .populate('issuerId', 'firstName lastName email organization issuerStatus');

    if (!certificate) {
      return res.json({
        success: true,
        data: {
          isVerified: false,
          message: 'Certificate not found'
        }
      });
    }

    if (certificate.isRevoked) {
      return res.json({
        success: true,
        data: {
          isVerified: false,
          message: 'Certificate has been REVOKED',
          revokedAt: certificate.revokedAt,
          revocationReason: certificate.revocationReason
        }
      });
    }

    const isExpired = certificate.expiresAt && new Date() > certificate.expiresAt;

    // Record verification
    await certificate.addVerification(
      req.user?._id || null,
      true,
      req.ip,
      req.get('User-Agent')
    );

    res.json({
      success: true,
      data: {
        isVerified: true,
        isExpired,
        message: isExpired ? 'Certificate is VALID but EXPIRED' : 'Certificate is VALID and AUTHENTIC',
        certificate: {
          certificateId: certificate.certificateId,
          title: certificate.title,
          description: certificate.description,
          certificateType: certificate.certificateType,
          issuedAt: certificate.createdAt,
          expiresAt: certificate.expiresAt,
          hash: certificate.hash,
          status: certificate.status
        },
        issuer: {
          name: `${certificate.issuerId.firstName} ${certificate.issuerId.lastName}`,
          organization: certificate.issuerId.organization?.name,
          isVerified: certificate.issuerId.issuerStatus?.isVerified
        },
        aiAnalysis: certificate.aiAnalysis,
        blockchainStatus: certificate.blockchainStatus,
        verificationCount: certificate.verificationCount
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Verify directly on blockchain
 */
exports.verifyOnBlockchain = async (req, res, next) => {
  try {
    const { hash } = req.params;

    const result = await blockchainService.verifyCertificate(hash);

    res.json({
      success: true,
      data: {
        isVerified: result.isValid,
        source: 'blockchain',
        ...result
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Verify by QR code data
 */
exports.verifyByQR = async (req, res, next) => {
  try {
    const { qrData } = req.body;

    // Parse QR data (could be URL or certificate ID)
    let certificateId;

    if (qrData.includes('/verify/')) {
      // Extract certificate ID from URL
      const urlParts = qrData.split('/verify/');
      certificateId = urlParts[urlParts.length - 1];
    } else {
      certificateId = qrData;
    }

    // Forward to verifyById
    req.params.certificateId = certificateId;
    return exports.verifyById(req, res, next);

  } catch (error) {
    next(error);
  }
};

/**
 * Get verification statistics
 */
exports.getVerificationStats = async (req, res, next) => {
  try {
    const stats = await Certificate.aggregate([
      {
        $group: {
          _id: null,
          totalCertificates: { $sum: 1 },
          verifiedCertificates: {
            $sum: { $cond: [{ $eq: ['$status', 'verified'] }, 1, 0] }
          },
          revokedCertificates: {
            $sum: { $cond: ['$isRevoked', 1, 0] }
          },
          blockchainCertificates: {
            $sum: { $cond: [{ $eq: ['$blockchainStatus', 'confirmed'] }, 1, 0] }
          },
          totalVerifications: { $sum: { $size: '$verificationHistory' } }
        }
      }
    ]);

    const byType = await Certificate.aggregate([
      {
        $group: {
          _id: '$certificateType',
          count: { $sum: 1 }
        }
      }
    ]);

    const byStatus = await Certificate.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        summary: stats[0] || {
          totalCertificates: 0,
          verifiedCertificates: 0,
          revokedCertificates: 0,
          blockchainCertificates: 0,
          totalVerifications: 0
        },
        byType: byType.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        byStatus: byStatus.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {})
      }
    });

  } catch (error) {
    next(error);
  }
};
