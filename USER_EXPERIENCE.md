# Expected User Experience - "What Done Looks Like"

This document describes the complete user journey when the app is working correctly.

---

## 🎬 The Complete Flow

### Step 1: Landing Page
**What the user sees:**
- Clean homepage with "Voice PDF Reader" title
- Big upload area with dashed border
- Text: "Drop your PDF here or click to upload"
- Subtext: "Max 50MB, text-based PDFs work best"

**User action:** Drags PDF or clicks to browse

---

### Step 2: Upload & Processing
**What happens:**
- File uploads (shows "Uploading..." briefly)
- User is immediately redirected to `/documents/{id}`
- Shows document page with "Loading..." initially
- Background processing starts (PDF extraction, chapter detection, summaries)

**Time:** 
- Upload: 1-3 seconds
- Processing: 20-60 seconds (depending on PDF size)
- **User can start listening immediately to Chapter 1 while rest processes**

---

### Step 3: Document Reader Interface

**What the user sees:**

#### Left Sidebar (Chapters)
```
┌─────────────────────────┐
│ Chapters                │
├─────────────────────────┤
│ ▶ 1. INTRODUCTION       │ ← highlighted
│   2. RELATED WORK       │
│   3. METHOD             │
│   4. RESULTS            │
│   5. DISCUSSION         │
└─────────────────────────┘
```

#### Center (Reading Area)
```
┌─────────────────────────────────────────┐
│ 1. INTRODUCTION                         │
│                                         │
│ This paper presents a novel approach... │ ← normal text
│                                         │
│ [Recent advances in machine learning    │
│  have shown remarkable progress in      │ ← YELLOW HIGHLIGHT
│  natural language processing...]        │   (currently reading)
│                                         │
│ The main contributions of this work...  │ ← normal text
└─────────────────────────────────────────┘
```

#### Right Sidebar (Q&A Log)
```
┌─────────────────────────┐
│ Voice Q&A               │
├─────────────────────────┤
│ (empty at start)        │
│                         │
│ Your questions will     │
│ appear here             │
└─────────────────────────┘
```

#### Bottom Bar (Controls)
```
┌──────────────────────────────────────────────────────┐
│ [▶] Chapter 1 • Segment 0    🎤    [Repeat Answer]   │
│     Ready                                            │
└──────────────────────────────────────────────────────┘
```

---

### Step 4: User Presses Play

**What happens:**
1. Play button changes to pause icon ⏸
2. Audio starts playing
3. Text highlights in yellow (the exact segment being read)
4. Bottom bar shows: "Reading..."
5. Audio plays naturally, like an audiobook

**User hears:**
> "Recent advances in machine learning have shown remarkable progress in natural language processing..."

---

### Step 5: User Interrupts by Speaking

**Trigger:** User speaks for 400ms continuously

**What happens:**
1. Audio **immediately pauses** mid-sentence
2. Bottom bar shows: "Listening..." with animated mic 🎤
3. Waveform animation appears (3 bouncing bars)
4. System records the question

**User says:**
> "Wait, explain what you mean by natural language processing"

---

### Step 6: System Processes Question

**What happens:**
1. Recording stops when user stops talking
2. Audio is sent to Whisper (transcription)
3. Transcribed text sent to GPT-4o-mini with current segment context
4. Answer generated
5. Answer converted to speech (TTS)
6. Bottom bar shows: "Answering..."

**Time:** 2-5 seconds total

---

### Step 7: System Speaks Answer

**What happens:**
1. Answer audio plays
2. Q&A appears in right sidebar:

```
┌──────────────────────────────────┐
│ Voice Q&A                        │
├──────────────────────────────────┤
│ ┌─────────────────────────────┐  │
│ │ You asked:                  │  │
│ │ explain what you mean by    │  │
│ │ natural language processing │  │
│ └─────────────────────────────┘  │
│                                  │
│ ┌─────────────────────────────┐  │
│ │ Reader:                     │  │
│ │ Natural language processing │  │
│ │ (NLP) is a field of AI that │  │
│ │ focuses on enabling...      │  │
│ └─────────────────────────────┘  │
└──────────────────────────────────┘
```

**User hears:**
> "Natural language processing, or NLP, is a field of artificial intelligence that focuses on enabling computers to understand, interpret, and generate human language..."

---

### Step 8: Ready to Resume

**What happens:**
1. Answer finishes playing
2. Bottom bar shows: "Say 'continue' or press Play"
3. User can either:
   - Say "continue" (VAD picks it up)
   - Click play button

**User says:** "Continue"

---

### Step 9: Automatic Resume

**What happens:**
1. Audio resumes from **same segment** that was interrupted
2. Starts from beginning of that segment (not mid-sentence)
3. Highlight moves with audio
4. Bottom bar shows: "Reading..."
5. Normal playback continues

**User hears:**
> "Recent advances in machine learning..." (replays interrupted segment)

---

### Step 10: Automatic Segment Transition

**What happens:**
- When segment finishes, **automatically** moves to next segment
- No pause or gap
- Text highlight smoothly moves to next section
- Bottom bar updates: "Chapter 1 • Segment 1"

