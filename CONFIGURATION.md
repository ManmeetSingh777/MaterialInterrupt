# Configuration Guide

## Environment Variables

All runtime configuration is done through environment variables in your `.env` file.

### Required Variables

```env
# OpenAI API Key (required for all AI features)
OPENAI_API_KEY=sk-your-openai-api-key-here

# Database connection (PostgreSQL)
DATABASE_URL=postgresql://postgres:pass@localhost:5432/pdfvoice
```

### Optional - Storage Directories

```env
# Local file storage (auto-created if they don't exist)
UPLOAD_DIR=./uploads
AUDIO_DIR=./public/audio
```

If not set, defaults to `./uploads` and `./public/audio`. The app will automatically create these directories on first use.

### Optional - Model Selection

```env
# Language Model (for Q&A, summaries, concepts)
OPENAI_LLM_MODEL=gpt-4o-mini

# Text-to-Speech (for reading segments)
OPENAI_TTS_MODEL=tts-1

# Speech-to-Text (for voice transcription)
OPENAI_STT_MODEL=whisper-1
```

**Defaults:**
- LLM: `gpt-4o-mini`
- TTS: `tts-1` 
- STT: `whisper-1`

### Optional - Audio Settings

```env
# Maximum characters per audio segment
AUDIO_SEGMENT_MAX_CHARS=1600
```

**Default:** 1600 characters (roughly 2-3 minutes of audio)

Adjust based on:
- **Lower (800-1200)**: Faster generation, more frequent interrupts, smaller cache
- **Higher (2000-3000)**: Slower generation, longer uninterrupted reading

### Optional - ElevenLabs (Better Voices)

```env
# ElevenLabs API credentials (for audiobook-quality voices)
ELEVENLABS_API_KEY=your-elevenlabs-api-key
ELEVENLABS_VOICE_ID=your-voice-id
```

**How it works:**
- If **both** `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` are set → ElevenLabs is used for TTS
- If **either** is missing → OpenAI TTS is used (fallback)
- No code changes needed - automatic detection

**To set up:**
1. Sign up at https://elevenlabs.io
2. Go to Settings → API Keys → Create new key
3. Go to Voice Library → Choose a voice → Copy Voice ID
4. Add both to `.env`
5. Restart the app

**Recommended voices for audiobooks:**
- `21m00Tcm4TlvDq8ikWAM` - Rachel (natural, clear)
- `AZnzlk1XvdvUeBnXmlld` - Domi (expressive)
- `EXAVITQu4vr4xnSDxMaL` - Bella (warm)
- Or use the voice cloning feature

---

## Configuration Examples

### Minimal Setup (OpenAI only)

```env
OPENAI_API_KEY=sk-proj-abcd1234...
DATABASE_URL=postgresql://postgres:pass@localhost:5432/pdfvoice
```

All other settings use defaults.

### With ElevenLabs (Better Quality)

```env
OPENAI_API_KEY=sk-proj-abcd1234...
DATABASE_URL=postgresql://postgres:pass@localhost:5432/pdfvoice
ELEVENLABS_API_KEY=abc123...
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
```

TTS automatically switches to ElevenLabs.

### Custom Models (Advanced)

```env
OPENAI_API_KEY=sk-proj-abcd1234...
DATABASE_URL=postgresql://postgres:pass@localhost:5432/pdfvoice
OPENAI_LLM_MODEL=gpt-4
OPENAI_TTS_MODEL=tts-1-hd
AUDIO_SEGMENT_MAX_CHARS=2000
```

Uses GPT-4 for better answers and HD TTS for better quality.

### Production Setup

```env
OPENAI_API_KEY=sk-proj-production-key...
DATABASE_URL=postgresql://user:pass@db.example.com:5432/pdfvoice
UPLOAD_DIR=/var/app/uploads
AUDIO_DIR=/var/app/public/audio
ELEVENLABS_API_KEY=production-key...
ELEVENLABS_VOICE_ID=21m00Tcm4TlvDq8ikWAM
OPENAI_LLM_MODEL=gpt-4o-mini
AUDIO_SEGMENT_MAX_CHARS=1600
```

---

## Configuration Best Practices

### Development
- Use `.env.local` (not tracked by git)
- Use free/cheaper models for testing
- Use OpenAI TTS (simpler setup)

### Production
- Use environment variables from hosting platform
- Consider ElevenLabs for better UX
- Monitor API costs
- Use absolute paths for directories

### Cost Optimization
- Use `gpt-4o-mini` instead of `gpt-4` (cheaper, good enough)
- Use OpenAI TTS instead of ElevenLabs (if quality difference doesn't matter)
- Adjust `AUDIO_SEGMENT_MAX_CHARS` to reduce TTS calls
- Cache is automatic (segments stored in DB)

---

## Changing Configuration

**Most changes** (model names, API keys, segment size) require **restarting the dev server**:

```bash
# Stop server (Ctrl+C)
# Edit .env
npm run dev
```

**Changes that don't require restart:**
- None - all config is loaded at startup

---

## Troubleshooting Configuration

### "Invalid API key" error
- Check `.env` file exists in root directory
- Verify key starts with `sk-`
- No quotes around the key value
- Restart server after changing

### Using ElevenLabs but still hear OpenAI voice
- Check **both** `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` are set
- No typos in variable names
- Restart server
- Check server logs for "Using ElevenLabs TTS" message

### Custom model not being used
- Check spelling of env variable name
- Restart server
- Check server logs for model being used
- Verify model exists in OpenAI/ElevenLabs

### Directories not created
- Check permissions
- Check path is valid
- Look for errors in server logs
- Try absolute paths instead of relative

---

## Environment Variable Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | ✅ Yes | - | OpenAI API key |
| `DATABASE_URL` | ✅ Yes | - | PostgreSQL connection string |
| `UPLOAD_DIR` | ❌ No | `./uploads` | Where PDFs are stored |
| `AUDIO_DIR` | ❌ No | `./public/audio` | Where MP3s are stored |
| `OPENAI_LLM_MODEL` | ❌ No | `gpt-4o-mini` | LLM for Q&A/summaries |
| `OPENAI_TTS_MODEL` | ❌ No | `tts-1` | OpenAI TTS model |
| `OPENAI_STT_MODEL` | ❌ No | `whisper-1` | Speech-to-text model |
| `AUDIO_SEGMENT_MAX_CHARS` | ❌ No | `1600` | Chars per audio segment |
| `ELEVENLABS_API_KEY` | ❌ No | - | ElevenLabs API key |
| `ELEVENLABS_VOICE_ID` | ❌ No | - | ElevenLabs voice ID |

---

## Next Steps

- See [README.md](README.md) for full setup instructions
- See [QUICKSTART.md](QUICKSTART.md) for fast setup
- See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for common issues

