# MaterialInterrupt

AI-powered book reading experience with voice Q&A and audio synchronization.

## Features

- 📚 **Read & Listen**: Synchronized text highlighting with audio narration
- 🎙️ **Voice Q&A**: Ask questions while reading using voice commands
- 🤖 **Smart Answers**: Context-aware responses using RAG (Retrieval Augmented Generation)
- ⚡ **Real-time Streaming**: Ultra-fast TTS with Cartesia WebSocket (sub-3s response time)
- 📖 **Catalog System**: Admin pipeline for book ingestion with 10-step processing

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Prisma ORM, PostgreSQL
- **AI Services**:
  - Groq (`llama-3.3-70b-versatile`) - LLM for Q&A
  - Groq Whisper - Speech-to-Text
  - Cartesia Sonic 3 - Text-to-Speech (WebSocket streaming)
  - OpenAI GPT-4o-mini - Fallback LLM
  - OpenAI TTS-1 - Book audio generation
- **Voice Detection**: @ricky0123/vad-web

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database
- API Keys:
  - Groq API Key
  - Cartesia API Key
  - OpenAI API Key

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your API keys

# Set up database
npx prisma generate
npx prisma db push

# Run development server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

## Environment Variables

```env
# Database
DATABASE_URL="postgresql://..."

# AI Services
GROQ_API_KEY="gsk_..."
NEXT_PUBLIC_CARTESIA_API_KEY="..."
OPENAI_API_KEY="sk-..."

# Voice IDs (Cartesia)
CARTESIA_VOICE_MALE1="..."
CARTESIA_VOICE_MALE2="..."
CARTESIA_VOICE_FEMALE1="..."
CARTESIA_VOICE_FEMALE2="..."
```

## Usage

### Reading a Book

1. Upload a PDF or EPUB file
2. Wait for processing (chapter detection, audio generation, analysis)
3. Click "Read" to start
4. Text highlights automatically sync with audio

### Voice Q&A

1. While reading, enable microphone access
2. Speak your question (system auto-detects speech)
3. Get an intelligent answer with voice response in ~3 seconds
4. Reading resumes automatically from where you left off

### Admin Catalog

Navigate to `/admin/catalog` to:
- Upload new books
- Monitor 10-step ingestion pipeline
- Review chapters, summaries, and analysis
- Approve and publish books

## Performance

- **First Audio Response**: < 3 seconds (STT + LLM + TTS)
- **Answer Quality**: Context-aware with conversation memory
- **Cost-Optimized**: Groq (LLM/STT) + Cartesia (TTS) for 95% cost reduction vs OpenAI

## Project Structure

```
MaterialInterrupt/
├── app/                    # Next.js pages & API routes
│   ├── documents/[id]/    # Book reader page
│   ├── admin/catalog/     # Admin catalog UI
│   └── api/               # Backend endpoints
├── components/            # React components
├── lib/                   # Core libraries
│   ├── cartesia-streaming.ts  # WebSocket TTS client
│   ├── streaming-qa.ts        # Q&A pipeline
│   ├── groq.ts               # Groq API client
│   ├── catalog-ingestion.ts  # Book processing
│   └── retrieval/            # RAG context retrieval
├── prisma/                # Database schema
└── public/audio/          # Generated audio files
```

## License

MIT

## Credits

Built with ❤️ by ManmeetSingh777
