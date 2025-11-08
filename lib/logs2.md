🗣️ VAD: Speech detected - interrupting immediately
useVoiceInterrupt.ts:351    Current state from ref: READING
page.tsx:405 🛑 === INTERRUPT TRIGGERED ===
page.tsx:406    Audio currentTime: 5.43
page.tsx:407    Audio src: http://localhost:3000/audio/cmhofbn2n0000121c8p0lifku_cmhofclcr0094121cf46nrbo2_-1.mp3
page.tsx:408    Current segment: {audioUrl: '/audio/cmhofbn2n0000121c8p0lifku_cmhofclcr0094121cf46nrbo2_-1.mp3', text: '30  ·  THE ALMANACK OF NAVAL RAVIKANT\nUNDERSTAND H…,\nand then they figured out how to scale it. [78]', sentenceTimings: Array(131)}
page.tsx:409    Current segment index: 0
page.tsx:410    Already in conversation mode: false
page.tsx:411    Existing interrupted ref: NULL
page.tsx:424 ✅ Stored interrupted segment:
page.tsx:425    - Segment audioUrl: /audio/cmhofbn2n0000121c8p0lifku_cmhofclcr0094121cf46nrbo2_-1.mp3
page.tsx:426    - Position: 5.43 seconds
page.tsx:427    - Full ref: {"index":0,"audioPosition":5.426035,"audioUrl":"/audio/cmhofbn2n0000121c8p0lifku_cmhofclcr0094121c..."}
page.tsx:442 🎙️ Conversation mode activated
page.tsx:443 🛑 === INTERRUPT COMPLETE ===

