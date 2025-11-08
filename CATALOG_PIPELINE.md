# 📚 Book Catalog Pre-Processing Pipeline

## 🎯 Goal
Manually curate and pre-process 20 books to production-quality standards:
- Perfect chapter detection
- High-quality TTS audio (all chapters pre-generated)
- Deep RAG indexing for intelligent Q&A
- Flawless highlight synchronization
- Rich metadata and summaries

---

## 🔄 PIPELINE STAGES

### Stage 1: Book Selection & Upload (5 min/book)

**Input:**
- EPUB or PDF file
- Book metadata (title, author, ISBN, genre)

**Process:**
```bash
# Admin uploads book via special route
POST /api/admin/catalog/upload
- File: book.epub
- Metadata: { title, author, isbn, genre, tags }
```

**Output:**
- Book uploaded to `/catalog/books/{book-id}.epub`
- Database entry created in `CatalogBook` table
- Status: `UPLOADED`

**Manual QA:**
- ✅ Verify text extracted correctly
- ✅ Check for OCR errors or formatting issues
- ✅ Confirm no missing pages

---

### Stage 2: Chapter Detection & Manual Review (10 min/book)

**Automated Process:**
```bash
# Run AI chapter detection
POST /api/admin/catalog/detect-chapters
- Use GPT-4o (not mini) for better accuracy
- Extract TOC from EPUB metadata
- Heuristic fallback for difficult books
```

**Manual Review UI:**
```
Chapter Editor:
├── Chapter 1: "Introduction" (pages 1-15) ✅
├── Chapter 2: "The Problem" (pages 16-42) ✅
├── Chapter 3: "Solutions" (pages 43-67) ⚠️ Split this?
├── Chapter 4: "Implementation" (pages 68-95) ✅
└── [+ Add Chapter] [Merge Chapters] [Split Chapter]
```

**Manual Actions:**
- ✅ Review all chapter boundaries
- ✅ Fix any mis-detected chapters
- ✅ Add missing chapters
- ✅ Merge chapters that are too short
- ✅ Split chapters that are too long (>50 pages)
- ✅ Verify chapter titles are meaningful

**Output:**
- Database: 10-30 chapters per book (avg 15)
- Status: `CHAPTERS_APPROVED`

---

### Stage 3: Deep RAG Indexing (15 min/book)

**Goal:** Enable intelligent, contextual conversations about the book.

**Process:**

#### 3.1 Generate Embeddings (All Paragraphs)
```bash
POST /api/admin/catalog/generate-embeddings
- Use OpenAI text-embedding-3-small
- Embed every paragraph (not just chapters)
- Cost: ~$0.10 per book
```

#### 3.2 Extract Key Concepts & Entities
```bash
POST /api/admin/catalog/extract-concepts
- Use GPT-4o for deep analysis
- Extract:
  - Key concepts (10-20 per chapter)
  - Named entities (people, places, companies)
  - Important definitions
  - Core arguments/thesis
  - Examples and case studies
- Cost: ~$0.50 per book
```

#### 3.3 Generate Chapter Summaries
```bash
POST /api/admin/catalog/generate-summaries
- 3 levels of detail:
  - Short (2-3 sentences) - for quick reference
  - Medium (1 paragraph) - for chapter list
  - Long (3-4 paragraphs) - for deep dive
- Cost: ~$0.30 per book
```

#### 3.4 Build Knowledge Graph
```bash
POST /api/admin/catalog/build-graph
- Connect related concepts across chapters
- Link to external references
- Identify key relationships
- Cost: ~$0.20 per book
```

**Manual QA:**
- ✅ Review auto-generated summaries (edit if needed)
- ✅ Verify key concepts are accurate
- ✅ Check entity extraction (names, places, etc.)
- ✅ Test Q&A with 5-10 sample questions

**Output:**
- Vector embeddings for all paragraphs
- Concept index per chapter
- 3-tier summaries
- Knowledge graph
- Status: `RAG_INDEXED`

**Total Cost:** ~$1.10 per book

---

### Stage 4: TTS Audio Generation (20 min/book)

**Goal:** Pre-generate high-quality audio for all chapters.

**Process:**

