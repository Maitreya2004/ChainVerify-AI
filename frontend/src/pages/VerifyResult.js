import React from 'react';
import { useLocation, Link, Navigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  Grid,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import WarningIcon from '@mui/icons-material/Warning';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import LinkIcon from '@mui/icons-material/Link';
import SecurityIcon from '@mui/icons-material/Security';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import PersonIcon from '@mui/icons-material/Person';
import BusinessIcon from '@mui/icons-material/Business';

const VerifyResult = () => {
  const location = useLocation();
  const { result } = location.state || {};

  if (!result) {
    return <Navigate to="/verify" replace />;
  }

  const isVerified = result.verified;
  const isAuthentic = result.aiAnalysis?.isAuthentic !== false;
  const overallStatus = isVerified && isAuthentic;

  const getStatusColor = () => {
    if (overallStatus) return 'success';
    if (isVerified && !isAuthentic) return 'warning';
    return 'error';
  };

  const getStatusIcon = () => {
    if (overallStatus) return <CheckCircleIcon sx={{ fontSize: 80 }} />;
    if (isVerified && !isAuthentic)
      return <WarningIcon sx={{ fontSize: 80 }} />;
    return <CancelIcon sx={{ fontSize: 80 }} />;
  };

  const getStatusText = () => {
    if (overallStatus) return 'Certificate Verified';
    if (isVerified && !isAuthentic) return 'Blockchain Verified - AI Warning';
    return 'Verification Failed';
  };

  return (
    <>
      <Helmet>
        <title>Verification Result - ChainVerify AI</title>
      </Helmet>

      <Box
        sx={{
          background: `linear-gradient(135deg, ${
            overallStatus ? '#4caf50' : '#f44336'
          } 0%, ${overallStatus ? '#81c784' : '#e57373'} 100%)`,
          color: 'white',
          py: 6,
        }}
      >
        <Container maxWidth="md">
          <Box sx={{ textAlign: 'center' }}>
            {getStatusIcon()}
            <Typography variant="h4" fontWeight={700} sx={{ mt: 2 }}>
              {getStatusText()}
            </Typography>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="md" sx={{ py: 4, mt: -4 }}>
        <Card elevation={4}>
          <CardContent sx={{ p: 4 }}>
            {/* Status Summary */}
            <Box sx={{ textAlign: 'center', mb: 4 }}>
              <Chip
                icon={isVerified ? <CheckCircleIcon /> : <CancelIcon />}
                label={
                  isVerified ? 'Blockchain Verified' : 'Not Found on Blockchain'
                }
                color={isVerified ? 'success' : 'error'}
                sx={{ mr: 1, mb: 1 }}
              />
              <Chip
                icon={isAuthentic ? <SecurityIcon /> : <WarningIcon />}
                label={isAuthentic ? 'AI: Authentic' : 'AI: Potential Tampering'}
                color={isAuthentic ? 'success' : 'warning'}
                sx={{ mb: 1 }}
              />
            </Box>

            <Divider sx={{ my: 3 }} />

            {/* Certificate Details */}
            {result.certificate && (
              <>
                <Typography variant="h6" gutterBottom>
                  Certificate Information
                </Typography>
                <Grid container spacing={2} sx={{ mb: 3 }}>
                  <Grid item xs={12} md={6}>
                    <List dense>
                      <ListItem>
                        <ListItemIcon>
                          <PersonIcon />
                        </ListItemIcon>
                        <ListItemText
                          primary="Holder Name"
                          secondary={
                            result.certificate.holderName || 'Not specified'
                          }
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemIcon>
                          <BusinessIcon />
                        </ListItemIcon>
                        <ListItemText
                          primary="Issuer"
                          secondary={
                            result.certificate.issuerName || 'Not specified'
                          }
                        />
                      </ListItem>
                    </List>
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <List dense>
                      <ListItem>
                        <ListItemIcon>
                          <CalendarTodayIcon />
                        </ListItemIcon>
                        <ListItemText
                          primary="Issue Date"
                          secondary={
                            result.certificate.issueDate
                              ? new Date(
                                  result.certificate.issueDate
                                ).toLocaleDateString()
                              : 'Not specified'
                          }
                        />
                      </ListItem>
                      <ListItem>
                        <ListItemIcon>
                          <VerifiedUserIcon />
                        </ListItemIcon>
                        <ListItemText
                          primary="Certificate Type"
                          secondary={
                            result.certificate.certificateType || 'Not specified'
                          }
                        />
                      </ListItem>
                    </List>
                  </Grid>
                </Grid>
              </>
            )}

            {/* Hash Information */}
            <Typography variant="h6" gutterBottom>
              Verification Details
            </Typography>
            <Box
              sx={{
                backgroundColor: 'grey.100',
                p: 2,
                borderRadius: 2,
                mb: 3,
              }}
            >
              <Typography variant="caption" color="text.secondary">
                Document Hash (SHA-256)
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  fontFamily: 'monospace',
                  wordBreak: 'break-all',
                }}
              >
                {result.hash || result.certificate?.hash || 'N/A'}
              </Typography>
            </Box>

            {/* Blockchain Details */}
            {result.blockchain && (
              <Box
                sx={{
                  backgroundColor: 'grey.100',
                  p: 2,
                  borderRadius: 2,
                  mb: 3,
                }}
              >
                <Typography variant="caption" color="text.secondary">
                  <LinkIcon
                    sx={{ fontSize: 14, mr: 0.5, verticalAlign: 'middle' }}
                  />
                  Blockchain Transaction
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: 'monospace',
                    wordBreak: 'break-all',
                  }}
                >
                  {result.blockchain.transactionHash || 'N/A'}
                </Typography>
              </Box>
            )}

            {/* AI Analysis Details */}
            {result.aiAnalysis && (
              <>
                <Typography variant="h6" gutterBottom>
                  AI Analysis Report
                </Typography>
                <Box
                  sx={{
                    backgroundColor: isAuthentic
                      ? 'success.light'
                      : 'warning.light',
                    p: 2,
                    borderRadius: 2,
                    mb: 3,
                  }}
                >
                  <Typography variant="body1" fontWeight={600}>
                    Confidence Score:{' '}
                    {(result.aiAnalysis.confidence * 100).toFixed(1)}%
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    {result.aiAnalysis.summary ||
                      (isAuthentic
                        ? 'No signs of tampering detected.'
                        : 'Potential signs of manipulation detected.')}
                  </Typography>
                </Box>
              </>
            )}

            <Divider sx={{ my: 3 }} />

            {/* Actions */}
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
              <Button
                component={Link}
                to="/verify"
                variant="outlined"
                size="large"
              >
                Verify Another
              </Button>
              {overallStatus && result.certificate?.qrCode && (
                <Button
                  variant="contained"
                  size="large"
                  onClick={() =>
                    window.open(result.certificate.qrCode, '_blank')
                  }
                >
                  View QR Code
                </Button>
              )}
            </Box>
          </CardContent>
        </Card>
      </Container>
    </>
  );
};

export default VerifyResult;
