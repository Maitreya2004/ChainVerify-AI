import React from 'react';
import { Outlet, Link, Navigate } from 'react-router-dom';
import { Box, Container, Paper, Typography } from '@mui/material';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import { useAuth } from '../contexts/AuthContext';

const AuthLayout = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
        }}
      >
        Loading...
      </Box>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            mb: 4,
          }}
        >
          <Box
            component={Link}
            to="/"
            sx={{
              display: 'flex',
              alignItems: 'center',
              textDecoration: 'none',
              color: 'white',
              mb: 2,
            }}
          >
            <VerifiedUserIcon sx={{ fontSize: 48, mr: 1 }} />
            <Typography variant="h4" fontWeight={700}>
              ChainVerify AI
            </Typography>
          </Box>
          <Typography variant="body1" color="rgba(255,255,255,0.8)">
            Blockchain-Based Certificate Verification
          </Typography>
        </Box>

        <Paper
          elevation={6}
          sx={{
            p: 4,
            borderRadius: 3,
          }}
        >
          <Outlet />
        </Paper>

        <Typography
          variant="body2"
          color="rgba(255,255,255,0.7)"
          align="center"
          sx={{ mt: 4 }}
        >
          © {new Date().getFullYear()} ChainVerify AI. All rights reserved.
        </Typography>
      </Container>
    </Box>
  );
};

export default AuthLayout;
