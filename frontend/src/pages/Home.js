import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Box,
  Button,
  Container,
  Grid,
  Typography,
  Card,
  CardContent,
} from '@mui/material';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import SecurityIcon from '@mui/icons-material/Security';
import SpeedIcon from '@mui/icons-material/Speed';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import SearchIcon from '@mui/icons-material/Search';
import LinkIcon from '@mui/icons-material/Link';

const features = [
  {
    icon: <SecurityIcon sx={{ fontSize: 48, color: 'primary.main' }} />,
    title: 'AI Forgery Detection',
    description:
      'Advanced machine learning algorithms detect tampering, manipulation, and fake certificates with high accuracy.',
  },
  {
    icon: <LinkIcon sx={{ fontSize: 48, color: 'primary.main' }} />,
    title: 'Blockchain Verification',
    description:
      'Immutable blockchain storage ensures certificate integrity and provides permanent, tamper-proof records.',
  },
  {
    icon: <SpeedIcon sx={{ fontSize: 48, color: 'primary.main' }} />,
    title: 'Instant Verification',
    description:
      'Verify any certificate in seconds using our advanced hash-matching and blockchain verification system.',
  },
];

const steps = [
  {
    icon: <CloudUploadIcon sx={{ fontSize: 32 }} />,
    title: 'Upload Certificate',
    description: 'Upload your certificate document (PDF, JPG, PNG)',
  },
  {
    icon: <SecurityIcon sx={{ fontSize: 32 }} />,
    title: 'AI Analysis',
    description: 'Our AI analyzes the document for signs of tampering',
  },
  {
    icon: <LinkIcon sx={{ fontSize: 32 }} />,
    title: 'Blockchain Storage',
    description: 'Certificate hash is stored on Ethereum blockchain',
  },
  {
    icon: <SearchIcon sx={{ fontSize: 32 }} />,
    title: 'Easy Verification',
    description: 'Anyone can verify authenticity using the unique hash',
  },
];

const Home = () => {
  return (
    <>
      <Helmet>
        <title>ChainVerify AI - Blockchain Certificate Verification</title>
        <meta
          name="description"
          content="Verify certificate authenticity using AI forgery detection and blockchain technology. Secure, fast, and reliable."
        />
      </Helmet>

      {/* Hero Section */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
          color: 'white',
          py: { xs: 8, md: 12 },
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography
                variant="h2"
                component="h1"
                fontWeight={700}
                gutterBottom
                sx={{ fontSize: { xs: '2rem', md: '3rem' } }}
              >
                Verify Certificates with AI & Blockchain
              </Typography>
              <Typography
                variant="h6"
                sx={{ mb: 4, opacity: 0.9, fontWeight: 400 }}
              >
                Protect against fake certificates using cutting-edge AI forgery
                detection and immutable blockchain verification.
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  component={Link}
                  to="/verify"
                  variant="contained"
                  size="large"
                  sx={{
                    backgroundColor: 'white',
                    color: 'primary.main',
                    '&:hover': {
                      backgroundColor: 'grey.100',
                    },
                  }}
                >
                  Verify Certificate
                </Button>
                <Button
                  component={Link}
                  to="/register"
                  variant="outlined"
                  size="large"
                  sx={{
                    borderColor: 'white',
                    color: 'white',
                    '&:hover': {
                      borderColor: 'white',
                      backgroundColor: 'rgba(255,255,255,0.1)',
                    },
                  }}
                >
                  Get Started
                </Button>
              </Box>
            </Grid>
            <Grid
              item
              xs={12}
              md={6}
              sx={{ display: 'flex', justifyContent: 'center' }}
            >
              <VerifiedUserIcon
                sx={{
                  fontSize: { xs: 200, md: 300 },
                  opacity: 0.3,
                }}
              />
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Typography
          variant="h3"
          component="h2"
          align="center"
          fontWeight={700}
          gutterBottom
        >
          Why Choose ChainVerify AI?
        </Typography>
        <Typography
          variant="body1"
          align="center"
          color="text.secondary"
          sx={{ mb: 6, maxWidth: 600, mx: 'auto' }}
        >
          Our platform combines the power of artificial intelligence and
          blockchain technology to provide unmatched certificate verification.
        </Typography>
        <Grid container spacing={4}>
          {features.map((feature, index) => (
            <Grid item xs={12} md={4} key={index}>
              <Card
                sx={{
                  height: '100%',
                  textAlign: 'center',
                  transition: 'transform 0.2s',
                  '&:hover': {
                    transform: 'translateY(-4px)',
                  },
                }}
              >
                <CardContent sx={{ p: 4 }}>
                  <Box sx={{ mb: 2 }}>{feature.icon}</Box>
                  <Typography variant="h5" component="h3" gutterBottom>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* How It Works Section */}
      <Box sx={{ backgroundColor: 'grey.100', py: 8 }}>
        <Container maxWidth="lg">
          <Typography
            variant="h3"
            component="h2"
            align="center"
            fontWeight={700}
            gutterBottom
          >
            How It Works
          </Typography>
          <Typography
            variant="body1"
            align="center"
            color="text.secondary"
            sx={{ mb: 6, maxWidth: 600, mx: 'auto' }}
          >
            Our simple 4-step process ensures your certificates are verified and
            stored securely on the blockchain.
          </Typography>
          <Grid container spacing={3}>
            {steps.map((step, index) => (
              <Grid item xs={12} sm={6} md={3} key={index}>
                <Card
                  sx={{
                    height: '100%',
                    textAlign: 'center',
                    position: 'relative',
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box
                      sx={{
                        width: 64,
                        height: 64,
                        borderRadius: '50%',
                        backgroundColor: 'primary.light',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mx: 'auto',
                        mb: 2,
                      }}
                    >
                      {step.icon}
                    </Box>
                    <Typography
                      variant="caption"
                      color="primary"
                      fontWeight={600}
                    >
                      STEP {index + 1}
                    </Typography>
                    <Typography variant="h6" component="h3" gutterBottom>
                      {step.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {step.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box sx={{ py: 8 }}>
        <Container maxWidth="md">
          <Card
            sx={{
              background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
              color: 'white',
              textAlign: 'center',
              p: { xs: 4, md: 6 },
            }}
          >
            <Typography variant="h4" fontWeight={700} gutterBottom>
              Ready to Secure Your Certificates?
            </Typography>
            <Typography variant="body1" sx={{ mb: 4, opacity: 0.9 }}>
              Join thousands of institutions and individuals who trust ChainVerify
              AI for certificate verification.
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
              <Button
                component={Link}
                to="/register"
                variant="contained"
                size="large"
                sx={{
                  backgroundColor: 'white',
                  color: 'primary.main',
                  '&:hover': {
                    backgroundColor: 'grey.100',
                  },
                }}
              >
                Create Account
              </Button>
              <Button
                component={Link}
                to="/verify"
                variant="outlined"
                size="large"
                sx={{
                  borderColor: 'white',
                  color: 'white',
                  '&:hover': {
                    borderColor: 'white',
                    backgroundColor: 'rgba(255,255,255,0.1)',
                  },
                }}
              >
                Verify Now
              </Button>
            </Box>
          </Card>
        </Container>
      </Box>
    </>
  );
};

export default Home;
