# =============================================================================
# SBDMA-ICMS — Windows Local Autonomous Installer (On-Premise, Zero Internet)
# =============================================================================
$ErrorActionPreference = "Stop"

Write-Host "=== SBDMA-ICMS Local On-Premise Installer ===" -ForegroundColor Cyan

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "[!] Created .env from .env.example. Please update secrets before production use." -ForegroundColor Yellow
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js 20+ LTS is required. Please install Node.js 20 LTS offline installer."
}

Write-Host "[1/4] Generating Prisma Client..." -ForegroundColor Green
npx prisma generate

Write-Host "[2/4] Running Database Migrations (PostgreSQL 16)..." -ForegroundColor Green
npx prisma migrate deploy

Write-Host "[3/4] Seeding Reference Data..." -ForegroundColor Green
npm run prisma:seed

Write-Host "[4/4] Building Application..." -ForegroundColor Green
npm run build

Write-Host "=== Installation Complete! Run 'npm run start' to launch on http://0.0.0.0:3000 ===" -ForegroundColor Cyan
