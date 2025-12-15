# ChainVerify AI - Start All Services Script
# Starts all services in separate terminal windows

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "   ChainVerify AI - Starting Services" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

$projectRoot = Split-Path -Parent $PSScriptRoot

# Start Hardhat local blockchain
Write-Host "Starting Hardhat local blockchain..." -ForegroundColor Yellow
Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\blockchain'; npx hardhat node" -WindowStyle Normal

Start-Sleep -Seconds 5

# Deploy contracts
Write-Host "Deploying smart contracts..." -ForegroundColor Yellow
Set-Location -Path "$projectRoot\blockchain"
npx hardhat run scripts/deploy.js --network localhost
Set-Location -Path $projectRoot

# Start AI Module
Write-Host "Starting AI Module..." -ForegroundColor Yellow
Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\ai-module'; python api/app.py" -WindowStyle Normal

Start-Sleep -Seconds 3

# Start Backend
Write-Host "Starting Backend server..." -ForegroundColor Yellow
Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\backend'; npm run dev" -WindowStyle Normal

Start-Sleep -Seconds 3

# Start Frontend
Write-Host "Starting Frontend..." -ForegroundColor Yellow
Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd '$projectRoot\frontend'; npm start" -WindowStyle Normal

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "   All Services Started!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Services running at:" -ForegroundColor Yellow
Write-Host "  - Frontend:    http://localhost:3000" -ForegroundColor White
Write-Host "  - Backend:     http://localhost:5000" -ForegroundColor White
Write-Host "  - AI Module:   http://localhost:5001" -ForegroundColor White
Write-Host "  - Blockchain:  http://localhost:8545" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to exit this window (services will continue running)..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
