import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Chip,
  Button,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import PersonIcon from '@mui/icons-material/Person';
import EmailIcon from '@mui/icons-material/Email';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import LinkIcon from '@mui/icons-material/Link';
import SecurityIcon from '@mui/icons-material/Security';
import QRCode from 'qrcode.react';
import certificateService from '../services/certificate.service';
import toast from 'react-hot-toast';

const statusColors = {
  pending: 'warning',
  verified: 'success',
  revoked: 'error',
  analyzing: 'info',
};

const CertificateDetail = () => {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [certificate, setCertificate] = useState(null);
  const [error, setError] = useState('');
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    fetchCertificate();
  }, [id]);

  const fetchCertificate = async () => {
    try {
      const response = await certificateService.getCertificateById(id);
      setCertificate(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Certificate not found');
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async () => {
    if (!revokeReason.trim()) {
      toast.error('Please provide a reason for revocation');
      return;
    }

    setRevoking(true);
    try {
      await certificateService.revokeCertificate(id, revokeReason);
      toast.success('Certificate revoked successfully');
      setRevokeDialogOpen(false);
      fetchCertificate();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to revoke certificate');
    } finally {
      setRevoking(false);
    }
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '60vh',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button component={Link} to="/certificates" startIcon={<ArrowBackIcon />}>
          Back to Certificates
        </Button>
      </Box>
    );
  }

  return (
    <>
      <Helmet>
        <title>Certificate Details - ChainVerify AI</title>
      </Helmet>

      <Box sx={{ mb: 3 }}>
        <Button
          component={Link}
          to="/certificates"
          startIcon={<ArrowBackIcon />}
          sx={{ mb: 2 }}
        >
          Back to Certificates
        </Button>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Box>
            <Typography variant="h4" fontWeight={700}>
              {certificate?.title || 'Certificate Details'}
            </Typography>
            <Box sx={{ mt: 1 }}>
              <Chip
                label={certificate?.status || 'pending'}
                color={statusColors[certificate?.status] || 'default'}
                sx={{ mr: 1 }}
              />
              <Chip
                label={certificate?.certificateType || 'Other'}
                variant="outlined"
              />
            </Box>
          </Box>
          {certificate?.status === 'verified' && (
            <Button
              variant="outlined"
              color="error"
              onClick={() => setRevokeDialogOpen(true)}
            >
              Revoke Certificate
            </Button>
          )}
        </Box>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Certificate Information
              </Typography>
              <List>
                <ListItem>
                  <ListItemIcon>
                    <PersonIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="Holder Name"
                    secondary={certificate?.holderName || 'Not specified'}
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <EmailIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="Holder Email"
                    secondary={certificate?.holderEmail || 'Not specified'}
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <CalendarTodayIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="Issue Date"
                    secondary={
                      certificate?.createdAt
                        ? new Date(certificate.createdAt).toLocaleString()
                        : 'Not specified'
                    }
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <VerifiedUserIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary="Issuer"
                    secondary={certificate?.issuer?.name || 'Not specified'}
                  />
                </ListItem>
              </List>

              <Divider sx={{ my: 2 }} />

              <Typography variant="h6" gutterBottom>
                Description
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {certificate?.description || 'No description provided.'}
              </Typography>
            </CardContent>
          </Card>

          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <LinkIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Blockchain Information
              </Typography>

              <Box sx={{ backgroundColor: 'grey.100', p: 2, borderRadius: 2, mb: 2 }}>
                <Typography variant="caption" color="text.secondary">
                  Certificate Hash
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}
                >
                  {certificate?.hash || 'N/A'}
                </Typography>
              </Box>

              {certificate?.blockchain && (
                <Box sx={{ backgroundColor: 'grey.100', p: 2, borderRadius: 2 }}>
                  <Typography variant="caption" color="text.secondary">
                    Transaction Hash
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}
                  >
                    {certificate.blockchain.transactionHash || 'Pending...'}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>

          {certificate?.aiAnalysis && (
            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  <SecurityIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                  AI Analysis Report
                </Typography>

                <Box
                  sx={{
                    backgroundColor: certificate.aiAnalysis.isAuthentic
                      ? 'success.light'
                      : 'warning.light',
                    p: 2,
                    borderRadius: 2,
                    mb: 2,
                  }}
                >
                  <Typography variant="body1" fontWeight={600}>
                    {certificate.aiAnalysis.isAuthentic
                      ? '✓ Document appears authentic'
                      : '⚠ Potential issues detected'}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    Confidence: {(certificate.aiAnalysis.confidence * 100).toFixed(1)}%
                  </Typography>
                </Box>

                <Typography variant="body2" color="text.secondary">
                  {certificate.aiAnalysis.summary || 'No detailed analysis available.'}
                </Typography>
              </CardContent>
            </Card>
          )}
        </Grid>

        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Typography variant="h6" gutterBottom>
                Verification QR Code
              </Typography>
              <Box sx={{ my: 2 }}>
                <QRCode
                  value={`${window.location.origin}/verify/${certificate?._id}`}
                  size={200}
                  level="H"
                  includeMargin
                />
              </Box>
              <Typography variant="caption" color="text.secondary">
                Scan to verify this certificate
              </Typography>
            </CardContent>
          </Card>

          <Card sx={{ mt: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Actions
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Button
                  component={Link}
                  to={`/verify/${certificate?._id}`}
                  variant="outlined"
                  fullWidth
                >
                  Verify Certificate
                </Button>
                <Button
                  variant="outlined"
                  fullWidth
                  onClick={() => {
                    navigator.clipboard.writeText(certificate?.hash || '');
                    toast.success('Hash copied to clipboard');
                  }}
                >
                  Copy Hash
                </Button>
                <Button
                  variant="outlined"
                  fullWidth
                  onClick={() => {
                    navigator.clipboard.writeText(
                      `${window.location.origin}/verify/${certificate?._id}`
                    );
                    toast.success('Verification link copied');
                  }}
                >
                  Copy Verification Link
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Revoke Dialog */}
      <Dialog open={revokeDialogOpen} onClose={() => setRevokeDialogOpen(false)}>
        <DialogTitle>Revoke Certificate</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            This action cannot be undone. The certificate will be marked as revoked
            on the blockchain.
          </Typography>
          <TextField
            fullWidth
            label="Reason for Revocation"
            value={revokeReason}
            onChange={(e) => setRevokeReason(e.target.value)}
            multiline
            rows={3}
            required
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRevokeDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleRevoke}
            color="error"
            variant="contained"
            disabled={revoking}
          >
            {revoking ? <CircularProgress size={24} /> : 'Revoke'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default CertificateDetail;
