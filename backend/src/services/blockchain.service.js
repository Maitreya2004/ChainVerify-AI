/**
 * ChainVerify AI - Blockchain Service
 * Interacts with the Ethereum blockchain for certificate verification
 */

const { ethers } = require('ethers');
const path = require('path');
const fs = require('fs');

// Load contract ABI
let contractABI;
try {
  const artifactPath = path.join(__dirname, '../../config/CertificateRegistry.json');
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    contractABI = artifact.abi;
  } else {
    // Minimal ABI for basic functionality
    contractABI = [
      "function issueCertificate(bytes32 _certificateHash, address _holder, uint256 _expiresAt, string calldata _metadataURI, uint8 _certType) external payable returns (bytes32)",
      "function verifyCertificate(bytes32 _certificateHash) external returns (bool isValid, bytes32 certificateId, address issuer, address holder, bool isExpired, bool isRevoked)",
      "function quickVerify(bytes32 _certificateHash) external view returns (bool isValid)",
      "function revokeCertificate(bytes32 _certificateId) external",
      "function getCertificate(bytes32 _certificateId) external view returns (tuple(bytes32 certificateHash, address issuer, address holder, uint256 issuedAt, uint256 expiresAt, bool isRevoked, string metadataURI, uint8 certType))",
      "function certificateHashExists(bytes32 _hash) external view returns (bool)",
      "function issuanceFee() external view returns (uint256)"
    ];
  }
} catch (error) {
  console.error('Failed to load contract ABI:', error.message);
  contractABI = [];
}

