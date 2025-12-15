import api from './api';

const verificationService = {
  /**
   * Verify certificate by uploading file
   */
  verifyByFile: async (file) => {
    const formData = new FormData();
    formData.append('certificate', file);

    const response = await api.post('/verification/file', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Verify certificate by hash
   */
  verifyByHash: async (hash) => {
    const response = await api.post('/verification/hash', { hash });
    return response.data;
  },

  /**
   * Verify certificate by ID
   */
  verifyById: async (certificateId) => {
    const response = await api.get(`/verification/${certificateId}`);
    return response.data;
  },

  /**
   * Verify certificate by QR code
   */
  verifyByQR: async (qrData) => {
    const response = await api.post('/verification/qr', { qrData });
    return response.data;
  },

  /**
   * Get verification history
   */
  getVerificationHistory: async (certificateId) => {
    const response = await api.get(`/verification/${certificateId}/history`);
    return response.data;
  },

  /**
   * Public verification (no auth required)
   */
  publicVerify: async (hash) => {
    const response = await api.get(`/verification/public/${hash}`);
    return response.data;
  },
};

export default verificationService;