useVoiceInterrupt.ts:97 Starting recording...
useVoiceInterrupt.ts:375 Started recording in state: READING
page.tsx:88 ⏸️ Audio PAUSE event fired!
page.tsx:89    Setting isPlaying to FALSE
ReadingArea.tsx:52 📖 ReadingArea: readerState changed to LISTENING
useVoiceInterrupt.ts:346 🎙️ Initializing VAD - enabled: true | mic permission: true
useVoiceInterrupt.ts:127 MediaRecorder started
useVoiceInterrupt.ts:396 VAD started
useVoiceInterrupt.ts:88 🔔 Beep played
useVoiceInterrupt.ts:350 🗣️ VAD: Speech detected - interrupting immediately
useVoiceInterrupt.ts:351    Current state from ref: LISTENING
useVoiceInterrupt.ts:367 Already listening, ignoring duplicate trigger
useVoiceInterrupt.ts:378 🤫 Speech paused - waiting 0.8s before stopping (in case user continues)
useVoiceInterrupt.ts:383 ✋ Speech ended (after 0.8s delay) - stopping recording
useVoiceInterrupt.ts:384    This will trigger MediaRecorder.onstop which processes the audio
useVoiceInterrupt.ts:150 stopRecording called, state: recording
useVoiceInterrupt.ts:152 Stopping MediaRecorder...
useVoiceInterrupt.ts:111 MediaRecorder stopped, processing audio...
useVoiceInterrupt.ts:159 Processing recording, blob size: 66950
useVoiceInterrupt.ts:160 Document ID: cmhofbn2n0000121c8p0lifku
useVoiceInterrupt.ts:161 Current segment text: 30  ·  THE ALMANACK OF NAVAL RAVIKANT
UNDERSTAND H...
useVoiceInterrupt.ts:184 ✅ Valid audio blob, proceeding with STT...
useVoiceInterrupt.ts:188 ⏱️ [STEP 1/3] Starting STT...
useVoiceInterrupt.ts:208 ✅ [STEP 1/3] STT completed in 826ms
useVoiceInterrupt.ts:209 🎤 Transcribed:  So why should I care about this chapter?
useVoiceInterrupt.ts:269 💬 Processing as question:  So why should I care about this chapter?
useVoiceInterrupt.ts:272 ⏱️ [STEP 2-3/3] Starting STREAMING pipeline (LLM → TTS → Audio)...
ReadingArea.tsx:52 📖 ReadingArea: readerState changed to ANSWERING
useVoiceInterrupt.ts:150 stopRecording called, state: inactive
streaming-qa.ts:32 🚀 Starting STREAMING Q&A pipeline...
useVoiceInterrupt.ts:307 📝 Answer progress: 1 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 2 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 3 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 4 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 5 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 6 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 7 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 8 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 9 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 10 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 11 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 12 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 13 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 14 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 15 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 16 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 17 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 18 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 19 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 20 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 21 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 22 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 23 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 24 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 25 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 26 words...
streaming-qa.ts:163 📝 Complete sentence (26 words): "This chapter is important because it provides valu..."
cartesia-client.ts:30 🎤 Cartesia WebSocket (Client): Streaming audio...
cartesia-client.ts:31    Voice: Brookie (e07c00bc-4134-4eae-9ea4-1a55fb45746b)
cartesia-client.ts:32    Length: 166 characters
useVoiceInterrupt.ts:307 📝 Answer progress: 27 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 28 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 29 words...
4useVoiceInterrupt.ts:307 📝 Answer progress: 30 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 31 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 32 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 33 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 34 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 35 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 36 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 37 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 38 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 39 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 40 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 41 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 42 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 43 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 44 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 45 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 46 words...
3useVoiceInterrupt.ts:307 📝 Answer progress: 47 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 48 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 49 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 50 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 51 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 52 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 53 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 54 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 55 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 56 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 57 words...
streaming-qa.ts:163 📝 Complete sentence (30 words): "The author, Naval Ravikant, shares his own experie..."
cartesia-client.ts:30 🎤 Cartesia WebSocket (Client): Streaming audio...
cartesia-client.ts:31    Voice: Brookie (e07c00bc-4134-4eae-9ea4-1a55fb45746b)
cartesia-client.ts:32    Length: 219 characters
useVoiceInterrupt.ts:307 📝 Answer progress: 57 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 58 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 59 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 60 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 61 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 62 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 63 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 64 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 65 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 66 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 67 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 68 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 69 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 70 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 71 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 72 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 73 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 74 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 75 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 76 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 77 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 78 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 79 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 80 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 81 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 82 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 83 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 84 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 85 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 86 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 87 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 88 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 89 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 90 words...
streaming-qa.ts:163 📝 Complete sentence (34 words): "The chapter offers a unique perspective on wealth ..."
cartesia-client.ts:30 🎤 Cartesia WebSocket (Client): Streaming audio...
cartesia-client.ts:31    Voice: Brookie (e07c00bc-4134-4eae-9ea4-1a55fb45746b)
cartesia-client.ts:32    Length: 236 characters
useVoiceInterrupt.ts:307 📝 Answer progress: 91 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 92 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 93 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 94 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 95 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 96 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 97 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 98 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 99 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 100 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 101 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 102 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 103 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 104 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 105 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 106 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 107 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 108 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 109 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 110 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 111 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 112 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 113 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 114 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 115 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 116 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 117 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 118 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 119 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 120 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 121 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 122 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 123 words...
streaming-qa.ts:163 📝 Complete sentence (33 words): "By reading this chapter, you can gain a deeper und..."
cartesia-client.ts:30 🎤 Cartesia WebSocket (Client): Streaming audio...
cartesia-client.ts:31    Voice: Brookie (e07c00bc-4134-4eae-9ea4-1a55fb45746b)
cartesia-client.ts:32    Length: 205 characters
useVoiceInterrupt.ts:307 📝 Answer progress: 124 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 125 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 126 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 127 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 128 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 129 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 130 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 131 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 132 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 133 words...
cartesia-client.ts:58 ✅ WebSocket connected! (v3 - with unique context_id)
cartesia-client.ts:81 📤 Sending single-shot generation request with context_id: ctx_1762583720991_y1t7j
useVoiceInterrupt.ts:307 📝 Answer progress: 134 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 135 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 136 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 137 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 138 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 139 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 140 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 141 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 142 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 143 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 144 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 145 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 146 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 147 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 148 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 149 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 150 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 151 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 152 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 153 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 154 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 155 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 156 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 157 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 158 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 159 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 160 words...
useVoiceInterrupt.ts:307 📝 Answer progress: 161 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 162 words...
2useVoiceInterrupt.ts:307 📝 Answer progress: 163 words...
streaming-qa.ts:163 📝 Complete sentence (40 words): "The principles and ideas presented in this chapter..."
cartesia-client.ts:30 🎤 Cartesia WebSocket (Client): Streaming audio...
cartesia-client.ts:31    Voice: Brookie (e07c00bc-4134-4eae-9ea4-1a55fb45746b)
cartesia-client.ts:32    Length: 280 characters
streaming-qa.ts:190 ✅ STREAMING PIPELINE COMPLETE in 1689ms
streaming-qa.ts:191    Full answer: 163 words
useVoiceInterrupt.ts:317 ✅ COMPLETE PIPELINE in 2526ms (STT: 826ms + Streaming: 1700ms)
useVoiceInterrupt.ts:318    First audio: 0ms
useVoiceInterrupt.ts:319    Answer: "This chapter is important because it provides valuable insights and principles on how to create weal..."
page.tsx:449 📥 === ANSWER READY HANDLER ===
page.tsx:450    audioUrl: 
page.tsx:451    answer: This chapter is important because it provides valu...
page.tsx:452    question:  So why should I care about this chapter?
page.tsx:500 📝 TEXT-ONLY MODE: Answer displayed instantly (TTS loading...)
page.tsx:502 📥 === ANSWER READY COMPLETE (TEXT-ONLY) ===