#### 4.1 Generate Full Book Audio
```bash
POST /api/admin/catalog/generate-audio
- Voice: Alloy (default)
- Quality: HD (not standard)
- Generate all chapters in parallel
- Cost: ~$6.75 per book
```

#### 4.2 Calculate Precise Timings
```bash
POST /api/admin/catalog/calculate-timings
- Sentence-level timestamps
- Word-level alignment (for future features)
- Store timing metadata
```

#### 4.3 Quality Check Audio
```bash
# Admin audio player
GET /api/admin/catalog/preview-audio/{bookId}/{chapterId}
```

**Manual QA:**
- ✅ Listen to first 30 seconds of 3 random chapters
- ✅ Verify no audio glitches or cuts
- ✅ Check timing accuracy (highlight sync)
- ✅ Confirm proper pacing and pronunciation

**Optional: Multi-Voice Generation**
```bash
# For very popular books, pre-generate alternate voices
POST /api/admin/catalog/generate-audio?voice=nova
POST /api/admin/catalog/generate-audio?voice=onyx
- Cost: $6.75 × 2 = $13.50 more per book
```

**Output:**
- MP3 files for all chapters
- Sentence timing data
- Total audio duration
- File sizes and bitrates
- Status: `AUDIO_GENERATED`

**Total Cost:** $6.75 per book (or $20.25 for 3 voices)

---

### Stage 5: Highlight Sync Calibration (10 min/book)

**Goal:** Ensure perfect text-audio synchronization.

**Process:**

#### 5.1 Test Highlight Sync
```bash
GET /api/admin/catalog/test-sync/{bookId}
- Play random chapter
- Verify highlight follows audio
- Check for drift or lag
```

**Manual QA:**
- ✅ Test 3 random chapters
- ✅ Verify highlight accuracy at start, middle, end
- ✅ Test chapter transitions
- ✅ Confirm proportional highlighting works
- ✅ Test sentence click-to-jump

**Fixes if needed:**
- Adjust timing calibration factor
- Re-calculate sentence boundaries
- Fix any text formatting issues

**Output:**
- Calibrated timing offsets
- Status: `SYNC_CALIBRATED`

---

### Stage 6: Final QA & Publishing (15 min/book)

**End-to-End Testing:**

#### 6.1 Full Book Playthrough Test
```bash
# Use actual reader interface
- Load book
- Play first chapter completely
- Switch to random chapter
- Ask 5 test questions
- Jump to different sections
- Test voice commands (if applicable)
```

**Manual Checklist:**
- ✅ All chapters load instantly
- ✅ Audio plays without gaps
- ✅ Highlighting is accurate throughout
- ✅ Q&A gives intelligent, contextual answers
- ✅ Chapter switching is seamless
- ✅ No lag or freezing

#### 6.2 Metadata Finalization
```bash
POST /api/admin/catalog/finalize-metadata
{
  "coverImage": "url",
  "description": "...",
  "tags": ["business", "startup", "entrepreneurship"],
  "difficulty": "intermediate",
  "estimatedReadTime": 240, // minutes
  "highlights": ["Key insight 1", "Key insight 2"],
  "relatedBooks": ["book-id-1", "book-id-2"]
}
```

#### 6.3 Publish to Catalog
```bash
POST /api/admin/catalog/publish/{bookId}
- Move to production catalog
- Generate shareable link
- Status: `PUBLISHED`
```

**Output:**
- Book live in user-facing catalog
- All assets cached and optimized
- Ready for instant user access

---

## 📊 COST BREAKDOWN PER BOOK

| Stage | Cost | Time |
|-------|------|------|
| Upload & Verification | $0 | 5 min |
| Chapter Detection (GPT-4o) | $0.02 | 10 min |
| RAG Indexing (Embeddings + Analysis) | $1.10 | 15 min |
| TTS Audio Generation (1 voice) | $6.75 | 20 min |
| Highlight Sync Calibration | $0 | 10 min |
| Final QA & Publishing | $0 | 15 min |
| **TOTAL** | **$7.87** | **75 min** |

**For 20 Books:**
- **Total Cost:** $157.40
- **Total Time:** 25 hours (can be done over 1 week by 1 person)

---

## 🎯 PRIORITIZED BOOK LIST (First 20)

