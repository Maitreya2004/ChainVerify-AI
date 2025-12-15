/**
 * ChainVerify AI - AI Service
 * Communicates with the Python AI module for certificate analysis
 */

const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const AI_MODULE_URL = process.env.AI_MODULE_URL || 'http://localhost:5001';

class AIService {
  constructor() {
    this.client = axios.create({
      baseURL: AI_MODULE_URL,
      timeout: 60000 // 60 seconds timeout for AI analysis
    });
  }

  /**
   * Analyze a certificate for forgery
   * @param {string} filePath - Path to the certificate file
   * @returns {Promise<Object>} Analysis results
   */
  async analyzeCertificate(filePath) {
    try {
      const formData = new FormData();
      formData.append('certificate', fs.createReadStream(filePath));

      const response = await this.client.post('/api/analyze', formData, {
        headers: {
          ...formData.getHeaders()
        }
      });

      return response.data;

    } catch (error) {
      console.error('AI Analysis Error:', error.message);
      
      if (error.code === 'ECONNREFUSED') {
        throw new Error('AI module is not available. Please ensure the AI service is running.');
      }

      if (error.response) {
        throw new Error(error.response.data?.error || 'AI analysis failed');
      }

      throw error;
    }
  }

  /**
   * Extract text from certificate using OCR
   * @param {string} filePath - Path to the certificate file
   * @returns {Promise<Object>} Extracted text and structured data
   */
  async extractText(filePath) {
    try {
      const formData = new FormData();
      formData.append('certificate', fs.createReadStream(filePath));

      const response = await this.client.post('/api/ocr', formData, {
        headers: {
          ...formData.getHeaders()
        }
      });

      return response.data;

    } catch (error) {
      console.error('OCR Error:', error.message);
      throw error;
    }
  }

  /**
   * Generate hash of certificate
   * @param {string} filePath - Path to the certificate file
   * @returns {Promise<Object>} Hash result
   */
  async generateHash(filePath) {
    try {
      const formData = new FormData();
      formData.append('certificate', fs.createReadStream(filePath));

      const response = await this.client.post('/api/hash', formData, {
        headers: {
          ...formData.getHeaders()
        }
      });

      return response.data;

    } catch (error) {
      console.error('Hash Generation Error:', error.message);
      throw error;
    }
  }

  /**
   * Compare two certificates
   * @param {string} originalPath - Path to original certificate
   * @param {string} comparePath - Path to certificate to compare
   * @returns {Promise<Object>} Comparison results
   */
  async compareCertificates(originalPath, comparePath) {
    try {
      const formData = new FormData();
      formData.append('original', fs.createReadStream(originalPath));
      formData.append('compare', fs.createReadStream(comparePath));

      const response = await this.client.post('/api/compare', formData, {
        headers: {
          ...formData.getHeaders()
        }
      });

      return response.data;

    } catch (error) {
      console.error('Comparison Error:', error.message);
      throw error;
    }
  }

  /**
   * Check AI module health
   * @returns {Promise<Object>} Health status
   */
  async healthCheck() {
    try {
      const response = await this.client.get('/api/health');
      return response.data;
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message
      };
    }
  }
}

module.exports = new AIService();
