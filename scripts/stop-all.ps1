# ChainVerify AI - Stop All Services Script
# Stops all running ChainVerify services

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "   ChainVerify AI - Stopping Services" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan

# Stop Node.js processes (backend, frontend, hardhat)
Write-Host "Stopping Node.js processes..." -ForegroundColor Yellow
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force

# Stop Python processes (AI module)
Write-Host "Stopping Python processes..." -ForegroundColor Yellow
Get-Process -Name "python" -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "*ai-module*" } | Stop-Process -Force

Write-Host ""
Write-Host "All services stopped." -ForegroundColor Green