**Seamless experience like a real audiobook**

---

### Step 11: Jumping to Different Chapter

**User action:** Clicks "3. METHOD" in left sidebar

**What happens:**
1. Current audio stops
2. View jumps to Chapter 3
3. Segment 0 of Chapter 3 loads
4. Text shows Chapter 3 content
5. Highlight ready at start
6. User can press play to start Chapter 3

**User can jump freely between chapters**

---

### Step 12: Multiple Questions

**User can interrupt as many times as they want:**

```
Q: "What does this mean?"
A: [Answer]

Q: "Give an example"
A: [Answer with example]

Q: "How does this relate to chapter 2?"
A: [Answer using chapter context]
```

**All conversations appear in right sidebar, newest at top**

---

## 🎯 Key Behaviors (What "Working" Means)

### ✅ Upload & Processing
- [x] PDF uploads successfully
- [x] User immediately sees document page (no long wait)
- [x] Chapters appear in left sidebar
- [x] Processing happens in background

### ✅ Audio Playback
- [x] Click Play → audio starts immediately
- [x] Voice sounds natural (not robotic)
- [x] Text highlights synchronize with audio
- [x] Segments transition smoothly (no gaps)
- [x] Can pause/resume anytime

### ✅ Voice Interruption
- [x] Speaking for 400ms triggers pause
- [x] Audio stops **immediately** (not after finishing sentence)
- [x] Mic indicator shows "listening"
- [x] Question gets transcribed accurately
- [x] Background noise doesn't trigger false interrupts

### ✅ Question Answering
- [x] Answer is relevant to current context
- [x] Answer is spoken (not just text)
- [x] Q&A appears in sidebar
- [x] Can replay last answer
- [x] Takes 2-5 seconds total

### ✅ Resume After Answer
- [x] Says "continue" → resumes automatically
- [x] Resumes from **same segment** (not next)
- [x] No repeated questions/answers
- [x] Smooth transition back to reading

### ✅ Navigation
- [x] Can click any chapter → jumps there
- [x] Chapter highlighting shows current location
- [x] Text scrolls to keep highlighted segment visible

---

## 🎭 Example Complete Session

**5-minute session with a research paper:**

1. **0:00** - Upload paper (10 pages)
2. **0:03** - See document page with 5 chapters
3. **0:05** - Press play, starts reading introduction
4. **0:30** - Hear: "...recent advances in neural networks..."
5. **0:35** - Interrupt: "What are neural networks?"
6. **0:38** - Hear answer about neural networks
7. **0:50** - Say "continue"
8. **0:51** - Resumes reading introduction
9. **1:30** - Click "3. METHOD" chapter
10. **1:32** - Press play, starts reading method section
11. **2:00** - Interrupt: "Can you give an example?"
12. **2:05** - Hear example explanation
13. **2:20** - Say "continue"
14. **2:21** - Resumes method section
15. **5:00** - Pause and close (progress saved)

**User listened to ~4 minutes, asked 2 questions, jumped 1 chapter**

---

## 🎨 Visual States

### State 1: READY (Blue)
```
[▶] Chapter 1 • Segment 0
    Ready
```
- Play button available
- No audio playing
- Waiting for user to press play or say "continue"

### State 2: READING (Green)
```
[⏸] Chapter 1 • Segment 2
    Reading...
```
- Audio actively playing
- Text highlighted yellow
- Mic listening in background
- Pause button available

### State 3: LISTENING (Blue, animated)
```
[⏸] Chapter 1 • Segment 2
    Listening...    🎤 ▓░▓
```
- Audio paused
- Recording user's voice
- Animated waveform
- Pause button grayed out

### State 4: ANSWERING (Purple)
```
[⏸] Chapter 1 • Segment 2
    Answering...
```
- Playing answer audio
- No highlighting (not reading document)
- Pause button grayed out
- Answer text appearing in sidebar

---

## 🚫 What "Broken" Looks Like

### Upload Problems
- ❌ PDF upload fails → shows error message
- ❌ "Processing..." never completes → stuck loading
- ❌ Chapters don't appear → detection failed

### Audio Problems
- ❌ Press play → nothing happens
- ❌ Audio plays but no highlight → sync broken
- ❌ Audio sounds robotic/garbled → TTS issue
- ❌ Gaps between segments → prefetch failing

### Voice Problems
- ❌ Speaking doesn't pause → VAD not working
- ❌ False triggers (pauses on background noise) → VAD too sensitive
- ❌ Question not transcribed → STT failing
- ❌ No answer received → LLM or TTS failing

### Resume Problems
- ❌ Says "continue" but nothing happens → VAD not detecting
- ❌ Resumes at wrong place → segment tracking broken
- ❌ Replays answer instead of document → state management issue

---

## ✨ The "Magic Moment"

**When everything works, it feels like:**

> *"I'm listening to a personal tutor read me a research paper, and I can interrupt anytime to ask questions. It understands context, answers immediately, and picks up exactly where we left off. It's like having a conversation with the document."*

**That's what "done" looks like.** 🎯

