/**
 * ChainVerify AI - Hash Service
 * Generates cryptographic hashes for certificates
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class HashService {
  /**
   * Generate SHA-256 hash of a file
   * @param {string} filePath - Path to the file
   * @returns {Promise<string>} Hexadecimal hash string
   */
  async generateFileHash(filePath) {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);

      stream.on('data', (chunk) => {
        hash.update(chunk);
      });

      stream.on('end', () => {
        resolve(hash.digest('hex'));
      });

      stream.on('error', (error) => {
        reject(error);
      });
    });
  }

  /**
   * Generate hash from buffer
   * @param {Buffer} buffer - Data buffer
   * @returns {string} Hexadecimal hash string
   */
  generateBufferHash(buffer) {
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }

  /**
   * Generate hash from string
   * @param {string} data - String to hash
   * @returns {string} Hexadecimal hash string
   */
  generateStringHash(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Verify if file matches expected hash
   * @param {string} filePath - Path to the file
   * @param {string} expectedHash - Expected hash value
   * @returns {Promise<boolean>} True if hashes match
   */
  async verifyFileHash(filePath, expectedHash) {
    const actualHash = await this.generateFileHash(filePath);
    return actualHash.toLowerCase() === expectedHash.toLowerCase();
  }

  /**
   * Generate multiple hashes for a file
   * @param {string} filePath - Path to the file
   * @returns {Promise<Object>} Object with different hash algorithms
   */
  async generateMultipleHashes(filePath) {
    const algorithms = ['md5', 'sha1', 'sha256', 'sha512'];
    const hashes = {};

    const fileBuffer = await fs.promises.readFile(filePath);

    for (const alg of algorithms) {
      hashes[alg] = crypto.createHash(alg).update(fileBuffer).digest('hex');
    }

    return hashes;
  }

  /**
   * Format hash for blockchain storage (bytes32)
   * @param {string} hash - Hexadecimal hash string
   * @returns {string} Formatted hash with 0x prefix
   */
  formatForBlockchain(hash) {
    // Remove any existing prefix
    let cleanHash = hash.toLowerCase().replace('0x', '');

    // Ensure it's 64 characters (32 bytes)
    if (cleanHash.length < 64) {
      cleanHash = cleanHash.padStart(64, '0');
    } else if (cleanHash.length > 64) {
      cleanHash = cleanHash.slice(0, 64);
    }

    return `0x${cleanHash}`;
  }

  /**
   * Generate unique certificate ID
   * @param {string} hash - Certificate hash
   * @param {string} issuerId - Issuer ID
   * @param {Date} timestamp - Issue timestamp
   * @returns {string} Unique certificate ID
   */
  generateCertificateId(hash, issuerId, timestamp = new Date()) {
    const data = `${hash}:${issuerId}:${timestamp.getTime()}`;
    return crypto.createHash('sha256').update(data).digest('hex').slice(0, 32);
  }
}

module.exports = new HashService();
