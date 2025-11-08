Cool, let’s lock this so you can hand it to Cursor without “uhh what did we mean here?”.

I’ll do it in two parts:

1. **What this feature actually does** (with use cases so it’s clear)
2. **Full build plan for Cursor** (states, commands, listening rules, API, DB, prompts)

You can copy-paste part 2 straight into Cursor.

---

## 1. What it actually does (use cases)

You’re listening to a book.

### Use case 1 – quick insight

* You: “note”
* Reader pauses, right paragraph is highlighted, note panel opens.
* You: “write this: I can turn this into a cold email flow.”
* It writes that as a note, shows it.
* You: “done”
* It saves, shows 📝 on that paragraph, asks “continue?”

### Use case 2 – long thinking (your 10s problem)

* You: “note”
* You start talking… you pause… you talk again… it **keeps listening** because you’re still in “write” mode.
* When you finally say a new command (“done”, “think about this”, “ai command…”) it switches mode.
* So you don’t have to fit your brain in 10 seconds.

### Use case 3 – AI expand

* You: “note”
* You: “think about this: this part only works if you have audience”
* App sends: the paragraph + the whole chapter summary + the book summary + what you said → to LLM
* LLM writes a clean insight
* Panel shows it
* You: “make a linkedin post”
* It generates a post from that note
* You: “done”

### Use case 4 – connect ideas

* You: “note”
* You: “write this: this depends on offer”
* You: “connect to offers”
* It saves a note for this paragraph with `targetRef = "offers"`
* You: “done”

So: voice → panel → keep talking until you change command → save.

---

## 2. Full plan for Cursor

Paste this 👇

---

**Goal:** add a voice-first, stateful note system to the reader so that:

* saying “note” pauses reading and opens a note panel tied to the current paragraph
* user can dictate multiple times (not limited to 10s) until they say a new command
* user can invoke AI to rewrite/expand using excerpt + chapter + book + current note
* user can save and we tag the paragraph

---

### 1. States

We need two levels of state.

**Reader-level:**

* `READING` – audio playing
* `NOTE_MODE` – note panel open, audio paused
* `RESUME_READY` – note saved, waiting to resume

**Note-level:**

* `NOTE_IDLE` – panel open, waiting for first command
* `NOTE_WRITE` – user is dictating text
* `NOTE_AI` – we are sending to AI to rewrite/expand
* `NOTE_CONNECT` – user is specifying a connection
* `NOTE_ACTION` – user asked for an action (e.g. make linkedin post)

We must keep both states in React so we always know what to do with new speech.

---

### 2. Voice commands

**Global (only in READING):**

* `"note"` → pause audio, open panel, highlight current paragraph, set:

  * readerState = `NOTE_MODE`
  * noteState = `NOTE_IDLE`
* `"continue"` → if in `RESUME_READY`, resume audio, go to `READING`
* `"cancel"` → close panel, go to `READING`

**Inside NOTE_MODE:**

* `"write this ..."` → noteState = `NOTE_WRITE`
* `"add more"` → noteState = `NOTE_WRITE` (append)
* `"think about this ..."` → noteState = `NOTE_AI`
* `"ai command ..."` → noteState = `NOTE_AI` (but pass the rest as custom instruction)
* `"connect to ..."` → noteState = `NOTE_CONNECT`
* `"make linkedin post"` → noteState = `NOTE_ACTION`
* `"done"` → save and close
* `"cancel"` → discard or save draft and close

We only support these. If STT returns something else in NOTE_MODE, we treat it as content for the current noteState.

---

### 3. Continuous listening (no 10s limit)

We change the recording logic like this:

* When we enter a “listening” note state (`NOTE_WRITE`, `NOTE_CONNECT`, or `NOTE_AI` where the user is giving instructions), we start a **continuous VAD session** on the frontend.
* We accumulate speech into a buffer until we detect a **new command phrase** or a **long silence (e.g. 4–5 seconds)**.
* On each speech chunk end, we immediately send it to STT and process it according to the current noteState.
* We **do not** exit NOTE_MODE on silence. We stay in the same state so the user can talk again.
* We **only** leave NOTE_MODE on `"done"` or `"cancel"`.

So the rule is:

> stay in the current note command until the user says another command.

That solves your “I’m not an LLM, I talk in parts” issue.

---

### 4. Command indicators (UI)

In the note panel add a small indicator at the top-left that shows the current noteState:

* `NOTE_WRITE` → show 🖊️ “Writing”
* `NOTE_AI` → show 🧠 “AI”
* `NOTE_CONNECT` → show 🔗 “Connect”
* `NOTE_ACTION` → show ⚙️ “Action”
* after save → ✅ “Saved”

