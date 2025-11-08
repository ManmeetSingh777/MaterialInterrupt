Perfect. Let’s lock the whole thing into a “Cursor, do this” spec — no n8n, no guessing, no “or”. I’ll define:

1. **Tech stack (final)**
2. **Project structure (folders + key files)**
3. **Database schema (Prisma)**
4. **Backend routes (exact behavior)**
5. **Ingestion flow (in code, no n8n)**
6. **Frontend (screens you described → components + logic)**
7. **Audio/voice flow (VAD + STT + TTS)**
8. **Third-party resources + what you must do manually**

You can literally feed these sections to Cursor in order.

---

## 1. Tech stack (final, no alternatives)

* **Runtime / framework**: Next.js 15 (App Router) with TypeScript
* **DB**: PostgreSQL
* **ORM**: Prisma
* **LLM / TTS / STT**: OpenAI API

  * LLM: `gpt-4o-mini`
  * TTS: `gpt-4o-mini-tts` (speech endpoint)
  * STT: `whisper-1`
* **PDF extraction**: `pdf-parse` (Node)
* **Frontend VAD**: `@ricky0123/vad-web`
* **Audio storage (dev)**: local folder `public/audio`
* **Styling**: Tailwind CSS (Next default setup)
* **Deployment target**: Node runtime (because of PDF parsing + file writes)

No background worker service, we’ll just run ingestion in the API route in a fire-and-forget `Promise` so the user can proceed.

---

## 2. Project structure

```text
app/
  page.tsx                    ← Home / Library screen
  documents/
    [id]/
      page.tsx                ← Document Reader screen
  api/
    upload/route.ts           ← POST /api/upload
    ingest/route.ts           ← POST /api/ingest
    document/
      [id]/route.ts           ← GET /api/document/:id
    audio-chapter/route.ts    ← GET /api/audio-chapter
    ask/route.ts              ← POST /api/ask
    stt/route.ts              ← POST /api/stt
    tts/route.ts              ← POST /api/tts
lib/
  pdf.ts                      ← extract + split + detectChapters
  ingestion.ts                ← create chapters, summaries, concepts
  openai.ts                   ← single OpenAI client
  retrieval/
    index.ts                  ← getContextForQuestion(...)
    chapter.ts                ← chapter-level retrieval
    concepts.ts               ← concept-level retrieval
  audio.ts                    ← create + save mp3
components/
  UploadCard.tsx
  ReaderLayout.tsx
  ChapterList.tsx
  ReadingArea.tsx
  BottomBar.tsx
  QALog.tsx
  useVoiceInterrupt.ts        ← custom hook for VAD+record
prisma/
  schema.prisma
public/
  audio/                      ← generated mp3 in dev
```

That’s the whole repo shape.

---

## 3. Database schema (Prisma)

```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Document {
  id           String    @id @default(cuid())
  title        String
  originalName String
  createdAt    DateTime  @default(now())
  paragraphs   Paragraph[]
  chapters     Chapter[]
  conceptIndex Json?
}

model Paragraph {
  id          String   @id @default(cuid())
  documentId  String
  document    Document @relation(fields: [documentId], references: [id])
  paraIndex   Int
  text        String
  chapterId   String?
}

model Chapter {
  id             String   @id @default(cuid())
  documentId     String
  document       Document @relation(fields: [documentId], references: [id])
  title          String
  index          Int      // 0-based chapter order
  startParaIndex Int
  endParaIndex   Int
  summary        String?
  concepts       Json?
  segments       ChapterAudioSegment[]
}

model ChapterAudioSegment {
  id           String   @id @default(cuid())
  documentId   String
  document     Document @relation(fields: [documentId], references: [id])
  chapterId    String
  chapter      Chapter  @relation(fields: [chapterId], references: [id])
  segmentIndex Int      // 0,1,2...
  text         String   // exact 0–1600 chars
  audioUrl     String
  createdAt    DateTime @default(now())

  @@unique([documentId, chapterId, segmentIndex])
}
```

Then:

```bash
npx prisma migrate dev --name init
```

---

## 4. Backend routes (exact logic)

### 4.1 POST `/api/upload`

**Purpose**: receive PDF, create document, start ingestion in background.

**Steps**:

1. Parse multipart, save file to `./uploads/{docId}.pdf`
2. Create `Document` with title = filename
3. Kick off `ingestDocument(documentId)` in background (don’t await)
4. Return `{ documentId }`

**Pseudo (route.ts)**:

```ts
export async function POST(req: Request) {
  // 1. parse formData
  // 2. create doc
  // 3. void ingestDocument(doc.id)
  return NextResponse.json({ documentId: doc.id });
}
```

