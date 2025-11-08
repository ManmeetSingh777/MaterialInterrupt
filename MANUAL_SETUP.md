# Manual Setup - What YOU Need to Do

This checklist covers everything you need to set up **outside the code** before the app will work.

---

## 📋 Setup Checklist

### ☑️ 1. Supabase Database (Required)

**What:** PostgreSQL database hosted on Supabase

**Why:** Stores documents, paragraphs, chapters, and cached audio segments

**Steps:**

1. **Create Supabase Account**
   - Go to https://supabase.com
   - Sign up (free tier is fine)
   - Create a new project

2. **Get Database Connection String**
   - In Supabase dashboard → Settings → Database
   - Copy the "Connection string" (not "Connection pooling")
   - It looks like: `postgresql://postgres.[ref]:[password]@[region].pooler.supabase.com:5432/postgres`

3. **Add to .env**
   ```env
   DATABASE_URL=postgresql://postgres.[your-ref]:[your-password]@[region].pooler.supabase.com:5432/postgres
   ```

4. **Important:** Replace `[password]` with your actual database password (from project creation)

**Time:** 5 minutes

---

### ☑️ 2. OpenAI API Key (Required)

**What:** API key for GPT-4o-mini, Whisper, and TTS

**Why:** Powers all AI features (summaries, Q&A, speech recognition, text-to-speech)

**Steps:**

1. **Get API Key**
   - Go to https://platform.openai.com/api-keys
   - Sign in or create account
   - Click "Create new secret key"
   - Copy the key (starts with `sk-proj-...` or `sk-...`)

2. **Add Credits**
   - Go to https://platform.openai.com/account/billing
   - Add payment method
   - Add at least $5 credits (recommended: $10-20 for testing)

3. **Add to .env**
   ```env
   OPENAI_API_KEY=sk-proj-your-actual-key-here
   ```

**Cost Estimate:**
- Small PDF (10 pages): ~$0.10-0.20
- Medium PDF (50 pages): ~$0.50-1.00
- Large PDF (200 pages): ~$2.00-4.00

**Time:** 5 minutes

---

### ☑️ 3. ElevenLabs (Optional - Better Voices)

**What:** High-quality text-to-speech API

**Why:** Much better audiobook voices than OpenAI (sounds more natural)

**When to use:** 
- ✅ If voice quality matters (audiobook experience)
- ✅ If you have budget (~2-3x more expensive than OpenAI TTS)
- ❌ Skip for MVP/testing

**Steps:**

1. **Create Account**
   - Go to https://elevenlabs.io
   - Sign up (free tier gives 10,000 chars/month)
   - Upgrade to paid if needed

2. **Get API Key**
   - Dashboard → Profile (top right) → API Keys
   - Copy your API key

3. **Choose a Voice**
   - Go to Voice Library
   - Click any voice → copy the Voice ID
   - **Recommended for audiobooks:**
     - `21m00Tcm4TlvDq8ikWAM` - Rachel (clear, professional)
     - `EXAVITQu4vr4xnSDxMaL` - Bella (warm, friendly)
     - `AZnzlk1XvdvUeBnXmlld` - Domi (expressive)

4. **Add to .env**
   ```env
   ELEVENLABS_API_KEY=your-elevenlabs-key
   ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
   ```

5. **Restart app** - it will automatically use ElevenLabs

**Cost Estimate:**
- Small PDF: ~$0.30-0.50
- Medium PDF: ~$1.50-3.00
- Large PDF: ~$6.00-12.00

**Time:** 10 minutes

---

### ☑️ 4. Install Dependencies

**What:** Node.js packages

**Steps:**

```bash
npm install
```

**Time:** 2 minutes

---

### ☑️ 5. Initialize Database

**What:** Create tables in Supabase

**Steps:**

```bash
npx prisma generate
npx prisma migrate dev --name init
```

**What this does:**
- Connects to your Supabase database
- Creates 4 tables: Document, Paragraph, Chapter, ChapterAudioSegment
- Sets up indexes and relationships

**Expected output:**
```
✔ Generated Prisma Client
✔ Applied migration: init
```

**Time:** 1 minute

---

### ☑️ 6. Create .env File

**What:** Configuration file with all your secrets

**Steps:**

1. **Copy template**
   ```bash
   cp .env.example .env
   ```

2. **Fill in values** (edit `.env` file):
   ```env
   # Required
   OPENAI_API_KEY=sk-proj-your-key-here
   DATABASE_URL=postgresql://postgres.[ref]:[password]@[region].pooler.supabase.com:5432/postgres
   
   # Optional (defaults work fine)
   UPLOAD_DIR=./uploads
   AUDIO_DIR=./public/audio
   OPENAI_LLM_MODEL=gpt-4o-mini
   OPENAI_TTS_MODEL=tts-1
   OPENAI_STT_MODEL=whisper-1
   AUDIO_SEGMENT_MAX_CHARS=1600
   
   # Optional (better voices)
   ELEVENLABS_API_KEY=
   ELEVENLABS_VOICE_ID=
   ```

3. **Save file**

**Time:** 3 minutes

---

### ☑️ 7. Grant Microphone Permission

**What:** Browser permission to access microphone

