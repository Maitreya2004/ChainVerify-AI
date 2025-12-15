import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Chip,
  IconButton,
  TextField,
  InputAdornment,
  CircularProgress,
  Button,
  Menu,
  MenuItem,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import AddIcon from '@mui/icons-material/Add';
import certificateService from '../services/certificate.service';

const statusColors = {
  pending: 'warning',
  verified: 'success',
  revoked: 'error',
  analyzing: 'info',
};

const Certificates = () => {
  const [loading, setLoading] = useState(true);
  const [certificates, setCertificates] = useState([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearch] = useState('');
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedCert, setSelectedCert] = useState(null);

  useEffect(() => {
    fetchCertificates();
  }, []);

  const fetchCertificates = async () => {
    try {
      const response = await certificateService.getMyCertificates();
      setCertificates(response.data?.certificates || []);
    } catch (error) {
      console.error('Error fetching certificates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMenuOpen = (event, cert) => {
    setAnchorEl(event.currentTarget);
    setSelectedCert(cert);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedCert(null);
  };

  const filteredCertificates = certificates.filter(
    (cert) =>
      cert.holderName?.toLowerCase().includes(search.toLowerCase()) ||
      cert.title?.toLowerCase().includes(search.toLowerCase()) ||
      cert.hash?.toLowerCase().includes(search.toLowerCase())
  );

  const paginatedCertificates = filteredCertificates.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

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

  return (
    <>
      <Helmet>
        <title>My Certificates - ChainVerify AI</title>
      </Helmet>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700} gutterBottom>
            My Certificates
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage your issued and received certificates
          </Typography>
        </Box>
        <Button
          component={Link}
          to="/upload"
          variant="contained"
          startIcon={<AddIcon />}
        >
          Upload New
        </Button>
      </Box>

      <Card>
        <CardContent>
          <TextField
            fullWidth
            placeholder="Search certificates..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            }}
            sx={{ mb: 3 }}
          />

          {paginatedCertificates.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <Typography variant="h6" color="text.secondary" gutterBottom>
                No certificates found
              </Typography>
              <Button
                component={Link}
                to="/upload"
                variant="contained"
                sx={{ mt: 2 }}
              >
                Upload Your First Certificate
              </Button>
            </Box>
          ) : (
            <>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Title</TableCell>
                      <TableCell>Holder</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Date</TableCell>
                      <TableCell align="right">Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {paginatedCertificates.map((cert) => (
                      <TableRow key={cert._id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={500}>
                            {cert.title || 'Untitled Certificate'}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{
                              fontFamily: 'monospace',
                              display: 'block',
                              maxWidth: 200,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {cert.hash?.slice(0, 16)}...
                          </Typography>
                        </TableCell>
                        <TableCell>{cert.holderName || '-'}</TableCell>
                        <TableCell>
                          <Chip
                            label={cert.certificateType || 'Other'}
                            size="small"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={cert.status || 'pending'}
                            size="small"
                            color={statusColors[cert.status] || 'default'}
                          />
                        </TableCell>
                        <TableCell>
                          {cert.createdAt
                            ? new Date(cert.createdAt).toLocaleDateString()
                            : '-'}
                        </TableCell>
                        <TableCell align="right">
                          <IconButton
                            component={Link}
                            to={`/certificates/${cert._id}`}
                            size="small"
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={(e) => handleMenuOpen(e, cert)}
                          >
                            <MoreVertIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component="div"
                count={filteredCertificates.length}
                page={page}
                onPageChange={(e, newPage) => setPage(newPage)}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={(e) => {
                  setRowsPerPage(parseInt(e.target.value, 10));
                  setPage(0);
                }}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem
          component={Link}
          to={`/certificates/${selectedCert?._id}`}
          onClick={handleMenuClose}
        >
          View Details
        </MenuItem>
        <MenuItem
          component={Link}
          to={`/verify/${selectedCert?._id}`}
          onClick={handleMenuClose}
        >
          Verify
        </MenuItem>
        {selectedCert?.status === 'verified' && (
          <MenuItem onClick={handleMenuClose} sx={{ color: 'error.main' }}>
            Revoke
          </MenuItem>
        )}
      </Menu>
    </>
  );
};

export default Certificates;
