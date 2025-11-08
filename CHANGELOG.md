# Changelog

## [Unreleased] - Configuration Refactor

### ✨ Added
- **ElevenLabs TTS Support** - Optional integration for audiobook-quality voices
  - Automatically switches to ElevenLabs when API key and voice ID are configured
  - Seamless fallback to OpenAI TTS if not configured
  - No code changes required to switch providers

- **Environment Variable Configuration** - All settings now configurable via `.env`
  - `OPENAI_LLM_MODEL` - Customize language model (default: `gpt-4o-mini`)
  - `OPENAI_TTS_MODEL` - Customize TTS model (default: `tts-1`)
  - `OPENAI_STT_MODEL` - Customize STT model (default: `whisper-1`)
  - `AUDIO_SEGMENT_MAX_CHARS` - Customize segment length (default: `1600`)
  - `ELEVENLABS_API_KEY` - Optional ElevenLabs API key
  - `ELEVENLABS_VOICE_ID` - Optional ElevenLabs voice ID

- **Automatic Directory Creation** - Upload and audio directories are now created automatically on first use
  - No more manual `mkdir` commands needed
  - Logs when directories are created

- **New Documentation**
  - `CONFIGURATION.md` - Complete guide to all environment variables
  - Updated `README.md` with ElevenLabs setup instructions
  - Updated `QUICKSTART.md` with optional ElevenLabs setup
  - Updated `TROUBLESHOOTING.md` with TTS quality issues

### 🔧 Changed
- **No More Hardcoded Values**
  - All model names now read from environment variables with sensible defaults
  - TTS voice selection now provider-aware
  - Audio segment length configurable instead of hardcoded
  
- **Improved Setup Scripts**
  - `setup.sh` and `setup.ps1` now mention optional ElevenLabs
  - Point users to `CONFIGURATION.md` for advanced options

- **Better Error Messages**
  - TTS failures now indicate which provider failed
  - Clearer logging for which TTS provider is being used

### 📚 Updated
- `.env.example` - Now includes all available configuration options
- `.cursorrules` - Updated to reflect new configuration approach
- `README.md` - Added ElevenLabs setup section and configuration details
- `QUICKSTART.md` - Added optional ElevenLabs setup step
- `TROUBLESHOOTING.md` - Added TTS quality troubleshooting
- `IMPLEMENTATION_SUMMARY.md` - Updated to reflect ElevenLabs support

### 🎯 Technical Details

#### TTS Provider Selection Logic (`lib/audio.ts`)
```typescript
// Check for ElevenLabs credentials
if (ELEVENLABS_API_KEY && ELEVENLABS_VOICE_ID) {
  // Use ElevenLabs
} else {
  // Fallback to OpenAI
}
```

#### Model Selection Pattern
All API routes now follow this pattern:
```typescript
const model = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini';
```

### 🔄 Migration Guide

#### From Previous Version
No breaking changes! Existing `.env` files will continue to work with defaults.

**To enable ElevenLabs** (optional):
1. Add to your `.env`:
   ```env
   ELEVENLABS_API_KEY=your-key-here
   ELEVENLABS_VOICE_ID=your-voice-id-here
   ```
2. Restart the app

**To customize models** (optional):
1. Add to your `.env`:
   ```env
   OPENAI_LLM_MODEL=gpt-4  # or any OpenAI model
   OPENAI_TTS_MODEL=tts-1-hd
   AUDIO_SEGMENT_MAX_CHARS=2000
   ```
2. Restart the app

### 🎉 Why These Changes?

1. **Production-Ready** - No hardcoded values means easier deployment
2. **Flexible** - Users can choose their preferred TTS provider
3. **Better UX** - ElevenLabs voices sound significantly better for long-form listening
4. **Cost Control** - Easy to switch providers based on cost/quality tradeoff
5. **Developer-Friendly** - All config in one place (`.env`)

### 📝 Files Changed

**Core Logic:**
- `lib/audio.ts` - Added ElevenLabs support with automatic fallback
- `lib/ingestion.ts` - Models now read from env
- `app/api/audio-chapter/route.ts` - Segment length now configurable
- `app/api/ask/route.ts` - LLM model now configurable
- `app/api/stt/route.ts` - STT model now configurable
- `app/api/upload/route.ts` - Added directory auto-creation with logging

**Documentation:**
- `CONFIGURATION.md` - New comprehensive config guide
- `README.md` - Added ElevenLabs and configuration sections
- `QUICKSTART.md` - Added optional ElevenLabs setup
- `TROUBLESHOOTING.md` - Added TTS quality section
- `IMPLEMENTATION_SUMMARY.md` - Updated features list
- `.cursorrules` - Updated guidelines
- `setup.sh` & `setup.ps1` - Updated with new options

**No Breaking Changes:**
- All changes are backward compatible
- Existing `.env` files work without modification
- Default behavior unchanged when no optional vars are set

---

## [1.0.0] - Initial Release

### Features
- PDF upload and processing
- Automatic chapter detection
- On-demand TTS generation
- Voice Activity Detection (VAD)
- Voice interruption and Q&A
- Context-aware answers
- Chapter navigation
- Q&A history
- Dark mode support

