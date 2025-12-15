# ChainVerify AI 🔗🤖

## Blockchain-Based Certificate Verification System with AI Forgery Detection

A comprehensive three-layer hybrid system using **AI + Blockchain + Cloud** for secure certificate verification and forgery detection.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-green.svg)
![Python](https://img.shields.io/badge/python-%3E%3D3.9-blue.svg)

---

## 🎯 Problem Statement

In today's digital world, certificates such as academic degrees, experience letters, IDs, and licenses are frequently exchanged online. However:

- Many institutions still use paper-based or easily editable digital certificates
- Photoshop and editing tools make it easy to forge certificates
- Employers and universities struggle to verify authenticity quickly
- Traditional verification depends on contacting institutions manually → slow & unreliable
- No unified platform exists that can automatically detect tampering AND ensure secure blockchain verification

## 💡 Solution

ChainVerify AI provides a **three-layer hybrid system**:

### ⭐ Layer 1: AI Forgery Detection Module
- Detects image manipulation and tampered text/photos/watermarks
- Uses OCR to extract and analyze certificate text
- Compares fonts, colors, and patterns
- Outputs "Authentic" or "Manipulated" with confidence score

### ⭐ Layer 2: Blockchain Verification Layer
- Generates unique SHA-256 hash of certificates
- Stores hash on Ethereum blockchain (immutable)
- Future verification compares uploaded certificate hash with blockchain hash
- Tamper-proof and decentralized

### ⭐ Layer 3: Cloud Storage + Web App
- Clean web portal for users and verifiers
- QR code generation for instant verification
- Secure cloud storage for certificates

---

## 🏗️ Project Structure

```
ChainVerify AI/
├── frontend/                 # React.js frontend application
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Page components
│   │   ├── services/         # API services
│   │   ├── contexts/         # React contexts
│   │   └── utils/            # Utility functions
│   └── public/
├── backend/                  # Node.js Express backend
│   ├── src/
│   │   ├── controllers/      # Route controllers
│   │   ├── routes/           # API routes
│   │   ├── services/         # Business logic
│   │   ├── middleware/       # Custom middleware
│   │   ├── models/           # Database models
│   │   └── utils/            # Utility functions
│   └── config/
├── ai-module/                # Python AI forgery detection
│   ├── src/
│   │   ├── detection/        # Forgery detection algorithms
│   │   ├── ocr/              # OCR processing
│   │   ├── models/           # ML models
│   │   └── utils/            # Helper functions
│   ├── api/                  # Flask API
│   └── tests/
├── blockchain/               # Solidity smart contracts
│   ├── contracts/            # Smart contracts
│   ├── scripts/              # Deployment scripts
│   ├── test/                 # Contract tests
│   └── migrations/
└── docs/                     # Documentation
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React.js, Tailwind CSS, Axios, React Router |
| **Backend** | Node.js, Express.js, MongoDB, JWT |
| **AI Module** | Python, TensorFlow/Keras, OpenCV, Tesseract OCR, Flask |
| **Blockchain** | Solidity, Ethereum, Ganache, Web3.js, Truffle/Hardhat |
| **Cloud** | AWS S3 / Firebase Storage |

---

## 🔄 System Flow

```
1. User uploads certificate
         ↓
2. AI Model checks for tampering
         ↓
3. If authentic → system generates SHA-256 hash
         ↓
4. Hash stored on blockchain (immutable record)
         ↓
5. Certificate stored on Cloud
         ↓
6. System generates verification QR code/ID
         ↓
7. Anyone can verify later by:
   - Uploading certificate again OR
   - Scanning QR → match hash on blockchain
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js >= 18.0.0
- Python >= 3.9
- MongoDB
- Ganache (for local blockchain)
- Tesseract OCR

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/chainverify-ai.git
   cd chainverify-ai
   ```

2. **Install Backend Dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies**
   ```bash
   cd frontend
   npm install
   ```

4. **Install AI Module Dependencies**
   ```bash
   cd ai-module
   pip install -r requirements.txt
   ```

5. **Install Blockchain Dependencies**
   ```bash
   cd blockchain
   npm install
   ```

6. **Configure Environment Variables**
   ```bash
   # Copy example env files
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   cp ai-module/.env.example ai-module/.env
   ```

7. **Start Ganache** (Local Blockchain)
   ```bash
   ganache-cli
   ```

8. **Deploy Smart Contracts**
   ```bash
   cd blockchain
   npx hardhat run scripts/deploy.js --network localhost
   ```

9. **Start All Services**
   ```bash
   # Terminal 1: Backend
   cd backend && npm run dev

   # Terminal 2: Frontend
   cd frontend && npm start

   # Terminal 3: AI Module
   cd ai-module && python api/app.py
   ```

---

## 📖 API Documentation

### Backend API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | User login |
| POST | `/api/certificates/upload` | Upload certificate |
| GET | `/api/certificates/:id` | Get certificate details |
| POST | `/api/certificates/verify` | Verify certificate |
| GET | `/api/certificates/user/:userId` | Get user's certificates |

### AI Module API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analyze` | Analyze certificate for forgery |
| POST | `/api/ocr` | Extract text from certificate |
| GET | `/api/health` | Health check |

---

## 🔐 Security Features

- JWT-based authentication
- Blockchain immutability
- SHA-256 hashing
- Input validation and sanitization
- Rate limiting
- CORS protection

---

## 🧪 Testing

```bash
# Backend tests
cd backend && npm test

# AI Module tests
cd ai-module && pytest

# Smart Contract tests
cd blockchain && npx hardhat test
```

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👥 Contributors

- Your Name - Initial work

---

## 🙏 Acknowledgments

- OpenCV community
- Ethereum Foundation
- TensorFlow team