Whenever the speech handler detects a **new command**, we update this indicator and play a tiny pulse animation so user knows we switched modes.

---

### 5. How each command should work

#### 5.1 `"note"`

* pause audio
* capture:

  * documentId
  * chapterId
  * segmentIndex
  * segmentText (the actual paragraph/segment shown)
  * (optional) current chapter summary and book summary on the backend
* open note panel with:

  * title: “New note”
  * body: “”
  * sourceExcerpt: segmentText
* readerState = `NOTE_MODE`
* noteState = `NOTE_IDLE`
* highlight the paragraph in the reader

#### 5.2 `"write this ..."` (and `"add more"`)

* noteState = `NOTE_WRITE`
* the STT result **after** “write this” is appended to the note body
* if body was empty → set it
* if body had text → append with a newline
* indicator = 🖊️
* stay in `NOTE_WRITE` until a new command is heard

#### 5.3 `"think about this ..."`

This is AI auto-note.

* noteState = `NOTE_AI`

* we send to backend:

  * userId
  * documentId
  * chapterId
  * segmentText
  * **chapter summary** (backend can fetch)
  * **book summary** (backend can fetch)
  * current note body (if there is one)
  * user STT text (the thing after “think about this”)

* backend calls LLM with a prompt like:

  > “You are cleaning a user’s voice note.
  > Book excerpt: [segmentText]
  > Chapter summary: [chapterSummary]
  > Book summary: [bookSummary]
  > Existing note (if any): [body]
  > User said: [userSpeech]
  > Write a short note with a clear title (4–8 words) and a body (1–3 sentences) in simple language.
  > Return JSON: { "title": "...", "body": "..." }”

* frontend replaces the note’s title/body with what LLM returned

* indicator = 🧠

* stay in NOTE_AI (so user can say “ai command…” next)

#### 5.4 `"ai command ..."` (custom AI)

* same as above (`NOTE_AI`) but we also pass the user’s instruction directly:

  ```json
  {
    "instruction": "make this into 3 steps for someone with no audience"
  }
  ```

* backend puts that in the system/user messages so the AI follows it

* result replaces body

* indicator = 🧠

#### 5.5 `"connect to ..."`

* noteState = `NOTE_CONNECT`
* take the rest of the STT text and store in `targetRef`
* indicator = 🔗
* keep panel open

#### 5.6 `"make linkedin post"`

* noteState = `NOTE_ACTION`
* send current note body to backend
* backend asks LLM: “write a linkedin post based on this note”
* show it under the main note (do not overwrite main body)
* indicator = ⚙️

#### 5.7 `"done"`

* assemble the note and send to `/api/save-note`
* close panel
* add 📝 tag to that paragraph in the reader
* readerState = `RESUME_READY`
* indicator = ✅

---

### 6. Manual controls

The note panel must also have manual controls for when STT fails:

* title input (text)
* body textarea
* source excerpt view with toggle “full paragraph / sentence only”
* buttons for: Write, AI, Connect, Action, Done (same as voice)

These buttons just set the noteState and trigger the same logic.

---

### 7. Backend API

Create `/api/save-note`:

**Input:**

```json
{
  "userId": "u1",
  "documentId": "d1",
  "chapterId": "c1",
  "segmentIndex": 3,
  "kind": "insight",
  "title": "Use this for cold outreach",
  "body": "The method can be adapted to cold email...",
  "sourceExcerpt": "Warm outreach is when...",
  "targetRef": "offers"
}
```

**Logic:**

* insert into DB
* return the saved note

---

### 8. DB model

```prisma
model VoiceNote {
  id            String   @id @default(cuid())
  userId        String
  documentId    String
  chapterId     String
  segmentIndex  Int
  kind          String   // "insight" | "action" | "connection" | "excerpt"
  title         String
  body          String
  sourceExcerpt String
  targetRef     String?
  createdAt     DateTime @default(now())
}
```

**Kind inference on frontend:**

* last command was “connect to…” → "connection"
* last command was “make linkedin post” → "action"
* else → "insight"

---

### 9. RAG / context part (per your point #2)

For **any AI-related command** (`think about this`, `ai command`, “make linkedin post” if you want context), the backend must build context like this:

1. take `segmentText` (passed from frontend)
2. fetch `chapterSummary` for that chapter from DB
3. fetch `bookSummary` for that document from DB
4. include `currentNoteBody` (what the user has already written/said)

Then call the LLM.

So the AI always sees: **excerpt + chapter + book + what user already wrote**.

That’s exactly what you wanted.

---

That’s the finalized experience. You can paste this to Cursor and it should know what to build.
