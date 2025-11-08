# Troubleshooting Guide

## 🔍 Common Issues and Solutions

### Database Issues

#### Error: "Can't reach database server"
**Cause**: PostgreSQL is not running

**Solutions**:
```bash
# Start with Docker
docker start pdfvoice-pg

# Or if doesn't exist yet
docker run --name pdfvoice-pg -e POSTGRES_PASSWORD=pass -p 5432:5432 -d postgres

# Check if running
docker ps | grep pdfvoice-pg
```

#### Error: "Invalid `prisma.xxx()` invocation"
**Cause**: Prisma client not generated or schema changed

**Solutions**:
```bash
npx prisma generate
npx prisma migrate dev
```

#### Error: "Unique constraint failed"
**Cause**: Duplicate data or corrupted state

**Solutions**:
```bash
# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Or just regenerate
npx prisma db push --force-reset
```

---

### OpenAI API Issues

#### Error: "Invalid API key"
**Cause**: Missing or incorrect OpenAI API key

**Solutions**:
1. Check `.env` file has `OPENAI_API_KEY=sk-...`
2. Verify key at https://platform.openai.com/api-keys
3. Restart dev server after changing `.env`

#### Error: "Rate limit exceeded"
**Cause**: Too many requests to OpenAI

**Solutions**:
1. Wait a few minutes
2. Upgrade OpenAI plan if needed
3. Check for infinite loops in code

#### Error: "Insufficient credits"
**Cause**: No credits in OpenAI account

**Solutions**:
1. Add credits at https://platform.openai.com/account/billing
2. Check current usage and limits
3. Consider switching to ElevenLabs for TTS (usually cheaper for large volumes)

#### TTS sounds robotic or low quality
**Cause**: Using OpenAI's basic TTS

**Solutions**:
1. Upgrade to ElevenLabs for better audiobook voices
2. Add to `.env`:
   ```env
   ELEVENLABS_API_KEY=your-key
   ELEVENLABS_VOICE_ID=your-voice-id
   ```
3. Restart the app

---

### File Upload Issues

#### Error: "File too large"
**Cause**: PDF exceeds 50MB limit

**Solutions**:
1. Compress PDF using online tools
2. Split into smaller files
3. Increase limit in `app/api/upload/route.ts` (line with maxSize)

#### Error: "Failed to extract text"
**Cause**: PDF is image-based or encrypted

**Solutions**:
1. Use OCR tool to convert to text-based PDF
2. Try a different PDF
3. Check PDF isn't password protected

#### Directory not found
**Cause**: Upload/audio directories don't exist

**Solutions**:
```bash
mkdir -p uploads
mkdir -p public/audio
```

---

### Microphone Issues

#### Microphone not working
**Causes**: 
- Permission not granted
- Wrong browser
- Not using HTTPS in production

**Solutions**:
1. Check browser permissions (Settings → Privacy → Microphone)
2. Use Chrome or Edge (best support)
3. Use localhost for development (or HTTPS in production)
4. Reload page and grant permission when prompted
5. Check browser console for errors

#### VAD not triggering
**Causes**:
- Microphone too quiet
- Background noise
- Speech too short (<400ms)

**Solutions**:
1. Speak louder and clearer
2. Move closer to microphone
3. Reduce background noise
4. Speak for at least 0.5 seconds
5. Adjust threshold in `components/useVoiceInterrupt.ts`

---

### Audio Playback Issues

#### No audio plays
**Causes**:
- Audio files not generated
- Wrong file path
- Browser audio blocked

**Solutions**:
1. Check `public/audio/` directory exists
2. Check browser console for 404 errors
3. Verify OpenAI API key is valid
4. Check browser didn't auto-block audio (look for icon in address bar)
5. Try clicking play after user interaction

#### Audio stutters or cuts out
**Causes**:
- Slow network
- API rate limiting
- Large segments

**Solutions**:
1. Check internet connection
2. Reduce segment size in `lib/audio.ts`
3. Increase prefetching
4. Use faster hosting

---

### PDF Processing Issues

