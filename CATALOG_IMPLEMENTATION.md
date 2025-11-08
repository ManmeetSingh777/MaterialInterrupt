# 🚀 Catalog System - Implementation Plan

## 📋 Overview
This doc outlines the **technical implementation** for the book catalog pre-processing pipeline.

---

## 🎯 PHASE 1: Database & Infrastructure (Week 1)

### Step 1.1: Update Database Schema
```bash
# Generate Prisma migration
npx prisma migrate dev --name add_catalog_system

# This creates:
- CatalogBook table
- ChapterConcept table
- ParagraphEmbedding table
- ChapterSummary table
- ProcessingLog table
```

### Step 1.2: Create Admin Routes

**File: `app/api/admin/catalog/[...route]/route.ts`**
```typescript
// Admin API endpoints
POST   /api/admin/catalog/upload         - Upload new book
GET    /api/admin/catalog/books          - List all catalog books
GET    /api/admin/catalog/books/:id      - Get book details
PUT    /api/admin/catalog/books/:id      - Update book metadata
DELETE /api/admin/catalog/books/:id      - Delete book
POST   /api/admin/catalog/:id/chapters   - Review/edit chapters
POST   /api/admin/catalog/:id/embeddings - Generate RAG embeddings
POST   /api/admin/catalog/:id/summaries  - Generate summaries
POST   /api/admin/catalog/:id/audio      - Generate TTS audio
POST   /api/admin/catalog/:id/publish    - Publish to catalog
```

### Step 1.3: Create Admin Dashboard UI

**File: `app/admin/catalog/page.tsx`**
```
Admin Dashboard:
├── Book List (status, progress, actions)
├── Upload New Book Modal
├── Processing Queue
└── Analytics (costs, time, success rate)
```

---

## 🎯 PHASE 2: Core Pipeline Functions (Week 1)

### Function 1: Upload & Extract
**File: `lib/catalog/upload.ts`**
```typescript
export async function uploadCatalogBook(
  file: File,
  metadata: {
    title: string;
    author: string;
    isbn?: string;
    genre?: string;
  }
): Promise<CatalogBook> {
  // 1. Save file to /catalog/books/
  // 2. Extract text (EPUB or PDF)
  // 3. Create CatalogBook record
  // 4. Log processing step
  // 5. Return book object
}
```

### Function 2: Chapter Detection & Review
**File: `lib/catalog/chapters.ts`**
```typescript
export async function detectChapters(
  bookId: string,
  useGPT4: boolean = true
): Promise<Chapter[]> {
  // 1. Get book text
  // 2. Run AI chapter detection (GPT-4o)
  // 3. Fallback to heuristic if needed
  // 4. Return chapters for manual review
}

export async function approveChapters(
  bookId: string,
  chapters: Chapter[]
): Promise<void> {
  // 1. Save chapters to database
  // 2. Update book status to CHAPTERS_APPROVED
  // 3. Log cost and time
}
```

### Function 3: RAG Indexing
**File: `lib/catalog/rag.ts`**
```typescript
export async function generateEmbeddings(
  bookId: string
): Promise<void> {
  // 1. Get all paragraphs
  // 2. Generate embeddings (OpenAI text-embedding-3-small)
  // 3. Save to ParagraphEmbedding table
  // 4. Log cost (~$0.10 per book)
}

export async function extractConcepts(
  bookId: string
): Promise<void> {
  // 1. For each chapter, call GPT-4o
  // 2. Extract: concepts, entities, definitions, arguments
  // 3. Save to ChapterConcept table
  // 4. Build concept relationships
  // 5. Log cost (~$0.50 per book)
}

export async function generateSummaries(
  bookId: string
): Promise<void> {
  // 1. For each chapter, generate 3 summary tiers
  // 2. Extract key takeaways
  // 3. Save to ChapterSummary table
  // 4. Log cost (~$0.30 per book)
}
```

### Function 4: TTS Audio Generation
**File: `lib/catalog/audio.ts`**
```typescript
export async function generateCatalogAudio(
  bookId: string,
  voice: 'alloy' | 'nova' | 'onyx' = 'alloy'
): Promise<void> {
  // 1. Get all chapters
  // 2. For each chapter:
  //    - Generate TTS audio
  //    - Calculate sentence timings
  //    - Save to ChapterAudioSegment
  // 3. Update book.voicesGenerated array
  // 4. Log cost (~$6.75 per voice)
}

export async function calibrateHighlightSync(
  bookId: string
): Promise<void> {
  // 1. Test random chapters
  // 2. Calculate timing offsets
  // 3. Adjust calibration if needed
  // 4. Update book status to SYNC_CALIBRATED
}
```

