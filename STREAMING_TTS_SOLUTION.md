# 🚀 Streaming TTS Solution - The Real Fix

## Problem
Current TTS takes **10-15 seconds** because we:
1. Wait for FULL LLM response (150 words)
2. Send entire text to TTS at once
3. Wait for complete audio generation
4. Then play

## Root Cause
**We're using TTS services in "batch mode" instead of "streaming mode"**

Even though Cartesia advertises 40-90ms latency, we were experiencing 10+ seconds because we weren't using WebSocket streaming correctly.

## The Solution: Stream LLM → TTS

```
OLD (Batch):
STT (1.2s) → LLM finishes (2s) → Send all text → TTS generates (10s) → Play
Total visible latency: 13.2s ❌

NEW (Streaming):
STT (1.2s) → LLM token 1 → Forward to TTS WebSocket
          → LLM token 2 → Forward to TTS WebSocket
          → TTS chunk 1 arrives (0.4s) → START PLAYING! ✅
          → LLM token 3 → Forward to TTS WebSocket
          → TTS chunk 2 → Keep playing...
Total time to first audio: 2.6s ✅
```

## Implementation

### 1. Created `/api/ask-stream` endpoint
- Returns Server-Sent Events (SSE)
- Streams LLM tokens as they arrive from Groq

### 2. Added `streamGroqResponse()` to lib/groq.ts
- Enables `stream: true` in Groq API call
- Returns ReadableStream of tokens

### 3. Client-side implementation (TODO)
- Subscribe to SSE stream
- Forward each token to TTS WebSocket
- Start playing as soon as first audio chunk arrives
- Keep WebSocket open for reuse

## Expected Performance

**Timeline:**
- 0.0s: User asks question
- 1.2s: STT complete
- 1.5s: First LLM tokens arrive → Forward to TTS
- 2.0s: **First audio chunk → USER HEARS ANSWER!** 🎉
- 2-10s: Rest of audio streams while user listens

**Total perceived latency: ~2 seconds** (vs 13+ seconds before)

## Provider Options

All three providers support this pattern:

### Option A: Cartesia (Current)
- **TTFA**: 40-90ms (when used correctly)
- **Cost**: $0.037/1K chars
- **Quality**: ⭐⭐⭐⭐
- **Status**: Already integrated, just need to use streaming mode

### Option B: Deepgram Aura
- **TTFA**: 200-400ms
- **Cost**: Unknown (request pricing)
- **Quality**: ⭐⭐⭐⭐
- **Status**: Recommended by ChatGPT for voice agents

### Option C: ElevenLabs Flash
- **TTFA**: ~250ms (with latency optimization)
- **Cost**: $0.103/1K chars (expensive!)
- **Quality**: ⭐⭐⭐⭐⭐
- **Status**: Premium option

## Recommendation

**Start with Cartesia** (already integrated):
1. We already have Cartesia WebSocket code
2. Just need to feed it streaming tokens instead of batch text
3. Should achieve 40-90ms TTFA
4. Cheapest option

**If that doesn't work**, try Deepgram Aura as backup.

## Key Learnings

1. **The provider isn't the problem** - Our integration pattern was!
2. **Streaming is critical** - Don't batch, stream!
3. **Keep WebSocket open** - Reuse connection across questions
4. **Front-load answers** - LLM should put main point first

## Next Steps

1. ✅ Created streaming endpoint (`/api/ask-stream`)
2. ✅ Added Groq streaming function
3. ⏳ Update `useVoiceInterrupt.ts` to:
   - Call `/api/ask-stream` instead of `/api/ask`
   - Parse SSE stream
   - Forward tokens to Cartesia WebSocket
   - Start playback on first chunk
4. ⏳ Keep Cartesia WebSocket open between questions
5. ⏳ Test and measure actual TTFA

## Success Criteria

- ✅ First audio plays within 3 seconds
- ✅ Full answer quality maintained
- ✅ Smooth, uninterrupted playback
- ✅ User can resume reading after answer