### Tier 1: Business Classics (Must-Have)
1. Zero to One - Peter Thiel
2. The Lean Startup - Eric Ries
3. Good to Great - Jim Collins
4. The Hard Thing About Hard Things - Ben Horowitz
5. High Output Management - Andy Grove

### Tier 2: Startup/Growth
6. $100M Offers - Alex Hormozi
7. $100M Leads - Alex Hormozi
8. Traction - Gabriel Weinberg
9. The Mom Test - Rob Fitzpatrick
10. Crossing the Chasm - Geoffrey Moore

### Tier 3: Psychology/Persuasion
11. Pre-Suasion - Robert Cialdini
12. Influence - Robert Cialdini
13. Thinking, Fast and Slow - Daniel Kahneman
14. Nudge - Richard Thaler
15. Predictably Irrational - Dan Ariely

### Tier 4: Product/Strategy
16. The Innovator's Dilemma - Clayton Christensen
17. Blue Ocean Strategy - W. Chan Kim
18. Hooked - Nir Eyal
19. Sprint - Jake Knapp
20. Measure What Matters - John Doerr

---

## 🛠️ TOOLS NEEDED

### Admin Dashboard (To Build)
```
/admin/catalog
├── /upload - Upload new books
├── /books - View all books in pipeline
├── /review/{id} - Review & edit chapters
├── /qa/{id} - QA testing interface
└── /publish/{id} - Final publishing controls
```

### Database Schema (To Add)
```sql
-- New tables needed
CREATE TABLE CatalogBook (
  id TEXT PRIMARY KEY,
  status TEXT, -- UPLOADED | CHAPTERS_APPROVED | RAG_INDEXED | AUDIO_GENERATED | PUBLISHED
  title TEXT,
  author TEXT,
  isbn TEXT,
  sourceFile TEXT,
  publishedAt TIMESTAMP,
  -- ... metadata
);

CREATE TABLE ChapterConcepts (
  chapterId TEXT,
  concept TEXT,
  importance INT, -- 1-10
  -- ... relationships
);

CREATE TABLE BookEmbeddings (
  id TEXT PRIMARY KEY,
  bookId TEXT,
  paragraphId TEXT,
  embedding VECTOR(1536), -- For vector search
  -- ... metadata
);
```

---

## 📈 QUALITY METRICS TO TRACK

For each book, track:
- ✅ Chapter detection accuracy (manual verification)
- ✅ Q&A relevance score (test questions)
- ✅ Highlight sync accuracy (% drift at chapter end)
- ✅ Audio quality (glitches, mispronunciations)
- ✅ User engagement (time spent, completion rate)

Target benchmarks:
- Chapter accuracy: 100% (manual review)
- Q&A relevance: >90%
- Highlight drift: <2% by chapter end
- Audio issues: 0 (manual QA)
- Book completion: >40%

---

## 🚀 TIMELINE

**Week 1: Infrastructure**
- Build admin dashboard
- Set up database schema
- Create pipeline API endpoints

**Week 2-3: First 10 Books**
- Process 5 books (Tier 1)
- Process 5 books (Tier 2)
- Refine pipeline based on learnings

**Week 4: Final 10 Books**
- Process 5 books (Tier 3)
- Process 5 books (Tier 4)
- Complete QA on all 20

**Week 5: Polish & Launch**
- Fix any issues found in QA
- Build user-facing catalog UI
- Soft launch to beta users

---

## 💡 FUTURE OPTIMIZATIONS

Once you have 20 books processed:
1. **Analyze patterns** - Which chapter detection heuristics work best?
2. **Automate more** - Reduce manual review time from 75 min to 30 min
3. **Add voice options** - Pre-generate Nova/Onyx for top 10 books
4. **Build recommendations** - "If you liked X, read Y"
5. **User feedback** - Let users flag issues for rapid fixes

---

## ✅ SUCCESS CRITERIA

A book is "catalog-ready" when:
- ✅ All chapters properly detected and reviewed
- ✅ Audio plays flawlessly with perfect sync
- ✅ Q&A gives intelligent, contextual responses
- ✅ Zero technical issues during full playthrough
- ✅ Passes 5-point manual QA checklist

**This is your foundation for a premium product!**

