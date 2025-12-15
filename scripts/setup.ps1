# ChainVerify AI - Windows Setup Script
# Run this script as Administrator in PowerShell

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "   ChainVerify AI - Setup Script" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Check if running as administrator
$currentPrincipal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
if (-not $currentPrincipal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Warning: Not running as Administrator. Some operations may fail." -ForegroundColor Yellow
}

# Function to check if a command exists
function Test-Command($cmdname) {
    return [bool](Get-Command -Name $cmdname -ErrorAction SilentlyContinue)
}

Write-Host "Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
if (Test-Command "node") {
    $nodeVersion = node -v
    Write-Host "[OK] Node.js installed: $nodeVersion" -ForegroundColor Green
} else {
    Write-Host "[MISSING] Node.js is not installed. Please install from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check Python
if (Test-Command "python") {
    $pythonVersion = python --version
    Write-Host "[OK] Python installed: $pythonVersion" -ForegroundColor Green
} else {
    Write-Host "[MISSING] Python is not installed. Please install from https://python.org/" -ForegroundColor Red
    exit 1
}

# Check MongoDB
if (Test-Command "mongod") {
    Write-Host "[OK] MongoDB installed" -ForegroundColor Green
} else {
    Write-Host "[WARNING] MongoDB CLI not found in PATH. Make sure MongoDB is running." -ForegroundColor Yellow
}

# Setup environment files
Write-Host ""
Write-Host "Setting up environment files..." -ForegroundColor Yellow

# Copy .env.example files to .env
if (-not (Test-Path "backend\.env")) {
    Copy-Item "backend\.env.example" "backend\.env"
    Write-Host "[OK] Created backend/.env" -ForegroundColor Green
}

if (-not (Test-Path "frontend\.env")) {
    Copy-Item "frontend\.env.example" "frontend\.env"
    Write-Host "[OK] Created frontend/.env" -ForegroundColor Green
}

if (-not (Test-Path "ai-module\.env")) {
    Copy-Item "ai-module\.env.example" "ai-module\.env"
    Write-Host "[OK] Created ai-module/.env" -ForegroundColor Green
}

if (-not (Test-Path "blockchain\.env")) {
    Copy-Item "blockchain\.env.example" "blockchain\.env"
    Write-Host "[OK] Created blockchain/.env" -ForegroundColor Green
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "   Setup Complete!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Start MongoDB: mongod"
Write-Host "2. Start local blockchain: cd blockchain && npx hardhat node"
Write-Host "3. Deploy contracts: cd blockchain && npx hardhat run scripts/deploy.js --network localhost"
Write-Host "4. Start AI module: cd ai-module && python api/app.py"
Write-Host "5. Start backend: cd backend && npm run dev"
Write-Host "6. Start frontend: cd frontend && npm start"
Write-Host ""
Write-Host "Or use the start-all script to run everything at once."
Write-Host ""
