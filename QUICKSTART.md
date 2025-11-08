# Quick Start Guide

## 🚀 Get Running in 5 Minutes

### 1. Run Setup Script

**Windows (PowerShell):**
```powershell
.\setup.ps1
```

**Mac/Linux:**
```bash
chmod +x setup.sh
./setup.sh
```

### 2. Configure Environment

Edit `.env` file and add your OpenAI API key:
```env
OPENAI_API_KEY=sk-your-actual-key-here
```

Get your OpenAI API key from: https://platform.openai.com/api-keys

**Optional - Better Voices:** Want audiobook-quality narration? Add ElevenLabs:
```env
ELEVENLABS_API_KEY=your-elevenlabs-key
ELEVENLABS_VOICE_ID=your-voice-id
```
The app will automatically use ElevenLabs for TTS instead of OpenAI. Get your key at https://elevenlabs.io

### 3. Start PostgreSQL

**Using Docker (recommended):**
```bash
docker run --name pdfvoice-pg -e POSTGRES_PASSWORD=pass -p 5432:5432 -d postgres
```

**Or use your existing PostgreSQL** and update `DATABASE_URL` in `.env`

### 4. Initialize Database

```bash
npx prisma migrate dev --name init
```

### 5. Start the App

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 6. Upload & Listen

1. **Upload a PDF** - Drag and drop or click to upload
2. **Wait for processing** - Takes a few seconds (you can start immediately)
3. **Click Play** - Start listening
4. **Speak to interrupt** - Just talk while it's reading (after 400ms)
5. **Ask questions** - It will answer and resume automatically

## ✅ Checklist

- [ ] Node.js 18+ installed
- [ ] PostgreSQL running
- [ ] OpenAI API key added to `.env`
- [ ] Dependencies installed (`npm install`)
- [ ] Database migrated (`npx prisma migrate dev`)
- [ ] Directories created (`uploads/` and `public/audio/`)
- [ ] App running (`npm run dev`)
- [ ] Browser microphone permission granted

## 🐛 Common Issues

### "Cannot connect to database"
- Make sure PostgreSQL is running
- Check `DATABASE_URL` in `.env` is correct

### "OpenAI API error"
- Verify your API key is valid
- Check you have credits in your OpenAI account

### "Microphone not working"
- Grant microphone permission in browser
- Use Chrome/Edge (best compatibility)
- Must use localhost or HTTPS

### "PDF upload fails"
- Check file size (max 50MB)
- Ensure PDF has extractable text (not scanned image)
- Verify `uploads/` directory exists

## 🎯 Test It

Try uploading a simple PDF with:
- Clear chapter headings
- A few pages of text
- No scanned images

Good test PDFs: academic papers, technical documentation, research papers.

## 📚 Next Steps

Once everything works:

1. Read the full [README.md](README.md) for detailed documentation
2. Explore the API endpoints in `app/api/`
3. Customize the UI components in `components/`
4. Adjust VAD sensitivity in `components/useVoiceInterrupt.ts`
5. Modify audio segment length in `lib/audio.ts`

## 🆘 Need Help?

- Check browser console for errors
- Check server logs in terminal
- Review [README.md](README.md) troubleshooting section
- Verify all environment variables are set

---

Enjoy your interactive PDF audiobook! 🎧📖

