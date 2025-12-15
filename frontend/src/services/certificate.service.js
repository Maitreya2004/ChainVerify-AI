import api from './api';

const certificateService = {
  /**
   * Upload and analyze a certificate
   */
  uploadCertificate: async (file, metadata = {}) => {
    const formData = new FormData();
    formData.append('certificate', file);
    Object.keys(metadata).forEach((key) => {
      formData.append(key, metadata[key]);
    });

    const response = await api.post('/certificates/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Submit certificate to blockchain
   */
  submitToBlockchain: async (certificateId) => {
    const response = await api.post(`/certificates/${certificateId}/submit`);
    return response.data;
  },

  /**
   * Get all certificates for current user
   */
  getMyCertificates: async (params = {}) => {
    const response = await api.get('/certificates', { params });
    return response.data;
  },

  /**
   * Get certificate by ID
   */
  getCertificateById: async (id) => {
    const response = await api.get(`/certificates/${id}`);
    return response.data;
  },

  /**
   * Get certificate by hash
   */
  getCertificateByHash: async (hash) => {
    const response = await api.get(`/certificates/hash/${hash}`);
    return response.data;
  },

  /**
   * Revoke a certificate
   */
  revokeCertificate: async (id, reason) => {
    const response = await api.post(`/certificates/${id}/revoke`, { reason });
    return response.data;
  },

  /**
   * Get certificate statistics
   */
  getStatistics: async () => {
    const response = await api.get('/certificates/statistics');
    return response.data;
  },
};

export default certificateService;