**When:** First time you open document page

**Steps:**

1. Open app in browser
2. Upload a PDF
3. Browser shows permission prompt
4. Click "Allow"

**Important:**
- Required for voice interruption
- Can't be done programmatically
- Must use localhost or HTTPS

**Time:** 1 second

---

## 🎯 Quick Setup (TL;DR)

**Minimum to get running:**

1. ✅ Supabase: Create project → copy DATABASE_URL
2. ✅ OpenAI: Get API key → add credits → copy key
3. ✅ Create `.env` with both values
4. ✅ Run: `npm install`
5. ✅ Run: `npx prisma migrate dev --name init`
6. ✅ Run: `npm run dev`
7. ✅ Allow microphone when prompted

**Time:** 15 minutes total

---

## 🔐 Environment Variables Reference

### Required (2)
```env
OPENAI_API_KEY=sk-proj-...           # From platform.openai.com
DATABASE_URL=postgresql://...        # From supabase.com
```

### Optional - Directories (auto-created)
```env
UPLOAD_DIR=./uploads                 # Where PDFs are stored
AUDIO_DIR=./public/audio             # Where MP3s are saved
```

### Optional - Models (defaults work)
```env
OPENAI_LLM_MODEL=gpt-4o-mini        # For Q&A, summaries
OPENAI_TTS_MODEL=tts-1               # For reading segments
OPENAI_STT_MODEL=whisper-1           # For voice recognition
AUDIO_SEGMENT_MAX_CHARS=1600         # Segment size
```

### Optional - Better TTS
```env
ELEVENLABS_API_KEY=...               # From elevenlabs.io
ELEVENLABS_VOICE_ID=...              # Voice ID from library
```

---

## 💰 Cost Breakdown

### OpenAI (Required)
- **LLM** (Q&A, summaries): ~$0.0001/1K tokens
- **TTS** (reading): ~$0.015/1K chars
- **STT** (voice): ~$0.006/minute

**Example - 50 page PDF:**
- Ingestion: $0.50 (one-time)
- Reading full doc: $3-5 (TTS)
- 10 questions: $0.10

**Total: ~$4-6 for full experience**

### ElevenLabs (Optional)
- **TTS**: ~$0.30/1K chars (20x more expensive than OpenAI)

**Example - 50 page PDF:**
- Reading full doc: $15-20

**Use if voice quality is critical**

### Supabase (Required)
- **Free tier**: 500MB database, 2GB bandwidth
- **Paid**: $25/month if needed

**Free tier is fine for MVP**

---

## ✅ Verification Checklist

After setup, verify everything works:

### 1. Database Connection
```bash
npx prisma studio
```
Should open http://localhost:5555 showing 4 empty tables

### 2. OpenAI Connection
Try uploading a small PDF - it should:
- Upload successfully
- Start processing in background
- Generate chapters

### 3. Audio Generation
Click Play - should:
- Load audio segment
- Start playing within 2-3 seconds
- Highlight text

### 4. Microphone
Speak while reading - should:
- Pause audio immediately
- Show "Listening..." state
- Transcribe your question

### 5. Question Answering
After interrupting - should:
- Generate answer (2-5 seconds)
- Play answer audio
- Show in Q&A sidebar

---

## 🚨 Common Setup Issues

### "Can't reach database server"
- ❌ Wrong DATABASE_URL
- ✅ Double-check connection string from Supabase
- ✅ Make sure you used database password (not project password)

### "Invalid API key"
- ❌ Wrong OPENAI_API_KEY
- ✅ Key should start with `sk-`
- ✅ No quotes around the key
- ✅ No spaces before/after

### "Insufficient credits"
- ❌ No credits in OpenAI account
- ✅ Add credits at platform.openai.com/account/billing

### "Microphone not working"
- ❌ Permission not granted
- ✅ Must use localhost or HTTPS
- ✅ Use Chrome or Edge (best support)
- ✅ Check browser permissions

---

## 📞 Where to Get Help

### Supabase Issues
- Docs: https://supabase.com/docs
- Connection string: Dashboard → Settings → Database

### OpenAI Issues
- Docs: https://platform.openai.com/docs
- API Keys: https://platform.openai.com/api-keys
- Billing: https://platform.openai.com/account/billing

### ElevenLabs Issues
- Docs: https://elevenlabs.io/docs
- Voice Library: https://elevenlabs.io/voice-library

---

## 🎉 You're Done!

Once you have:
- ✅ DATABASE_URL in .env (from Supabase)
- ✅ OPENAI_API_KEY in .env (with credits)
- ✅ Dependencies installed (`npm install`)
- ✅ Database migrated (`npx prisma migrate dev`)
- ✅ Server running (`npm run dev`)
- ✅ Microphone permission granted

**You're ready to upload PDFs and start listening!** 🎧

---

## 🚀 Next Steps After Setup

1. Test with a small PDF (5-10 pages)
2. Try interrupting and asking questions
3. Jump between chapters
4. Check Q&A log
5. **Optional:** Add ElevenLabs for better voice
6. **Optional:** Customize models in .env

See [USER_EXPERIENCE.md](USER_EXPERIENCE.md) for what the full experience should look like!