ReadingArea.tsx:52 📖 ReadingArea: readerState changed to READY
cartesia-client.ts:58 ✅ WebSocket connected! (v3 - with unique context_id)
cartesia-client.ts:81 📤 Sending single-shot generation request with context_id: ctx_1762583721219_j3gsfp
cartesia-client.ts:98 📥 Chunk 1: 24576 bytes
cartesia-client.ts:98 📥 Chunk 2: 24576 bytes
cartesia-client.ts:98 📥 Chunk 3: 24576 bytes
cartesia-client.ts:58 ✅ WebSocket connected! (v3 - with unique context_id)
cartesia-client.ts:81 📤 Sending single-shot generation request with context_id: ctx_1762583721393_8jwyen
cartesia-client.ts:98 📥 Chunk 4: 24576 bytes
cartesia-client.ts:98 📥 Chunk 5: 24576 bytes
cartesia-client.ts:58 ✅ WebSocket connected! (v3 - with unique context_id)
cartesia-client.ts:81 📤 Sending single-shot generation request with context_id: ctx_1762583721454_8r4nol
cartesia-client.ts:98 📥 Chunk 6: 24576 bytes
cartesia-client.ts:98 📥 Chunk 7: 24576 bytes
cartesia-client.ts:98 📥 Chunk 1: 24576 bytes
cartesia-client.ts:98 📥 Chunk 8: 24576 bytes
cartesia-client.ts:98 📥 Chunk 2: 24576 bytes
cartesia-client.ts:58 ✅ WebSocket connected! (v3 - with unique context_id)
cartesia-client.ts:81 📤 Sending single-shot generation request with context_id: ctx_1762583721601_o5soca
cartesia-client.ts:98 📥 Chunk 3: 24576 bytes
cartesia-client.ts:98 📥 Chunk 9: 24576 bytes
cartesia-client.ts:98 📥 Chunk 4: 24576 bytes
cartesia-client.ts:98 📥 Chunk 10: 24576 bytes
cartesia-client.ts:98 📥 Chunk 1: 24576 bytes
cartesia-client.ts:98 📥 Chunk 5: 24576 bytes
cartesia-client.ts:98 📥 Chunk 11: 24576 bytes
cartesia-client.ts:98 📥 Chunk 2: 24576 bytes
cartesia-client.ts:98 📥 Chunk 3: 24576 bytes
cartesia-client.ts:98 📥 Chunk 6: 24576 bytes
cartesia-client.ts:98 📥 Chunk 4: 24576 bytes
cartesia-client.ts:98 📥 Chunk 12: 24576 bytes
cartesia-client.ts:98 📥 Chunk 5: 24576 bytes
cartesia-client.ts:98 📥 Chunk 7: 24576 bytes
cartesia-client.ts:98 📥 Chunk 6: 24576 bytes
cartesia-client.ts:98 📥 Chunk 13: 24576 bytes
cartesia-client.ts:98 📥 Chunk 7: 24576 bytes
cartesia-client.ts:98 📥 Chunk 8: 24576 bytes
cartesia-client.ts:98 📥 Chunk 14: 24576 bytes
cartesia-client.ts:98 📥 Chunk 9: 24576 bytes
cartesia-client.ts:98 📥 Chunk 8: 24576 bytes
cartesia-client.ts:98 📥 Chunk 15: 24576 bytes
cartesia-client.ts:98 📥 Chunk 9: 24576 bytes
cartesia-client.ts:98 📥 Chunk 10: 24576 bytes
cartesia-client.ts:98 📥 Chunk 16: 24576 bytes
cartesia-client.ts:98 📥 Chunk 11: 24576 bytes
cartesia-client.ts:98 📥 Chunk 10: 24576 bytes
cartesia-client.ts:98 📥 Chunk 17: 24576 bytes
cartesia-client.ts:98 📥 Chunk 11: 24576 bytes
cartesia-client.ts:98 📥 Chunk 12: 24576 bytes
cartesia-client.ts:98 📥 Chunk 18: 24576 bytes
cartesia-client.ts:98 📥 Chunk 12: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 13: 24576 bytes
cartesia-client.ts:98 📥 Chunk 19: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 14: 24576 bytes
cartesia-client.ts:98 📥 Chunk 20: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 15: 24576 bytes
cartesia-client.ts:98 📥 Chunk 21: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 16: 24576 bytes
cartesia-client.ts:98 📥 Chunk 22: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 17: 24576 bytes
cartesia-client.ts:98 📥 Chunk 23: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 18: 24576 bytes
cartesia-client.ts:98 📥 Chunk 24: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 19: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 20: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 21: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 22: 24576 bytes
cartesia-client.ts:98 📥 Chunk 23: 24576 bytes
cartesia-client.ts:98 📥 Chunk 24: 24576 bytes
cartesia-client.ts:98 📥 Chunk 23: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 25: 24576 bytes
cartesia-client.ts:98 📥 Chunk 24: 24576 bytes
cartesia-client.ts:98 📥 Chunk 26: 24576 bytes
cartesia-client.ts:98 📥 Chunk 25: 24576 bytes
cartesia-client.ts:98 📥 Chunk 27: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 26: 24576 bytes
cartesia-client.ts:98 📥 Chunk 28: 24576 bytes
cartesia-client.ts:98 📥 Chunk 27: 24576 bytes
cartesia-client.ts:98 📥 Chunk 29: 24576 bytes
cartesia-client.ts:98 📥 Chunk 27: 24576 bytes
cartesia-client.ts:98 📥 Chunk 30: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 28: 24576 bytes
cartesia-client.ts:98 📥 Chunk 31: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 29: 24576 bytes
cartesia-client.ts:98 📥 Chunk 32: 24576 bytes
cartesia-client.ts:98 📥 Chunk 33: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 30: 24576 bytes
cartesia-client.ts:98 📥 Chunk 31: 24576 bytes
cartesia-client.ts:98 📥 Chunk 34: 24576 bytes
cartesia-client.ts:98 📥 Chunk 31: 24576 bytes
cartesia-client.ts:98 📥 Chunk 35: 24576 bytes
cartesia-client.ts:98 📥 Chunk 32: 24576 bytes
cartesia-client.ts:98 📥 Chunk 36: 24576 bytes
cartesia-client.ts:98 📥 Chunk 32: 24576 bytes
cartesia-client.ts:98 📥 Chunk 33: 24576 bytes
cartesia-client.ts:98 📥 Chunk 37: 24576 bytes
cartesia-client.ts:98 📥 Chunk 34: 24576 bytes
cartesia-client.ts:98 📥 Chunk 33: 24576 bytes
cartesia-client.ts:98 📥 Chunk 38: 24576 bytes
cartesia-client.ts:98 📥 Chunk 39: 24576 bytes
cartesia-client.ts:98 📥 Chunk 35: 24576 bytes
cartesia-client.ts:98 📥 Chunk 34: 24576 bytes
cartesia-client.ts:98 📥 Chunk 36: 24576 bytes
cartesia-client.ts:98 📥 Chunk 40: 24576 bytes
cartesia-client.ts:98 📥 Chunk 41: 24576 bytes
cartesia-client.ts:98 📥 Chunk 35: 24576 bytes
cartesia-client.ts:98 📥 Chunk 37: 24576 bytes
cartesia-client.ts:98 📥 Chunk 42: 24576 bytes
cartesia-client.ts:98 📥 Chunk 38: 24576 bytes
cartesia-client.ts:98 📥 Chunk 36: 24576 bytes
cartesia-client.ts:98 📥 Chunk 43: 24576 bytes
cartesia-client.ts:98 📥 Chunk 39: 24576 bytes
cartesia-client.ts:98 📥 Chunk 44: 24576 bytes
cartesia-client.ts:98 📥 Chunk 37: 24576 bytes
cartesia-client.ts:98 📥 Chunk 45: 24576 bytes
cartesia-client.ts:98 📥 Chunk 40: 24576 bytes
cartesia-client.ts:98 📥 Chunk 38: 24576 bytes
cartesia-client.ts:98 📥 Chunk 46: 24576 bytes
cartesia-client.ts:98 📥 Chunk 41: 24576 bytes
cartesia-client.ts:98 📥 Chunk 47: 24576 bytes
cartesia-client.ts:98 📥 Chunk 39: 24576 bytes
cartesia-client.ts:98 📥 Chunk 42: 24576 bytes
cartesia-client.ts:98 📥 Chunk 48: 24576 bytes
cartesia-client.ts:98 📥 Chunk 43: 24576 bytes
cartesia-client.ts:98 📥 Chunk 40: 24576 bytes
cartesia-client.ts:98 📥 Chunk 49: 24576 bytes
cartesia-client.ts:98 📥 Chunk 50: 24576 bytes
cartesia-client.ts:98 📥 Chunk 44: 24576 bytes
cartesia-client.ts:98 📥 Chunk 41: 24576 bytes
cartesia-client.ts:98 📥 Chunk 51: 24576 bytes
cartesia-client.ts:98 📥 Chunk 45: 24576 bytes
cartesia-client.ts:98 📥 Chunk 42: 24576 bytes
cartesia-client.ts:98 📥 Chunk 52: 24576 bytes
cartesia-client.ts:98 📥 Chunk 46: 24576 bytes
cartesia-client.ts:98 📥 Chunk 53: 24576 bytes
cartesia-client.ts:98 📥 Chunk 47: 24576 bytes
cartesia-client.ts:98 📥 Chunk 43: 24576 bytes
cartesia-client.ts:98 📥 Chunk 54: 24576 bytes
cartesia-client.ts:98 📥 Chunk 48: 24576 bytes
cartesia-client.ts:98 📥 Chunk 55: 24576 bytes
cartesia-client.ts:98 📥 Chunk 44: 24576 bytes
cartesia-client.ts:98 📥 Chunk 49: 24576 bytes
cartesia-client.ts:98 📥 Chunk 56: 24576 bytes
cartesia-client.ts:98 📥 Chunk 45: 24576 bytes
cartesia-client.ts:98 📥 Chunk 57: 24576 bytes
cartesia-client.ts:98 📥 Chunk 50: 24576 bytes
cartesia-client.ts:98 📥 Chunk 58: 24576 bytes
cartesia-client.ts:98 📥 Chunk 46: 24576 bytes
cartesia-client.ts:98 📥 Chunk 51: 24576 bytes
cartesia-client.ts:98 📥 Chunk 59: 24576 bytes
cartesia-client.ts:98 📥 Chunk 52: 24576 bytes
cartesia-client.ts:98 📥 Chunk 47: 24576 bytes
cartesia-client.ts:98 📥 Chunk 60: 24576 bytes
cartesia-client.ts:98 📥 Chunk 61: 24576 bytes
cartesia-client.ts:98 📥 Chunk 53: 24576 bytes
cartesia-client.ts:98 📥 Chunk 48: 24576 bytes
cartesia-client.ts:98 📥 Chunk 62: 24576 bytes
cartesia-client.ts:98 📥 Chunk 54: 24576 bytes
cartesia-client.ts:98 📥 Chunk 49: 24576 bytes
cartesia-client.ts:98 📥 Chunk 63: 24576 bytes
cartesia-client.ts:98 📥 Chunk 55: 24576 bytes
cartesia-client.ts:98 📥 Chunk 64: 24576 bytes
cartesia-client.ts:98 📥 Chunk 50: 24576 bytes
cartesia-client.ts:98 📥 Chunk 56: 24576 bytes
cartesia-client.ts:98 📥 Chunk 65: 24576 bytes
cartesia-client.ts:98 📥 Chunk 57: 24576 bytes
cartesia-client.ts:98 📥 Chunk 66: 24576 bytes
cartesia-client.ts:98 📥 Chunk 51: 24576 bytes
cartesia-client.ts:98 📥 Chunk 58: 24576 bytes
cartesia-client.ts:98 📥 Chunk 67: 24576 bytes
cartesia-client.ts:98 📥 Chunk 52: 24576 bytes
cartesia-client.ts:98 📥 Chunk 59: 24576 bytes
cartesia-client.ts:98 📥 Chunk 68: 24576 bytes
cartesia-client.ts:98 📥 Chunk 69: 24576 bytes
cartesia-client.ts:98 📥 Chunk 53: 24576 bytes
cartesia-client.ts:98 📥 Chunk 60: 24576 bytes
cartesia-client.ts:98 📥 Chunk 70: 24576 bytes
cartesia-client.ts:98 📥 Chunk 61: 24576 bytes
cartesia-client.ts:98 📥 Chunk 54: 24576 bytes
cartesia-client.ts:98 📥 Chunk 71: 24576 bytes
cartesia-client.ts:98 📥 Chunk 62: 24576 bytes
cartesia-client.ts:98 📥 Chunk 72: 24576 bytes
cartesia-client.ts:98 📥 Chunk 55: 24576 bytes
cartesia-client.ts:98 📥 Chunk 73: 24576 bytes
cartesia-client.ts:98 📥 Chunk 63: 24576 bytes
cartesia-client.ts:98 📥 Chunk 56: 24576 bytes
cartesia-client.ts:98 📥 Chunk 74: 24576 bytes
cartesia-client.ts:98 📥 Chunk 64: 24576 bytes
cartesia-client.ts:98 📥 Chunk 75: 24576 bytes
cartesia-client.ts:98 📥 Chunk 65: 24576 bytes
cartesia-client.ts:98 📥 Chunk 57: 24576 bytes
cartesia-client.ts:98 📥 Chunk 76: 24576 bytes
cartesia-client.ts:98 📥 Chunk 66: 24576 bytes
cartesia-client.ts:98 📥 Chunk 77: 24576 bytes
cartesia-client.ts:98 📥 Chunk 58: 24576 bytes
cartesia-client.ts:98 📥 Chunk 67: 24576 bytes
cartesia-client.ts:98 📥 Chunk 78: 24576 bytes
cartesia-client.ts:98 📥 Chunk 59: 16384 bytes
cartesia-client.ts:114 ✅ Received done message from Cartesia
cartesia-client.ts:140 ✅ WebSocket streaming completed in 3940ms
cartesia-client.ts:141    Received 59 chunks
cartesia-client.ts:150 ✅ Created final audio URL: blob:http://localhost:3000/eb4ed321-ecf1-4ad2-999a...
streaming-qa.ts:102 🎵 FIRST AUDIO playing in 5138ms!
useVoiceInterrupt.ts:311 🎉 FIRST AUDIO in 5976ms total!
cartesia-client.ts:98 📥 Chunk 79: 24576 bytes
cartesia-client.ts:98 📥 Chunk 68: 24576 bytes
cartesia-client.ts:98 📥 Chunk 80: 24576 bytes
cartesia-client.ts:98 📥 Chunk 69: 24576 bytes
cartesia-client.ts:98 📥 Chunk 81: 24576 bytes
cartesia-client.ts:98 📥 Chunk 70: 24576 bytes
cartesia-client.ts:98 📥 Chunk 82: 24576 bytes
cartesia-client.ts:98 📥 Chunk 71: 24576 bytes
cartesia-client.ts:98 📥 Chunk 83: 24576 bytes
cartesia-client.ts:98 📥 Chunk 84: 24576 bytes
cartesia-client.ts:98 📥 Chunk 72: 24576 bytes
cartesia-client.ts:98 📥 Chunk 85: 8192 bytes
cartesia-client.ts:114 ✅ Received done message from Cartesia
cartesia-client.ts:140 ✅ WebSocket streaming completed in 3921ms
cartesia-client.ts:141    Received 85 chunks
cartesia-client.ts:150 ✅ Created final audio URL: blob:http://localhost:3000/c09b2466-f0e0-4e14-8364...
cartesia-client.ts:98 📥 Chunk 73: 24576 bytes
cartesia-client.ts:98 📥 Chunk 1: 24576 bytes
cartesia-client.ts:98 📥 Chunk 2: 24576 bytes
cartesia-client.ts:98 📥 Chunk 74: 24576 bytes
cartesia-client.ts:98 📥 Chunk 3: 24576 bytes
cartesia-client.ts:98 📥 Chunk 4: 24576 bytes
cartesia-client.ts:98 📥 Chunk 75: 24576 bytes
cartesia-client.ts:98 📥 Chunk 76: 24576 bytes
cartesia-client.ts:98 📥 Chunk 5: 24576 bytes
cartesia-client.ts:98 📥 Chunk 1: 24576 bytes
cartesia-client.ts:98 📥 Chunk 6: 24576 bytes
cartesia-client.ts:98 📥 Chunk 77: 24576 bytes
cartesia-client.ts:98 📥 Chunk 2: 24576 bytes
cartesia-client.ts:98 📥 Chunk 3: 24576 bytes
cartesia-client.ts:98 📥 Chunk 78: 24576 bytes
cartesia-client.ts:98 📥 Chunk 7: 24576 bytes
cartesia-client.ts:98 📥 Chunk 4: 24576 bytes
cartesia-client.ts:98 📥 Chunk 8: 24576 bytes
cartesia-client.ts:98 📥 Chunk 5: 24576 bytes
cartesia-client.ts:98 📥 Chunk 79: 24576 bytes
cartesia-client.ts:98 📥 Chunk 9: 24576 bytes
cartesia-client.ts:98 📥 Chunk 80: 24576 bytes
cartesia-client.ts:98 📥 Chunk 6: 24576 bytes
cartesia-client.ts:98 📥 Chunk 7: 24576 bytes
cartesia-client.ts:98 📥 Chunk 10: 24576 bytes
cartesia-client.ts:98 📥 Chunk 81: 24576 bytes
cartesia-client.ts:98 📥 Chunk 11: 24576 bytes
cartesia-client.ts:98 📥 Chunk 8: 24576 bytes
cartesia-client.ts:98 📥 Chunk 82: 24576 bytes
cartesia-client.ts:98 📥 Chunk 9: 24576 bytes
cartesia-client.ts:98 📥 Chunk 12: 24576 bytes
cartesia-client.ts:98 📥 Chunk 83: 24576 bytes
cartesia-client.ts:98 📥 Chunk 10: 24576 bytes
cartesia-client.ts:98 📥 Chunk 13: 24576 bytes
cartesia-client.ts:98 📥 Chunk 11: 24576 bytes
cartesia-client.ts:98 📥 Chunk 84: 24576 bytes
cartesia-client.ts:98 📥 Chunk 14: 24576 bytes
cartesia-client.ts:98 📥 Chunk 12: 24576 bytes
cartesia-client.ts:98 📥 Chunk 85: 24576 bytes
cartesia-client.ts:98 📥 Chunk 13: 24576 bytes
cartesia-client.ts:98 📥 Chunk 15: 24576 bytes
cartesia-client.ts:98 📥 Chunk 86: 24576 bytes
cartesia-client.ts:98 📥 Chunk 16: 24576 bytes
cartesia-client.ts:98 📥 Chunk 14: 24576 bytes
cartesia-client.ts:98 📥 Chunk 15: 24576 bytes
cartesia-client.ts:98 📥 Chunk 87: 24576 bytes
cartesia-client.ts:98 📥 Chunk 17: 24576 bytes
cartesia-client.ts:98 📥 Chunk 88: 24576 bytes
cartesia-client.ts:98 📥 Chunk 16: 24576 bytes
cartesia-client.ts:98 📥 Chunk 17: 24576 bytes
cartesia-client.ts:98 📥 Chunk 18: 24576 bytes
cartesia-client.ts:98 📥 Chunk 89: 24576 bytes
cartesia-client.ts:98 📥 Chunk 19: 24576 bytes
cartesia-client.ts:98 📥 Chunk 18: 24576 bytes
cartesia-client.ts:98 📥 Chunk 90: 24576 bytes
cartesia-client.ts:98 📥 Chunk 19: 24576 bytes
cartesia-client.ts:98 📥 Chunk 20: 24576 bytes
cartesia-client.ts:98 📥 Chunk 91: 24576 bytes
cartesia-client.ts:98 📥 Chunk 20: 24576 bytes
cartesia-client.ts:98 📥 Chunk 21: 24576 bytes
cartesia-client.ts:98 📥 Chunk 92: 8192 bytes
cartesia-client.ts:114 ✅ Received done message from Cartesia
cartesia-client.ts:140 ✅ WebSocket streaming completed in 4970ms
cartesia-client.ts:141    Received 92 chunks
cartesia-client.ts:150 ✅ Created final audio URL: blob:http://localhost:3000/8204f7b4-e47a-4202-ac40...
cartesia-client.ts:98 📥 Chunk 21: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 22: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 23: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 24: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 25: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 26: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 27: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 28: 24576 bytes
2cartesia-client.ts:98 📥 Chunk 29: 24576 bytes
cartesia-client.ts:98 📥 Chunk 30: 24576 bytes
cartesia-client.ts:98 📥 Chunk 31: 24576 bytes
cartesia-client.ts:98 📥 Chunk 30: 24576 bytes
cartesia-client.ts:98 📥 Chunk 32: 24576 bytes
cartesia-client.ts:98 📥 Chunk 31: 24576 bytes
cartesia-client.ts:98 📥 Chunk 33: 24576 bytes
cartesia-client.ts:98 📥 Chunk 32: 24576 bytes
cartesia-client.ts:98 📥 Chunk 34: 24576 bytes
cartesia-client.ts:98 📥 Chunk 33: 24576 bytes
cartesia-client.ts:98 📥 Chunk 35: 24576 bytes
cartesia-client.ts:98 📥 Chunk 34: 24576 bytes
cartesia-client.ts:98 📥 Chunk 36: 24576 bytes
cartesia-client.ts:98 📥 Chunk 37: 24576 bytes
cartesia-client.ts:98 📥 Chunk 35: 24576 bytes
cartesia-client.ts:98 📥 Chunk 38: 24576 bytes
cartesia-client.ts:98 📥 Chunk 36: 24576 bytes
cartesia-client.ts:98 📥 Chunk 37: 24576 bytes
cartesia-client.ts:98 📥 Chunk 39: 24576 bytes
cartesia-client.ts:98 📥 Chunk 38: 24576 bytes
cartesia-client.ts:98 📥 Chunk 40: 24576 bytes
cartesia-client.ts:98 📥 Chunk 41: 24576 bytes
cartesia-client.ts:98 📥 Chunk 39: 24576 bytes
cartesia-client.ts:98 📥 Chunk 42: 24576 bytes
cartesia-client.ts:98 📥 Chunk 40: 24576 bytes
cartesia-client.ts:98 📥 Chunk 43: 24576 bytes
cartesia-client.ts:98 📥 Chunk 41: 24576 bytes
cartesia-client.ts:98 📥 Chunk 44: 24576 bytes
cartesia-client.ts:98 📥 Chunk 42: 24576 bytes
cartesia-client.ts:98 📥 Chunk 45: 24576 bytes
cartesia-client.ts:98 📥 Chunk 43: 24576 bytes
cartesia-client.ts:98 📥 Chunk 46: 24576 bytes
cartesia-client.ts:98 📥 Chunk 44: 24576 bytes
cartesia-client.ts:98 📥 Chunk 47: 24576 bytes
cartesia-client.ts:98 📥 Chunk 48: 24576 bytes
cartesia-client.ts:98 📥 Chunk 45: 24576 bytes
cartesia-client.ts:98 📥 Chunk 49: 24576 bytes
cartesia-client.ts:98 📥 Chunk 46: 24576 bytes
cartesia-client.ts:98 📥 Chunk 50: 24576 bytes
cartesia-client.ts:98 📥 Chunk 47: 24576 bytes
cartesia-client.ts:98 📥 Chunk 51: 24576 bytes
cartesia-client.ts:98 📥 Chunk 48: 24576 bytes
cartesia-client.ts:98 📥 Chunk 52: 24576 bytes
cartesia-client.ts:98 📥 Chunk 49: 24576 bytes
cartesia-client.ts:98 📥 Chunk 53: 24576 bytes
cartesia-client.ts:98 📥 Chunk 54: 24576 bytes
cartesia-client.ts:98 📥 Chunk 50: 24576 bytes
cartesia-client.ts:98 📥 Chunk 55: 24576 bytes
cartesia-client.ts:98 📥 Chunk 51: 24576 bytes
cartesia-client.ts:98 📥 Chunk 56: 24576 bytes
cartesia-client.ts:98 📥 Chunk 52: 24576 bytes
cartesia-client.ts:98 📥 Chunk 57: 24576 bytes
cartesia-client.ts:98 📥 Chunk 58: 24576 bytes
cartesia-client.ts:98 📥 Chunk 53: 24576 bytes
cartesia-client.ts:98 📥 Chunk 59: 24576 bytes
cartesia-client.ts:98 📥 Chunk 54: 24576 bytes
cartesia-client.ts:98 📥 Chunk 60: 24576 bytes
cartesia-client.ts:98 📥 Chunk 55: 24576 bytes
cartesia-client.ts:98 📥 Chunk 61: 24576 bytes
cartesia-client.ts:98 📥 Chunk 56: 24576 bytes
cartesia-client.ts:98 📥 Chunk 62: 24576 bytes
cartesia-client.ts:98 📥 Chunk 57: 24576 bytes
cartesia-client.ts:98 📥 Chunk 63: 24576 bytes
cartesia-client.ts:98 📥 Chunk 64: 24576 bytes
cartesia-client.ts:98 📥 Chunk 58: 24576 bytes
cartesia-client.ts:98 📥 Chunk 65: 24576 bytes
cartesia-client.ts:98 📥 Chunk 59: 24576 bytes
cartesia-client.ts:98 📥 Chunk 66: 24576 bytes
cartesia-client.ts:98 📥 Chunk 60: 24576 bytes
cartesia-client.ts:98 📥 Chunk 67: 24576 bytes
cartesia-client.ts:98 📥 Chunk 61: 24576 bytes
cartesia-client.ts:98 📥 Chunk 68: 24576 bytes
cartesia-client.ts:98 📥 Chunk 62: 24576 bytes
cartesia-client.ts:98 📥 Chunk 69: 24576 bytes
cartesia-client.ts:98 📥 Chunk 70: 24576 bytes
cartesia-client.ts:98 📥 Chunk 63: 24576 bytes
cartesia-client.ts:98 📥 Chunk 71: 24576 bytes
cartesia-client.ts:98 📥 Chunk 64: 24576 bytes
cartesia-client.ts:98 📥 Chunk 72: 24576 bytes
cartesia-client.ts:98 📥 Chunk 65: 24576 bytes
cartesia-client.ts:98 📥 Chunk 73: 24576 bytes
cartesia-client.ts:98 📥 Chunk 66: 24576 bytes
cartesia-client.ts:98 📥 Chunk 74: 24576 bytes
cartesia-client.ts:98 📥 Chunk 67: 24576 bytes
cartesia-client.ts:98 📥 Chunk 75: 24576 bytes
cartesia-client.ts:98 📥 Chunk 68: 24576 bytes
cartesia-client.ts:98 📥 Chunk 76: 24576 bytes
cartesia-client.ts:98 📥 Chunk 69: 24576 bytes
cartesia-client.ts:98 📥 Chunk 77: 24576 bytes
cartesia-client.ts:98 📥 Chunk 70: 8192 bytes
cartesia-client.ts:114 ✅ Received done message from Cartesia
cartesia-client.ts:140 ✅ WebSocket streaming completed in 6920ms
cartesia-client.ts:141    Received 70 chunks
cartesia-client.ts:150 ✅ Created final audio URL: blob:http://localhost:3000/5902f473-1c4f-442e-8b38...
cartesia-client.ts:98 📥 Chunk 78: 24576 bytes
cartesia-client.ts:98 📥 Chunk 79: 24576 bytes
cartesia-client.ts:98 📥 Chunk 80: 24576 bytes
cartesia-client.ts:98 📥 Chunk 81: 24576 bytes
cartesia-client.ts:98 📥 Chunk 82: 24576 bytes
cartesia-client.ts:98 📥 Chunk 83: 24576 bytes
cartesia-client.ts:98 📥 Chunk 84: 24576 bytes
cartesia-client.ts:98 📥 Chunk 85: 24576 bytes
cartesia-client.ts:98 📥 Chunk 86: 24576 bytes
cartesia-client.ts:98 📥 Chunk 87: 24576 bytes
cartesia-client.ts:98 📥 Chunk 88: 24576 bytes
cartesia-client.ts:98 📥 Chunk 89: 24576 bytes
cartesia-client.ts:98 📥 Chunk 90: 24576 bytes
cartesia-client.ts:98 📥 Chunk 91: 24576 bytes
cartesia-client.ts:98 📥 Chunk 92: 24576 bytes
cartesia-client.ts:98 📥 Chunk 93: 24576 bytes
cartesia-client.ts:98 📥 Chunk 94: 24576 bytes
cartesia-client.ts:98 📥 Chunk 95: 24576 bytes
cartesia-client.ts:98 📥 Chunk 96: 24576 bytes
cartesia-client.ts:98 📥 Chunk 97: 24576 bytes
cartesia-client.ts:98 📥 Chunk 98: 24576 bytes
cartesia-client.ts:98 📥 Chunk 99: 24576 bytes
cartesia-client.ts:98 📥 Chunk 100: 24576 bytes
cartesia-client.ts:98 📥 Chunk 101: 24576 bytes
cartesia-client.ts:98 📥 Chunk 102: 24576 bytes
cartesia-client.ts:98 📥 Chunk 103: 24576 bytes
cartesia-client.ts:98 📥 Chunk 104: 24576 bytes
cartesia-client.ts:98 📥 Chunk 105: 24576 bytes
cartesia-client.ts:98 📥 Chunk 106: 24576 bytes
cartesia-client.ts:98 📥 Chunk 107: 8192 bytes
cartesia-client.ts:114 ✅ Received done message from Cartesia
cartesia-client.ts:140 ✅ WebSocket streaming completed in 7893ms
cartesia-client.ts:141    Received 107 chunks
cartesia-client.ts:150 ✅ Created final audio URL: blob:http://localhost:3000/e5fe0a6a-7189-4e27-90b6...