class BlockchainService {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.contract = null;
    this.isInitialized = false;
  }

  /**
   * Initialize connection to blockchain
   */
  async initialize() {
    if (this.isInitialized) return;

    try {
      const rpcUrl = process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:8545';
      const privateKey = process.env.BLOCKCHAIN_PRIVATE_KEY;
      const contractAddress = process.env.CONTRACT_ADDRESS;

      if (!contractAddress) {
        console.warn('⚠️ Contract address not configured. Blockchain features disabled.');
        return;
      }

      this.provider = new ethers.JsonRpcProvider(rpcUrl);
      
      if (privateKey) {
        this.signer = new ethers.Wallet(privateKey, this.provider);
      }

      this.contract = new ethers.Contract(
        contractAddress,
        contractABI,
        this.signer || this.provider
      );

      this.isInitialized = true;
      console.log('✅ Blockchain service initialized');
      console.log(`📍 Contract: ${contractAddress}`);

    } catch (error) {
      console.error('❌ Blockchain initialization failed:', error.message);
    }
  }

  /**
   * Ensure service is initialized
   */
  async ensureInitialized() {
    if (!this.isInitialized) {
      await this.initialize();
    }
    if (!this.contract) {
      throw new Error('Blockchain service not available');
    }
  }

  /**
   * Submit a certificate to the blockchain
   * @param {string} hash - SHA-256 hash of the certificate
   * @param {string} holderAddress - Ethereum address of the holder
   * @param {string} certificateType - Type of certificate
   * @returns {Promise<Object>} Transaction result
   */
  async submitCertificate(hash, holderAddress, certificateType = 'OTHER') {
    await this.ensureInitialized();

    if (!this.signer) {
      throw new Error('No signer configured. Cannot submit transactions.');
    }

    try {
      // Convert certificate type to enum value
      const typeMap = {
        'ACADEMIC': 0,
        'PROFESSIONAL': 1,
        'IDENTITY': 2,
        'LICENSE': 3,
        'EXPERIENCE': 4,
        'OTHER': 5
      };
      const certType = typeMap[certificateType] || 5;

      // Format hash as bytes32
      const hashBytes32 = hash.startsWith('0x') ? hash : `0x${hash}`;

      // Format holder address (use zero address if invalid)
      let holder = holderAddress;
      if (!ethers.isAddress(holder)) {
        holder = ethers.ZeroAddress;
      }

      // Get issuance fee
      const fee = await this.contract.issuanceFee();

      // Submit transaction
      const tx = await this.contract.issueCertificate(
        hashBytes32,
        holder,
        0, // No expiry
        '', // No metadata URI for now
        certType,
        { value: fee }
      );

      // Wait for confirmation
      const receipt = await tx.wait();

      // Extract certificate ID from event
      let certificateId = null;
      for (const log of receipt.logs) {
        try {
          const parsed = this.contract.interface.parseLog(log);
          if (parsed && parsed.name === 'CertificateIssued') {
            certificateId = parsed.args.certificateId;
            break;
          }
        } catch (e) {
          // Not our event, continue
        }
      }

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber,
        certificateId: certificateId,
        gasUsed: receipt.gasUsed.toString()
      };

    } catch (error) {
      console.error('Blockchain submission error:', error);
      throw new Error(`Blockchain submission failed: ${error.message}`);
    }
  }

  /**
   * Verify a certificate on the blockchain
   * @param {string} hash - Certificate hash
   * @returns {Promise<Object>} Verification result
   */
  async verifyCertificate(hash) {
    await this.ensureInitialized();

    try {
      const hashBytes32 = hash.startsWith('0x') ? hash : `0x${hash}`;

      // Quick verify (view function, no gas)
      const isValid = await this.contract.quickVerify(hashBytes32);

      if (!isValid) {
        // Check if it exists but is expired/revoked
        const exists = await this.contract.certificateHashExists(hashBytes32);
        
        return {
          isValid: false,
          exists,
          message: exists ? 'Certificate is expired or revoked' : 'Certificate not found on blockchain'
        };
      }

      return {
        isValid: true,
        exists: true,
        message: 'Certificate is valid on blockchain'
      };

    } catch (error) {
      console.error('Blockchain verification error:', error);
      throw new Error(`Blockchain verification failed: ${error.message}`);
    }
  }

  /**
   * Get detailed verification result
   * @param {string} hash - Certificate hash
   * @returns {Promise<Object>} Detailed verification result
   */
  async getDetailedVerification(hash) {
    await this.ensureInitialized();

    try {
      const hashBytes32 = hash.startsWith('0x') ? hash : `0x${hash}`;

      // This calls the state-changing verify function
      const result = await this.contract.verifyCertificate.staticCall(hashBytes32);

      return {
        isValid: result.isValid,
        certificateId: result.certificateId,
        issuer: result.issuer,
        holder: result.holder,
        isExpired: result.isExpired,
        isRevoked: result.isRevoked
      };

    } catch (error) {
      throw new Error(`Detailed verification failed: ${error.message}`);
    }
  }

  /**
   * Revoke a certificate on the blockchain
   * @param {string} certificateId - Blockchain certificate ID
   * @returns {Promise<Object>} Transaction result
   */
  async revokeCertificate(certificateId) {
    await this.ensureInitialized();

    if (!this.signer) {
      throw new Error('No signer configured. Cannot revoke certificate.');
    }

    try {
      const tx = await this.contract.revokeCertificate(certificateId);
      const receipt = await tx.wait();

      return {
        success: true,
        transactionHash: receipt.hash,
        blockNumber: receipt.blockNumber
      };

    } catch (error) {
      throw new Error(`Revocation failed: ${error.message}`);
    }
  }

  /**
   * Check if hash exists on blockchain
   * @param {string} hash - Certificate hash
   * @returns {Promise<boolean>}
   */
  async hashExists(hash) {
    await this.ensureInitialized();

    try {
      const hashBytes32 = hash.startsWith('0x') ? hash : `0x${hash}`;
      return await this.contract.certificateHashExists(hashBytes32);
    } catch (error) {
      return false;
    }
  }

  /**
   * Get current issuance fee
   * @returns {Promise<string>} Fee in ETH
   */
  async getIssuanceFee() {
    await this.ensureInitialized();

    try {
      const fee = await this.contract.issuanceFee();
      return ethers.formatEther(fee);
    } catch (error) {
      return '0';
    }
  }

  /**
   * Check blockchain connection
   * @returns {Promise<Object>} Connection status
   */
  async healthCheck() {
    try {
      await this.ensureInitialized();
      
      const blockNumber = await this.provider.getBlockNumber();
      const network = await this.provider.getNetwork();

      return {
        status: 'connected',
        blockNumber,
        chainId: network.chainId.toString(),
        contractAddress: process.env.CONTRACT_ADDRESS
      };

    } catch (error) {
      return {
        status: 'disconnected',
        error: error.message
      };
    }
  }
}

module.exports = new BlockchainService();
