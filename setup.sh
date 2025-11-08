#!/bin/bash

echo "🚀 Setting up Voice PDF Reader..."

# Check if .env exists
if [ ! -f .env ]; then
  echo "📝 Creating .env file from .env.example..."
  cp .env.example .env
  echo "⚠️  Please edit .env file and add your OPENAI_API_KEY"
  echo "    Optional: Add ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID for better voices"
else
  echo "✓ .env file already exists"
fi

# Create required directories
echo "📁 Creating required directories..."
mkdir -p uploads
mkdir -p public/audio
echo "✓ Directories created"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npx prisma generate

# Check if database is accessible
echo "🗄️  Checking database connection..."
if npx prisma db push --skip-generate 2>/dev/null; then
  echo "✓ Database connected and schema synced"
else
  echo "⚠️  Could not connect to database. Please ensure PostgreSQL is running."
  echo "   Run: docker run --name pdfvoice-pg -e POSTGRES_PASSWORD=pass -p 5432:5432 -d postgres"
  echo "   Or update DATABASE_URL in .env file"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit .env file and add your OPENAI_API_KEY"
echo "   (Optional: Add ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID for better voices)"
echo "2. Start PostgreSQL if not running"
echo "3. Run: npm run dev"
echo "4. Open: http://localhost:3000"
echo ""
echo "📖 See CONFIGURATION.md for all environment variable options"
echo ""

