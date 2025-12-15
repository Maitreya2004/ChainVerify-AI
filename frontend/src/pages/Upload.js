import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useDropzone } from 'react-dropzone';
import {
  Box,
  Button,
  Card,
  CardContent,
  TextField,
  Typography,
  Stepper,
  Step,
  StepLabel,
  CircularProgress,
  Alert,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SecurityIcon from '@mui/icons-material/Security';
import LinkIcon from '@mui/icons-material/Link';
import certificateService from '../services/certificate.service';
import toast from 'react-hot-toast';

const steps = ['Upload Certificate', 'AI Analysis', 'Submit to Blockchain'];

const Upload = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [metadata, setMetadata] = useState({
    holderName: '',
    holderEmail: '',
    certificateType: 'degree',
    title: '',
    description: '',
  });
  const [uploadResult, setUploadResult] = useState(null);
  const [blockchainResult, setBlockchainResult] = useState(null);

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
    maxSize: 10 * 1024 * 1024,
  });

  const handleMetadataChange = (e) => {
    setMetadata({
      ...metadata,
      [e.target.name]: e.target.value,
    });
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please upload a certificate file');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await certificateService.uploadCertificate(file, metadata);
      setUploadResult(result.data);
      setActiveStep(1);
      toast.success('Certificate uploaded and analyzed!');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Upload failed. Please try again.'
      );
      toast.error('Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitToBlockchain = async () => {
    if (!uploadResult?.certificate?._id) {
      setError('No certificate to submit');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await certificateService.submitToBlockchain(
        uploadResult.certificate._id
      );
      setBlockchainResult(result.data);
      setActiveStep(2);
      toast.success('Certificate submitted to blockchain!');
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Blockchain submission failed. Please try again.'
      );
      toast.error('Blockchain submission failed');
    } finally {
      setLoading(false);
    }
  };

  const handleViewCertificate = () => {
    navigate(`/certificates/${uploadResult?.certificate?._id}`);
  };

  return (
    <>
      <Helmet>
        <title>Upload Certificate - ChainVerify AI</title>
      </Helmet>

      <Typography variant="h4" fontWeight={700} gutterBottom>
        Upload Certificate
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Upload a certificate to analyze and store on the blockchain
      </Typography>

      <Card>
        <CardContent sx={{ p: 4 }}>
          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {/* Step 0: Upload */}
          {activeStep === 0 && (
            <>
              <Box
                {...getRootProps()}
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
                  mb: 3,
                }}
              >
                <input {...getInputProps()} />
                <CloudUploadIcon
                  sx={{ fontSize: 48, color: 'primary.main', mb: 2 }}
                />
                {file ? (
                  <Box>
                    <Typography variant="body1" gutterBottom>
                      {file.name}
                    </Typography>
                    <Chip
                      label={`${(file.size / 1024 / 1024).toFixed(2)} MB`}
                      size="small"
                    />
                  </Box>
                ) : (
                  <>
                    <Typography variant="body1" gutterBottom>
                      Drag & drop certificate file here
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      PDF, JPG, PNG - Max 10MB
                    </Typography>
                  </>
                )}
              </Box>

              <Typography variant="h6" gutterBottom>
                Certificate Details
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Holder Name"
                    name="holderName"
                    value={metadata.holderName}
                    onChange={handleMetadataChange}
                    required
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Holder Email"
                    name="holderEmail"
                    type="email"
                    value={metadata.holderEmail}
                    onChange={handleMetadataChange}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <FormControl fullWidth>
                    <InputLabel>Certificate Type</InputLabel>
                    <Select
                      name="certificateType"
                      value={metadata.certificateType}
                      label="Certificate Type"
                      onChange={handleMetadataChange}
                    >
                      <MenuItem value="degree">Degree</MenuItem>
                      <MenuItem value="diploma">Diploma</MenuItem>
                      <MenuItem value="professional">Professional</MenuItem>
                      <MenuItem value="course">Course Completion</MenuItem>
                      <MenuItem value="achievement">Achievement</MenuItem>
                      <MenuItem value="other">Other</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Certificate Title"
                    name="title"
                    value={metadata.title}
                    onChange={handleMetadataChange}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    name="description"
                    value={metadata.description}
                    onChange={handleMetadataChange}
                    multiline
                    rows={3}
                  />
                </Grid>
              </Grid>

              <Button
                variant="contained"
                size="large"
                onClick={handleUpload}
                disabled={loading || !file}
                sx={{ mt: 3 }}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  'Upload & Analyze'
                )}
              </Button>
            </>
          )}

          {/* Step 1: AI Analysis */}
          {activeStep === 1 && uploadResult && (
            <Box sx={{ textAlign: 'center' }}>
              <SecurityIcon sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
              <Typography variant="h5" gutterBottom>
                AI Analysis Complete
              </Typography>

              <Box
                sx={{
                  backgroundColor: uploadResult.aiAnalysis?.isAuthentic
                    ? 'success.light'
                    : 'warning.light',
                  p: 3,
                  borderRadius: 2,
                  mb: 3,
                  maxWidth: 400,
                  mx: 'auto',
                }}
              >
                <Typography variant="h6">
                  {uploadResult.aiAnalysis?.isAuthentic
                    ? '✓ No Tampering Detected'
                    : '⚠ Potential Issues Found'}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  Confidence:{' '}
                  {(uploadResult.aiAnalysis?.confidence * 100 || 0).toFixed(1)}%
                </Typography>
              </Box>

              <Box sx={{ backgroundColor: 'grey.100', p: 2, borderRadius: 2, mb: 3 }}>
                <Typography variant="caption" color="text.secondary">
                  Certificate Hash
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}
                >
                  {uploadResult.certificate?.hash}
                </Typography>
              </Box>

              <Button
                variant="contained"
                size="large"
                onClick={handleSubmitToBlockchain}
                disabled={loading}
                startIcon={<LinkIcon />}
              >
                {loading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  'Submit to Blockchain'
                )}
              </Button>
            </Box>
          )}

          {/* Step 2: Blockchain Success */}
          {activeStep === 2 && blockchainResult && (
            <Box sx={{ textAlign: 'center' }}>
              <CheckCircleIcon
                sx={{ fontSize: 80, color: 'success.main', mb: 2 }}
              />
              <Typography variant="h4" fontWeight={700} gutterBottom>
                Successfully Stored!
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Your certificate has been verified and stored on the blockchain
              </Typography>

              <Box sx={{ backgroundColor: 'grey.100', p: 2, borderRadius: 2, mb: 3 }}>
                <Typography variant="caption" color="text.secondary">
                  Transaction Hash
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}
                >
                  {blockchainResult.transactionHash || 'Pending confirmation...'}
                </Typography>
              </Box>

              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                <Button
                  variant="outlined"
                  onClick={() => {
                    setActiveStep(0);
                    setFile(null);
                    setUploadResult(null);
                    setBlockchainResult(null);
                    setMetadata({
                      holderName: '',
                      holderEmail: '',
                      certificateType: 'degree',
                      title: '',
                      description: '',
                    });
                  }}
                >
                  Upload Another
                </Button>
                <Button variant="contained" onClick={handleViewCertificate}>
                  View Certificate
                </Button>
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>
    </>
  );
};

export default Upload;
