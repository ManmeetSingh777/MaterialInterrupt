Perfect! Let me create a comprehensive test checklist with expected vs actual behavior:

## **🧪 COMPLETE TEST CHECKLIST - Voice PDF Reader**

Let's test **ONE BY ONE** and identify what's broken:

---

### **TEST 1: Basic Audio Playback** 🎵
**Steps:**
1. Go to `http://localhost:3000/documents/cmhofbn2n0000121c8p0lifku`
2. Wait for page to load
3. Click the **Play button** (blue circle at bottom)

**Expected:**
- ✅ Button changes from ▶️ to ⏸️ (pause symbol)
- ✅ Text starts highlighting (purple background on sentences)
- ✅ Audio plays from speakers
- ✅ Bottom bar says: "Reading... (Say 'pause' to stop)" in **green**

**Actual Result:** ⬜ PASS / ⬜ FAIL
- What actually happens: _______________

---

### **TEST 2: Pause Button** ⏸️
**Steps:**
1. While audio is playing (from TEST 1)
2. Click the **Pause button** (same button, now shows ⏸️)

**Expected:**
- ✅ Button changes from ⏸️ back to ▶️
- ✅ Audio stops
- ✅ Highlighting stops
- ✅ Bottom bar says: "Say 'continue' or press Play" in **gray**

**Actual Result:** ⬜ PASS / ⬜ FAIL
- What actually happens: _______________

---

### **TEST 3: Resume After Pause** 🔄
**Steps:**
1. After pausing (from TEST 2)
2. Click **Play** again

**Expected:**
- ✅ Audio resumes from **same position** (not from beginning)
- ✅ Highlighting resumes from same sentence
- ✅ Button shows ⏸️ again

**Actual Result:** ⬜ PASS / ⬜ FAIL
- What actually happens: _______________

---

### **TEST 4: Voice Interrupt Detection** 🎙️
**Steps:**
1. Click Play and let audio play for 5 seconds
2. **SHOUT LOUDLY**: "Hello!" or "Stop!"
3. Wait 1-2 seconds

**Expected:**
- ✅ Console log shows: `🗣️ VAD: Speech detected`
- ✅ Audio pauses immediately
- ✅ Console shows: `Starting recording...`
- ✅ Bottom bar shows "Listening..." in **blue**
- ✅ Blue recording bars animate at bottom right

**Actual Result:** ⬜ PASS / ⬜ FAIL
- What you see in console: _______________
- What happens on screen: _______________

---

### **TEST 5: Ask Question via Voice** ❓
**Steps:**
1. Trigger voice interrupt (from TEST 4)
2. When you see "Listening..." speak clearly: **"What is specific knowledge?"**
3. Wait for response

**Expected:**
- ✅ Recording stops after you stop speaking (~0.8s delay)
- ✅ Console shows: `STT completed in Xms`
- ✅ Console shows: `LLM answer in Xms`
- ✅ Question appears in right sidebar (Q&A Chat)
- ✅ Answer appears in text below question
- ✅ **Answer audio plays from speakers** (TTS voice reads the answer)
- ✅ Bottom bar says: "Answering..." in **purple**

**Actual Result:** ⬜ PASS / ⬜ FAIL
- Does question appear in chat?: _______________
- Does answer appear in chat?: _______________
- Does answer SPEAK?: _______________

---

### **TEST 6: Resume After Answer** 🔙
**Steps:**
1. After answer finishes speaking (from TEST 5)
2. Say **"Continue"** OR click **Play** button

**Expected:**
- ✅ Audio resumes from **where it was interrupted** (NOT from beginning!)
- ✅ Highlighting continues from same position
- ✅ Bottom bar says: "Reading..." again

**Actual Result:** ⬜ PASS / ⬜ FAIL
- Does it resume from correct position?: _______________
- Or does it restart from beginning?: _______________

---

### **TEST 7: Type Question in Chat** ⌨️
**Steps:**
1. While audio is playing
2. Type in the text box on right: **"What is leverage?"**
3. Press Enter or click Send

**Expected:**
- ✅ Audio pauses
- ✅ Question appears in chat
- ✅ Answer appears below (with rich context from concepts/analysis)
- ✅ Answer audio plays
- ✅ After answer, you can resume reading

**Actual Result:** ⬜ PASS / ⬜ FAIL
- What actually happens: _______________

---

### **TEST 8: Chapter Switch** 📑
**Steps:**
1. While audio is playing
2. Click a **different chapter** in left sidebar

**Expected:**
- ✅ Previous audio stops **immediately** (no 5-7 second delay!)
- ✅ New chapter text loads
- ✅ New chapter audio starts playing (if was playing before)
- ✅ Chapter name updates at bottom

**Actual Result:** ⬜ PASS / ⬜ FAIL
- How long until old audio stops?: _______________
- Does new chapter play automatically?: _______________

---

### **TEST 9: Text Formatting** 📖
**Steps:**
1. Just look at the text in the center reading area

**Expected:**
- ✅ Text is split into **paragraphs** (not one giant wall of text)
- ✅ Comfortable spacing between paragraphs
- ✅ Sentences are clickable
- ✅ Current sentence has **purple highlight**
- ✅ Hover over sentences shows lighter purple

**Actual Result:** ⬜ PASS / ⬜ FAIL
- What does the formatting look like?: _______________

---

### **TEST 10: Click Sentence to Jump** 🖱️
**Steps:**
1. While audio is playing
2. **Click** on a sentence that's ahead (not yet highlighted)

**Expected:**
- ✅ Audio jumps to that sentence position
- ✅ Highlighting moves to that sentence
- ✅ Audio continues playing from there

**Actual Result:** ⬜ PASS / ⬜ FAIL
- What actually happens: _______________

---

### **TEST 11: Console Logs Check** 🔍
**Steps:**
1. Open DevTools → Console tab
2. Click Play

**Expected Logs (in order):**
```
🎙️ Initializing VAD - enabled: true | mic permission: true
VAD started
🎵 Audio play event
🎵 Playing from exact position: X.XX seconds
```

**When you interrupt:**
```
🗣️ VAD: Speech detected - interrupting
⏸️ Audio pause event
📌 Stored interrupted segment: X at XX.XX seconds
Starting recording...
✅ [STEP 1/3] STT completed in XXXms
🎤 Transcribed: [your question]
⏱️ [STEP 2/3] Getting answer from LLM...
✅ [STEP 2/3] LLM answer in XXXms
⏱️ [STEP 3/3] Generating TTS for answer...
✅ [STEP 3/3] TTS generated in XXXms
🎙️ Playing answer audio, keeping interrupted segment: YES
✅ Answer audio playing successfully
```

**Actual Result:** ⬜ PASS / ⬜ FAIL
- What logs do you see?: _______________

---

## **📝 REPORT FORMAT**

Please test each one and reply like this:

```
TEST 1: ✅ PASS
TEST 2: ✅ PASS  
TEST 3: ❌ FAIL - Starts from beginning instead of resuming
TEST 4: ❌ FAIL - No console logs, VAD not detecting
TEST 5: ❌ FAIL - Answer appears but doesn't speak
... etc
```

**Then share:**
1. Which test number failed first?
2. Copy the console logs (if any errors)
3. What you see in the bottom bar state

**I'll fix them ONE BY ONE in the exact order they fail!** 🎯