import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useDropzone } from 'react-dropzone';
import {
  Box,
  Button,
  Container,
  Typography,
  TextField,
  Card,
  CardContent,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import SearchIcon from '@mui/icons-material/Search';
import QrCodeScannerIcon from '@mui/icons-material/QrCodeScanner';
import verificationService from '../services/verification.service';
import toast from 'react-hot-toast';

const Verify = () => {
  const navigate = useNavigate();
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hash, setHash] = useState('');
  const [certificateId, setCertificateId] = useState('');
  const [file, setFile] = useState(null);

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
      setError('');
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif'],
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024, // 10MB
  });

  const handleFileVerify = async () => {
    if (!file) {
      setError('Please upload a certificate file');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await verificationService.verifyByFile(file);
      navigate('/verify/result', {
        state: { result: result.data, file: file.name },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Verification failed. Please try again.'
      );
      toast.error('Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleHashVerify = async () => {
    if (!hash.trim()) {
      setError('Please enter a certificate hash');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await verificationService.verifyByHash(hash);
      navigate('/verify/result', {
        state: { result: result.data, hash },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Certificate not found or verification failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleIdVerify = async () => {
    if (!certificateId.trim()) {
      setError('Please enter a certificate ID');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await verificationService.verifyById(certificateId);
      navigate('/verify/result', {
        state: { result: result.data, certificateId },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Certificate not found or verification failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Verify Certificate - ChainVerify AI</title>
      </Helmet>

      <Box
        sx={{
          background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
          color: 'white',
          py: 6,
        }}
      >
        <Container maxWidth="md">
          <Typography
            variant="h3"
            component="h1"
            fontWeight={700}
            gutterBottom
            align="center"
          >
            Verify Certificate
          </Typography>
          <Typography variant="body1" align="center" sx={{ opacity: 0.9 }}>
            Verify the authenticity of any certificate using AI and blockchain
            technology
          </Typography>
        </Container>
      </Box>

      <Container maxWidth="md" sx={{ py: 4, mt: -4 }}>
        <Card elevation={4}>
          <CardContent sx={{ p: 4 }}>
            <Tabs
              value={tabValue}
              onChange={(e, v) => {
                setTabValue(v);
                setError('');
              }}
              centered
              sx={{ mb: 4 }}
            >
              <Tab
                icon={<CloudUploadIcon />}
                label="Upload File"
                iconPosition="start"
              />
              <Tab
                icon={<SearchIcon />}
                label="By Hash"
                iconPosition="start"
              />
              <Tab
                icon={<QrCodeScannerIcon />}
                label="By ID"
                iconPosition="start"
              />
            </Tabs>

            {error && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {error}
              </Alert>
            )}

            {/* Upload File Tab */}
            {tabValue === 0 && (
              <Box>
                <Box
                  {...getRootProps()}
                  className={`dropzone ${isDragActive ? 'active' : ''}`}
                  sx={{
                    border: '2px dashed',
                    borderColor: isDragActive ? 'primary.main' : 'grey.400',
                    borderRadius: 2,
                    p: 4,
                    textAlign: 'center',
                    cursor: 'pointer',
                    backgroundColor: isDragActive
                      ? 'rgba(25, 118, 210, 0.04)'
                      : 'grey.50',
                    transition: 'all 0.2s',
                    '&:hover': {
                      borderColor: 'primary.main',
                      backgroundColor: 'rgba(25, 118, 210, 0.04)',
                    },
                  }}
                >
                  <input {...getInputProps()} />
                  <CloudUploadIcon
                    sx={{ fontSize: 48, color: 'primary.main', mb: 2 }}
                  />
                  {file ? (
                    <Typography variant="body1">{file.name}</Typography>
                  ) : isDragActive ? (
                    <Typography variant="body1">Drop the file here...</Typography>
                  ) : (
                    <>
                      <Typography variant="body1" gutterBottom>
                        Drag & drop a certificate file here
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        or click to select (PDF, JPG, PNG - Max 10MB)
                      </Typography>
                    </>
                  )}
                </Box>
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  onClick={handleFileVerify}
                  disabled={loading || !file}
                  sx={{ mt: 3 }}
                >
                  {loading ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    'Verify Certificate'
                  )}
                </Button>
              </Box>
            )}

            {/* Hash Tab */}
            {tabValue === 1 && (
              <Box>
                <TextField
                  fullWidth
                  label="Certificate Hash"
                  placeholder="Enter SHA-256 hash (e.g., 0x...)"
                  value={hash}
                  onChange={(e) => {
                    setHash(e.target.value);
                    setError('');
                  }}
                  sx={{ mb: 3 }}
                />
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  onClick={handleHashVerify}
                  disabled={loading || !hash.trim()}
                >
                  {loading ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    'Verify by Hash'
                  )}
                </Button>
              </Box>
            )}

            {/* ID Tab */}
            {tabValue === 2 && (
              <Box>
                <TextField
                  fullWidth
                  label="Certificate ID"
                  placeholder="Enter certificate ID"
                  value={certificateId}
                  onChange={(e) => {
                    setCertificateId(e.target.value);
                    setError('');
                  }}
                  sx={{ mb: 3 }}
                />
                <Button
                  fullWidth
                  variant="contained"
                  size="large"
                  onClick={handleIdVerify}
                  disabled={loading || !certificateId.trim()}
                >
                  {loading ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    'Verify by ID'
                  )}
                </Button>
              </Box>
            )}
          </CardContent>
        </Card>

        <Box sx={{ mt: 4, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            Need to issue a new certificate?{' '}
            <Button
              component="a"
              href="/register"
              color="primary"
              sx={{ textTransform: 'none' }}
            >
              Create an account
            </Button>
          </Typography>
        </Box>
      </Container>
    </>
  );
};

export default Verify;
