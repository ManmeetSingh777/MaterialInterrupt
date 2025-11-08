# PowerShell setup script for Windows

Write-Host "🚀 Setting up Voice PDF Reader..." -ForegroundColor Cyan

# Check if .env exists
if (-Not (Test-Path .env)) {
  Write-Host "📝 Creating .env file from .env.example..." -ForegroundColor Yellow
  Copy-Item .env.example .env
  Write-Host "⚠️  Please edit .env file and add your OPENAI_API_KEY" -ForegroundColor Yellow
  Write-Host "    Optional: Add ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID for better voices" -ForegroundColor Yellow
} else {
  Write-Host "✓ .env file already exists" -ForegroundColor Green
}

# Create required directories
Write-Host "📁 Creating required directories..." -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path uploads | Out-Null
New-Item -ItemType Directory -Force -Path public/audio | Out-Null
Write-Host "✓ Directories created" -ForegroundColor Green

# Install dependencies
Write-Host "📦 Installing dependencies..." -ForegroundColor Cyan
npm install

# Generate Prisma client
Write-Host "🔧 Generating Prisma client..." -ForegroundColor Cyan
npx prisma generate

# Check if database is accessible
Write-Host "🗄️  Checking database connection..." -ForegroundColor Cyan
$dbCheck = npx prisma db push --skip-generate 2>&1
if ($LASTEXITCODE -eq 0) {
  Write-Host "✓ Database connected and schema synced" -ForegroundColor Green
} else {
  Write-Host "⚠️  Could not connect to database. Please ensure PostgreSQL is running." -ForegroundColor Yellow
  Write-Host "   Run: docker run --name pdfvoice-pg -e POSTGRES_PASSWORD=pass -p 5432:5432 -d postgres" -ForegroundColor Yellow
  Write-Host "   Or update DATABASE_URL in .env file" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Edit .env file and add your OPENAI_API_KEY"
Write-Host "   (Optional: Add ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID for better voices)"
Write-Host "2. Start PostgreSQL if not running"
Write-Host "3. Run: npm run dev"
Write-Host "4. Open: http://localhost:3000"
Write-Host ""
Write-Host "📖 See CONFIGURATION.md for all environment variable options" -ForegroundColor Cyan
Write-Host ""