#### Processing takes too long
**Causes**:
- Large document
- Many chapters
- Slow OpenAI responses

**Solutions**:
1. This is normal for large PDFs (can take 1-2 minutes)
2. User can start listening to chapter 1 while rest processes
3. Check OpenAI API status
4. Consider background worker for very large files

#### No chapters detected
**Cause**: PDF format doesn't match detection rules

**Solutions**:
1. Check if PDF has clear headings
2. Modify detection rules in `lib/pdf.ts`
3. App will create single "Document" chapter (this is fine)

#### Paragraphs split incorrectly
**Cause**: PDF formatting is unusual

**Solutions**:
1. Adjust splitting logic in `lib/pdf.ts` (splitIntoParagraphs)
2. Try different PDF
3. Manually adjust paragraph detection regex

---

### Development Issues

#### Error: "Module not found"
**Cause**: Dependencies not installed

**Solutions**:
```bash
rm -rf node_modules package-lock.json
npm install
```

#### TypeScript errors
**Cause**: Type mismatch or missing types

**Solutions**:
```bash
npm run build  # Check for errors
npx tsc --noEmit  # Type check without building
```

#### Port already in use
**Cause**: Another process using port 3000

**Solutions**:
```bash
# Kill process on port 3000
# On Mac/Linux:
lsof -ti:3000 | xargs kill

# On Windows:
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or use different port:
npm run dev -- -p 3001
```

---

### Build/Production Issues

#### Build fails
**Causes**: Various

**Solutions**:
1. Check all environment variables are set
2. Run `npm run build` to see detailed errors
3. Ensure database is accessible
4. Check all imports are correct

#### Dynamic API routes don't work in production
**Cause**: Server-side rendering issues

**Solutions**:
1. Ensure you're deploying to Node.js runtime (not Edge)
2. Check `next.config.js` has proper settings
3. Verify environment variables in production

---

## 🐛 Debugging Tips

### Enable Detailed Logging

Add to your API routes:
```typescript
console.log('Request:', req.method, req.url);
console.log('Body:', await req.json());
```

### Check Browser Console
Press F12 → Console tab to see client-side errors

### Check Server Logs
Look at terminal where `npm run dev` is running

### Test API Endpoints Manually

```bash
# Upload test
curl -X POST http://localhost:3000/api/upload \
  -F "file=@test.pdf"

# Document test
curl http://localhost:3000/api/document/YOUR_DOC_ID

# Audio test
curl "http://localhost:3000/api/audio-chapter?documentId=XXX&chapterId=YYY&segmentIndex=0"
```

### Check Database State

```bash
# Open Prisma Studio
npx prisma studio

# View all documents
# Navigate to http://localhost:5555
```

---

## 📞 Still Having Issues?

1. **Check the README.md** - Full documentation
2. **Check browser console** - Client errors
3. **Check terminal logs** - Server errors
4. **Check Prisma Studio** - Database state
5. **Test with simple PDF** - Rule out PDF issues
6. **Try fresh install** - Delete node_modules and reinstall

---

## 🔧 Reset Everything

If all else fails, complete reset:

```bash
# Stop everything
docker stop pdfvoice-pg
docker rm pdfvoice-pg

# Clean project
rm -rf node_modules package-lock.json .next
rm -rf uploads public/audio

# Fresh start
npm install
mkdir -p uploads public/audio
docker run --name pdfvoice-pg -e POSTGRES_PASSWORD=pass -p 5432:5432 -d postgres
npx prisma migrate dev --name init
npm run dev
```

---

## ✅ Health Checklist

Use this to verify everything is working:

- [ ] `npm run dev` starts without errors
- [ ] http://localhost:3000 loads
- [ ] Database connection works (check terminal logs)
- [ ] Can upload a PDF
- [ ] Document page loads
- [ ] Chapters appear in sidebar
- [ ] Play button works
- [ ] Audio plays
- [ ] Text highlights
- [ ] Microphone permission granted
- [ ] Can interrupt by speaking
- [ ] Question gets transcribed
- [ ] Answer is spoken
- [ ] Can resume playback

If all checked, everything is working! 🎉

