# ChainVerify AI - Complete Setup Guide

This guide provides detailed instructions for setting up the ChainVerify AI system on your local development environment.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Configuration](#configuration)
4. [Running the Application](#running-the-application)
5. [Deployment](#deployment)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

| Software | Version | Download Link |
|----------|---------|---------------|
| Node.js | >= 18.0.0 | https://nodejs.org/ |
| Python | >= 3.9 | https://python.org/ |
| MongoDB | >= 6.0 | https://mongodb.com/try/download/community |
| Git | Latest | https://git-scm.com/ |

### Optional Software

| Software | Purpose |
|----------|---------|
| VS Code | Recommended IDE |
| MongoDB Compass | MongoDB GUI |
| Postman | API Testing |

### System Requirements

- **OS**: Windows 10+, macOS 10.15+, or Linux (Ubuntu 20.04+)
- **RAM**: Minimum 8GB, Recommended 16GB
- **Storage**: At least 5GB free space
- **CPU**: Multi-core processor recommended

---

## Installation

### Quick Setup (Windows)

1. Open PowerShell as Administrator
2. Navigate to the project directory
3. Run the setup script:
   ```powershell
   .\scripts\setup.ps1
   ```

### Manual Installation

#### Step 1: Install Blockchain Dependencies

```bash
cd blockchain
npm install
```

#### Step 2: Install Backend Dependencies

```bash
cd backend
npm install
```

#### Step 3: Install Frontend Dependencies

```bash
cd frontend
npm install
```

#### Step 4: Install AI Module Dependencies

```bash
cd ai-module
pip install -r requirements.txt
```

#### Step 5: Install Tesseract OCR (Required for AI Module)

**Windows:**
1. Download installer from: https://github.com/UB-Mannheim/tesseract/wiki
2. Run installer and note the installation path
3. Add to PATH environment variable

**macOS:**
```bash
brew install tesseract
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt-get install tesseract-ocr
```

---

## Configuration

### Environment Variables

Copy the example environment files:

```bash
# Windows (PowerShell)
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
copy ai-module\.env.example ai-module\.env
copy blockchain\.env.example blockchain\.env

# macOS/Linux
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cp ai-module/.env.example ai-module/.env
cp blockchain/.env.example blockchain/.env
```

### Backend Configuration (backend/.env)

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/chainverify

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# AI Module
AI_SERVICE_URL=http://localhost:5001

# Blockchain
ETHEREUM_RPC_URL=http://localhost:8545
CONTRACT_ADDRESS=<deployed-contract-address>
WALLET_PRIVATE_KEY=<your-wallet-private-key>

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads
```

### Frontend Configuration (frontend/.env)

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_BLOCKCHAIN_NETWORK=localhost
REACT_APP_CONTRACT_ADDRESS=<deployed-contract-address>
```

### AI Module Configuration (ai-module/.env)

```env
FLASK_ENV=development
FLASK_DEBUG=1
HOST=0.0.0.0
PORT=5001
MAX_CONTENT_LENGTH=16777216
TESSERACT_CMD=tesseract
```

### Blockchain Configuration (blockchain/.env)

```env
SEPOLIA_URL=https://eth-sepolia.g.alchemy.com/v2/your-api-key
PRIVATE_KEY=your-wallet-private-key
ETHERSCAN_API_KEY=your-etherscan-api-key
```

---

## Running the Application

### Development Mode

#### Option 1: Using the Start Script (Windows)

```powershell
.\scripts\start-all.ps1
```

#### Option 2: Manual Start (All Platforms)

Open 5 separate terminal windows:

**Terminal 1: MongoDB** (if not running as service)
```bash
mongod
```

**Terminal 2: Hardhat Local Blockchain**
```bash
cd blockchain
npx hardhat node
```

**Terminal 3: Deploy Smart Contracts**
```bash
cd blockchain
npx hardhat run scripts/deploy.js --network localhost
```
> Note the deployed contract address and update your .env files

**Terminal 4: AI Module**
```bash
cd ai-module
python api/app.py
```

**Terminal 5: Backend**
```bash
cd backend
npm run dev
```

**Terminal 6: Frontend**
```bash
cd frontend
npm start
```

### Access Points

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:5000 |
| AI Module | http://localhost:5001 |
| Blockchain RPC | http://localhost:8545 |

---

## Deployment

### Production Deployment Checklist

1. **Security**
   - [ ] Change all default passwords and secrets
   - [ ] Enable HTTPS
   - [ ] Configure proper CORS origins
   - [ ] Set NODE_ENV=production

2. **Database**
   - [ ] Use MongoDB Atlas or dedicated MongoDB server
   - [ ] Enable authentication
   - [ ] Set up backups

3. **Blockchain**
   - [ ] Deploy to testnet first (Sepolia, Goerli)
   - [ ] Then deploy to mainnet
   - [ ] Verify contract on Etherscan

4. **AI Module**
   - [ ] Use gunicorn or uWSGI for production
   - [ ] Configure proper logging

5. **Frontend**
   - [ ] Build production bundle: `npm run build`
   - [ ] Deploy to CDN or static hosting

### Docker Deployment (Coming Soon)

Docker configuration will be added in future updates.

---

## Troubleshooting

### Common Issues

#### MongoDB Connection Error

```
Error: connect ECONNREFUSED 127.0.0.1:27017
```

**Solution:** Make sure MongoDB is running:
```bash
# Windows
net start MongoDB

# macOS/Linux
sudo systemctl start mongod
```

#### Tesseract Not Found

```
Error: tesseract is not installed or not in PATH
```

**Solution:** Install Tesseract and add to PATH. See installation instructions above.

#### Hardhat Network Error

```
Error: could not detect network
```

**Solution:** Make sure Hardhat node is running:
```bash
cd blockchain
npx hardhat node
```

#### Contract Address Not Set

```
Error: Contract address is not configured
```

**Solution:** 
1. Deploy the contract: `npx hardhat run scripts/deploy.js --network localhost`
2. Copy the contract address from the output
3. Update CONTRACT_ADDRESS in both backend/.env and frontend/.env

#### Port Already in Use

```
Error: listen EADDRINUSE :::5000
```

**Solution:** Kill the process using the port:
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :5000
kill -9 <PID>
```

### Getting Help

If you encounter issues not covered here:

1. Check the console logs for detailed error messages
2. Review the GitHub Issues page
3. Create a new issue with:
   - Operating system and version
   - Node.js and Python versions
   - Complete error message
   - Steps to reproduce

---

## Project Structure Reference

```
ChainVerify AI/
├── frontend/                 # React.js frontend
│   ├── src/
│   │   ├── pages/           # Page components
│   │   ├── layouts/         # Layout components
│   │   ├── contexts/        # React contexts (Auth)
│   │   ├── services/        # API services
│   │   └── theme.js         # MUI theme
│   └── public/
├── backend/                  # Node.js Express backend
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── middleware/      # Auth, error handling
│   │   └── models/          # MongoDB schemas
├── ai-module/                # Python Flask AI service
│   ├── api/                 # Flask API
│   └── src/
│       ├── detection/       # Forgery detection
│       ├── ocr/             # Text extraction
│       └── utils/           # Helpers
├── blockchain/              # Hardhat project
│   ├── contracts/           # Solidity contracts
│   ├── scripts/             # Deployment scripts
│   └── test/                # Contract tests
└── scripts/                 # Setup/utility scripts
```

---

## Next Steps

After setup:

1. **Create an account** at http://localhost:3000/register
2. **Upload a test certificate** through the dashboard
3. **Verify the certificate** on the verification page
4. **Run tests** to ensure everything works:
   ```bash
   cd blockchain && npx hardhat test
   cd backend && npm test
   cd ai-module && pytest
   ```

Happy coding! 🚀