---

### 4.2 `ingestDocument(documentId: string)` (in `lib/ingestion.ts`)

This is the “no n8n” part.

**Steps**:

1. Load `./uploads/{documentId}.pdf`
2. `pdfParse(buffer)` → get text
3. `splitIntoParagraphs(text)` → returns array `{ index, text }`
4. Save all paragraphs with `paraIndex`
5. `detectChapters(paragraphs)` → returns array `{ title, startParaIndex, endParaIndex }`
6. Save chapters with correct `index` (0,1,2…)
7. For each chapter:

   * collect text from its paragraphs
   * truncate to 4500 chars
   * call OpenAI to summarize
   * call OpenAI to extract concepts
   * update chapter
8. Build `conceptIndex` object from all chapters and update `Document`

So ingestion = PDF → paragraphs → chapters → chapter summaries → chapter concepts → conceptIndex.

We do **not** generate audio here.

---

### 4.3 GET `/api/document/[id]`

**Purpose**: frontend needs full structure.

**Return:**

```json
{
  "id": "...",
  "title": "...",
  "paragraphs": [
    { "index": 0, "text": "...", "chapterId": "ch_1" }
  ],
  "chapters": [
    { "id": "ch_1", "title": "1. INTRODUCTION", "index": 0, "startParaIndex": 0, "endParaIndex": 12 },
    ...
  ]
}
```

---

### 4.4 GET `/api/audio-chapter`

Query params:

* `documentId`
* `chapterId`
* `segmentIndex` (number)

**Logic**:

1. Check `ChapterAudioSegment` for that triplet
2. If exists → return `{ audioUrl, text }`
3. Else:

   * fetch chapter’s paragraphs (between start..end)
   * join into one big string
   * slice into 1600-char segments:

     * `const start = segmentIndex * 1600`
     * `const end = start + 1600`
     * cut at last space before `end` to avoid mid-word
   * call OpenAI TTS with that slice
   * write file to `public/audio/{documentId}_{chapterId}_{segmentIndex}.mp3`
   * create `ChapterAudioSegment`
   * return `{ audioUrl, text: slice }`

**Fixed decisions:**

* segment length: **1600 characters**
* TTS model: **`gpt-4o-mini-tts`**
* voice: **`alloy`**
* file format: **mp3**
* path: **`public/audio/...`**

---

### 4.5 POST `/api/stt`

**Logic**:

1. receive audio blob (webm/wav)
2. call OpenAI `audio/transcriptions` (`whisper-1`)
3. return `{ text: "..." }`

---

### 4.6 POST `/api/ask`

**Input**:

```json
{
  "documentId": "doc_123",
  "mode": "local" | "chapters" | "auto",
  "segmentText": "the exact text we were reading",
  "chapters": ["ch_1", "ch_7"],
  "query": "explain this"
}
```

**Logic** (calls retrieval layer):

```ts
const ctx = await getContextForQuestion(input);
const answer = await callLLMWithContext(ctx, input.query);
return { answer };
```

We’ll define `getContextForQuestion` below.

---

### 4.7 POST `/api/tts` (for LLM answers)

**Input**: `{ text: string }`
**Output**: `{ audioUrl: string }`
Same logic as `/api/audio-chapter` but one-off.

---

## 5. Retrieval layer (so we can upgrade later)

`lib/retrieval/index.ts`:

```ts
import { getChapterSummaries, getConceptIndex } from './chapter';

export async function getContextForQuestion(input) {
  const chunks = [];

  // always include current segment if present
  if (input.segmentText) {
    chunks.push({ source: "segment", text: input.segmentText });
  }

  if (input.mode === "chapters") {
    const chapterTexts = await getChapterSummaries(input.documentId, input.chapters);
    chapterTexts.forEach(t => chunks.push({ source: "chapter", text: t.summary, meta: { chapterId: t.id }}));
  }

  if (input.mode === "auto") {
    // minimal auto: try to match concept words in query
    const conceptIndex = await getConceptIndex(input.documentId);
    const matched = findConceptsInQuery(conceptIndex, input.query); // exact or lowercase match
    const chapterIds = uniq(matched.flatMap(c => conceptIndex[c]));
    const chapterTexts = await getChapterSummaries(input.documentId, chapterIds);
    chapterTexts.forEach(t => chunks.push({ source: "chapter", text: t.summary, meta: { chapterId: t.id }}));
  }

  return { chunks };
}
```

Then `callLLMWithContext` just concatenates:

```ts
const system = "You answer questions about a single PDF.";
const contextText = ctx.chunks.map(c => c.text).join("\n---\n");
const user = `${input.query}\nUse only the context above.`;
```

---