### Function 5: Publishing
**File: `lib/catalog/publish.ts`**
```typescript
export async function publishBook(
  bookId: string
): Promise<void> {
  // 1. Final QA checks
  // 2. Generate shareable link
  // 3. Update status to PUBLISHED
  // 4. Set publishedAt timestamp
  // 5. Make available in user-facing catalog
}
```

---

## 🎯 PHASE 3: Admin UI Components (Week 2)

### Component 1: Book Upload Modal
**File: `components/admin/BookUploadModal.tsx`**
```tsx
<BookUploadModal>
  <FileDropzone />
  <MetadataForm>
    <Input name="title" />
    <Input name="author" />
    <Input name="isbn" optional />
    <Select name="genre" />
    <TagInput name="tags" />
  </MetadataForm>
  <UploadButton />
</BookUploadModal>
```

### Component 2: Chapter Review Editor
**File: `components/admin/ChapterEditor.tsx`**
```tsx
<ChapterEditor>
  <ChapterList>
    {chapters.map(ch => (
      <ChapterItem>
        <ChapterTitle editable />
        <PageRange editable />
        <Actions>
          <SplitButton />
          <MergeButton />
          <DeleteButton />
        </Actions>
      </ChapterItem>
    ))}
  </ChapterList>
  <TextPreview /> {/* Show chapter text */}
  <ApproveButton />
</ChapterEditor>
```

### Component 3: Processing Pipeline UI
**File: `components/admin/PipelineStatus.tsx`**
```tsx
<PipelineStatus book={book}>
  <Stage name="Upload" status={book.status >= 'UPLOADED'} />
  <Stage name="Chapters" status={book.status >= 'CHAPTERS_APPROVED'}>
    <ReviewButton />
  </Stage>
  <Stage name="RAG Indexing" status={book.status >= 'RAG_INDEXED'}>
    <StartButton onClick={generateEmbeddings} />
  </Stage>
  <Stage name="Audio" status={book.status >= 'AUDIO_GENERATED'}>
    <StartButton onClick={generateAudio} />
  </Stage>
  <Stage name="QA" status={book.status >= 'SYNC_CALIBRATED'}>
    <TestButton />
  </Stage>
  <Stage name="Publish" status={book.status === 'PUBLISHED'}>
    <PublishButton />
  </Stage>
</PipelineStatus>
```

### Component 4: QA Testing Interface
**File: `components/admin/QAInterface.tsx`**
```tsx
<QAInterface book={book}>
  <AudioPlayer chapterId={selectedChapter} />
  <TextHighlighter /> {/* Test sync */}
  <QuestionTester>
    <TextArea placeholder="Ask test question..." />
    <AnswerDisplay />
    <QualityRating />
  </QuestionTester>
  <Checklist>
    <CheckItem>Audio plays correctly</CheckItem>
    <CheckItem>Highlights sync perfectly</CheckItem>
    <CheckItem>Q&A is contextual</CheckItem>
    <CheckItem>Chapter switching works</CheckItem>
    <CheckItem>No errors or glitches</CheckItem>
  </Checklist>
  <ApproveForPublishButton />
</QAInterface>
```

---

## 🎯 PHASE 4: User-Facing Catalog (Week 3)

### Update Homepage to Show Catalog
**File: `app/page.tsx`**
```tsx
// Replace current upload-first design with:
<HomePage>
  <Hero>
    <Heading>Your AI-Powered Audiobook Library</Heading>
    <Subheading>20 hand-curated business books with perfect audio sync</Subheading>
  </Hero>
  
  <CatalogGrid>
    {publishedBooks.map(book => (
      <BookCard
        title={book.title}
        author={book.author}
        cover={book.coverImage}
        estimatedTime={book.estimatedReadTime}
        tags={book.tags}
        onClick={() => router.push(`/catalog/${book.id}`)}
      />
    ))}
  </CatalogGrid>
  
  <Features>
    <Feature>Perfect Audio Sync</Feature>
    <Feature>AI Q&A</Feature>
    <Feature>Voice Commands</Feature>
  </Features>
</HomePage>
```

### Create Catalog Book Page
**File: `app/catalog/[id]/page.tsx`**
```tsx
// Similar to /documents/[id] but uses CatalogBook
// Key differences:
// - Instant loading (no generation)
// - Voice selector (if multiple voices available)
// - Enhanced Q&A with RAG embeddings
// - Chapter summaries visible
```

---

## 🎯 PHASE 5: Enhanced RAG Q&A (Week 3)