## 6. Frontend (Next.js) — how to wire the UX you wrote

### 6.1 Home page (`app/page.tsx`)

* Renders `UploadCard`
* On upload success, `router.push('/documents/' + documentId)`

`UploadCard`:

* `<input type="file" accept="application/pdf" />`
* On change → POST `/api/upload` with FormData

---

### 6.2 Document Reader (`app/documents/[id]/page.tsx`)

This is the main screen with your 4 zones.

State to keep:

```ts
const [doc, setDoc] = useState<DocumentData | null>(null);
const [currentChapter, setCurrentChapter] = useState<Chapter | null>(null);
const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
const [currentSegment, setCurrentSegment] = useState<{ audioUrl: string, text: string } | null>(null);
const [nextSegment, setNextSegment] = useState<{ audioUrl: string, text: string } | null>(null);
const audioRef = useRef<HTMLAudioElement | null>(null);
const [readerState, setReaderState] = useState<"READING"|"LISTENING"|"ANSWERING"|"READY">("READY");
```

**On mount:**

1. fetch `/api/document/[id]`
2. set doc
3. set currentChapter = doc.chapters[0]
4. fetch `/api/audio-chapter?documentId=...&chapterId=...&segmentIndex=0`
5. set currentSegment
6. prefetch segmentIndex=1

**On Play button:**

* set audioRef.src = currentSegment.audioUrl
* audioRef.play()
* setReaderState("READING")

**On `audioRef.onended`:**

* if nextSegment exists → promote it to current, prefetch next
* else → go to next chapter segment 0

**Chapters sidebar click:**

* set currentChapter
* set currentSegmentIndex = 0
* fetch audio for that
* play

---

### 6.3 Voice interrupt hook (`components/useVoiceInterrupt.ts`)

This hook will:

1. request mic
2. start VAD
3. when VAD detects speech **and** `readerState==="READING"`:

   * pause audioRef
   * start MediaRecorder
4. when user stops talking:

   * send blob to `/api/stt`
   * get text
   * POST `/api/ask` with `{ documentId, mode: "local", segmentText: currentSegment.text, query: sttText }`
   * get `{ answer }`
   * call `/api/tts` with `{ text: answer }`
   * set audioRef.src = answerAudio
   * play
   * setReaderState("ANSWERING")
5. on `audioRef.onended` when in ANSWERING:

   * setReaderState("READY") → show “Say ‘continue’ or press Play”

This gives the exact 4 states from your UX.

---

## 7. Third-party resources + manual steps (no n8n)

### You must get/create:

1. **OpenAI API key**

   * put in `.env.local`:

     ```env
     OPENAI_API_KEY=sk-...
     ```

2. **PostgreSQL DB**

   * local docker:

     ```bash
     docker run --name pdfvoice-pg -e POSTGRES_PASSWORD=pass -p 5432:5432 -d postgres
     ```
   * `.env.local`:

     ```env
     DATABASE_URL=postgres://postgres:pass@localhost:5432/postgres
     ```

3. **Create folder for uploads + audio**

   * `mkdir -p uploads`
   * `mkdir -p public/audio`

4. **Install deps**

   ```bash
   npm install pdf-parse openai prisma @prisma/client @ricky0123/vad-web
   ```

5. **Prisma generate + migrate**

   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

6. **Run Next.js in dev**

   ```bash
   npm run dev
   ```

7. **Browser mic permission**

   * open `http://localhost:3000/documents/...`
   * allow microphone

### Optional (prod):

* S3 bucket + AWS credentials
* replace local file write in `lib/audio.ts` with S3 upload

---

## 8. Give this to Cursor (summary to feed)

You can paste this line to Cursor to get started:

> “Create a Next.js 15 app with TypeScript and Prisma connected to Postgres. Define Prisma models exactly as in this schema: [paste schema]. Create API routes: /api/upload (PDF upload), /api/ingest (called from upload), /api/document/[id], /api/audio-chapter, /api/stt, /api/ask, /api/tts. Use pdf-parse to extract text. In ingestion, split into paragraphs, detect chapters by heading regex, create chapter summaries and concept lists using OpenAI (model gpt-4o-mini). Store conceptIndex at document level. In /api/audio-chapter generate 1600-char segments per chapter and TTS them with OpenAI speech model gpt-4o-mini-tts into public/audio. In the frontend, create /documents/[id] page that shows: left chapter list, center reading area with current segment highlighted, bottom bar with play/pause and state. Add a React hook that uses @ricky0123/vad-web to detect voice, pause audio, send speech to /api/stt, then call /api/ask with current segment text, TTS the answer, play it, then resume.”

That’s the full, micro-decided technical plan.