### Upgrade Q&A to Use Vector Search
**File: `app/api/catalog-ask/route.ts`**
```typescript
export async function POST(req: NextRequest) {
  const { bookId, chapterId, query } = await req.json();
  
  // 1. Generate embedding for user query
  const queryEmbedding = await generateEmbedding(query);
  
  // 2. Vector search: find most similar paragraphs
  const relevantParagraphs = await vectorSearch(
    bookId,
    queryEmbedding,
    limit: 5
  );
  
  // 3. Include chapter concepts for context
  const chapterConcepts = await getChapterConcepts(chapterId);
  
  // 4. Build rich context
  const context = {
    currentChapter: chapterText,
    relevantParagraphs,
    concepts: chapterConcepts,
  };
  
  // 5. Call GPT-4o with enhanced context
  const answer = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: enhancedSystemPrompt },
      { role: 'user', content: buildPrompt(query, context) }
    ]
  });
  
  return NextResponse.json({ answer: answer.choices[0].message.content });
}
```

**Why This is Better:**
- Searches **entire book**, not just current chapter
- Uses **concepts** to understand relationships
- Gives **contextual**, not superficial answers
- Enables **follow-up questions** that reference earlier chapters

---

## 💰 COST TRACKING

### Add Cost Analytics
**File: `app/api/admin/analytics/route.ts`**
```typescript
export async function GET() {
  const stats = await prisma.processingLog.groupBy({
    by: ['stage'],
    _sum: { cost: true, duration: true },
    _count: true,
  });
  
  return NextResponse.json({
    totalCost: stats.reduce((sum, s) => sum + (s._sum.cost || 0), 0),
    totalTime: stats.reduce((sum, s) => sum + (s._sum.duration || 0), 0),
    byStage: stats,
    averageCostPerBook: totalCost / totalBooks,
  });
}
```

---

## ✅ TESTING CHECKLIST

### For Each Book in Catalog:
- [ ] Text extracted correctly (no OCR errors)
- [ ] All chapters detected and reviewed
- [ ] Embeddings generated (test vector search)
- [ ] Summaries are accurate and useful
- [ ] Audio plays without glitches
- [ ] Highlight sync is perfect (<2% drift)
- [ ] Q&A gives intelligent answers
- [ ] Chapter switching is seamless
- [ ] No performance issues (loads instantly)

---

## 📊 SUCCESS METRICS

Track for each book:
- **Processing Time**: Target <75 min per book
- **Processing Cost**: Target <$8 per book
- **Audio Quality**: 0 glitches after QA
- **Highlight Accuracy**: <2% timing drift
- **Q&A Relevance**: >90% (manual testing)
- **User Engagement**: >40% completion rate

---

## 🚀 ROLLOUT PLAN

### Week 1: Build Infrastructure
- ✅ Update database schema
- ✅ Create admin API routes
- ✅ Build admin dashboard
- ✅ Implement core functions

### Week 2: Process First 10 Books
- Process 5 Tier 1 books (Business Classics)
- Process 5 Tier 2 books (Startup/Growth)
- Refine pipeline based on learnings
- Document any issues

### Week 3: Process Final 10 Books
- Process 5 Tier 3 books (Psychology/Persuasion)
- Process 5 Tier 4 books (Product/Strategy)
- Build user-facing catalog UI
- Enhanced Q&A with RAG

### Week 4: QA & Polish
- Full QA on all 20 books
- Fix any issues found
- Performance optimization
- Prepare for launch

### Week 5: Soft Launch
- Invite 100 beta users
- Collect feedback
- Monitor costs and usage
- Iterate based on feedback

---

## 🔮 FUTURE ENHANCEMENTS

Once catalog is live:
1. **Auto-curation**: Detect trending books, auto-process
2. **Multi-voice**: Add Nova and Onyx for popular books
3. **Speed control**: 0.5x to 2x playback
4. **Bookmarks**: Let users save favorite passages
5. **Highlights**: Let users create their own highlights
6. **Notes**: Let users add margin notes
7. **Sharing**: Let users share insights
8. **Communities**: Book clubs, discussions
9. **Recommendations**: AI-powered "If you liked X, read Y"
10. **Mobile app**: iOS/Android with offline support

---

## ✅ READY TO BUILD?

This is your **foundation for a premium product**. The catalog system transforms your app from "cool prototype" to "production-ready product."

**Next steps:**
1. Run `npx prisma migrate dev` to update database
2. Build admin dashboard (`/app/admin/catalog/`)
3. Process first 5 books manually
4. Refine pipeline
5. Scale to 20 books
6. Launch! 🚀

Want me to start implementing? I'll begin with the database migration and admin routes.

