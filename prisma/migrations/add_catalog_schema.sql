-- Catalog Book Management Schema
-- Run this after creating the migration

-- Catalog Book (Pre-processed books for instant access)
CREATE TABLE "CatalogBook" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL DEFAULT 'UPLOADED',
    "title" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "isbn" TEXT,
    "genre" TEXT,
    "tags" TEXT[], -- Array of tags
    "difficulty" TEXT, -- beginner, intermediate, advanced
    "sourceFile" TEXT NOT NULL, -- Path to original EPUB/PDF
    "coverImage" TEXT,
    "description" TEXT,
    "estimatedReadTime" INTEGER, -- minutes
    "totalWords" INTEGER,
    "totalCharacters" INTEGER,
    "voicesGenerated" TEXT[], -- ['alloy', 'nova', 'onyx']
    "publishedAt" TIMESTAMP,
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Chapter Concepts (RAG indexing)
CREATE TABLE "ChapterConcept" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "chapterId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "concept" TEXT NOT NULL,
    "importance" INTEGER NOT NULL DEFAULT 5, -- 1-10
    "category" TEXT, -- definition, argument, example, entity
    "context" TEXT, -- Surrounding text
    "relatedConcepts" TEXT[], -- Array of related concept IDs
    FOREIGN KEY ("chapterId") REFERENCES "Chapter"("id") ON DELETE CASCADE,
    FOREIGN KEY ("bookId") REFERENCES "CatalogBook"("id") ON DELETE CASCADE
);

-- Paragraph Embeddings (for vector search)
CREATE TABLE "ParagraphEmbedding" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "paragraphId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "chapterId" TEXT,
    "embedding" REAL[], -- Vector embedding (1536 dimensions for OpenAI)
    "text" TEXT NOT NULL, -- Actual paragraph text
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("paragraphId") REFERENCES "Paragraph"("id") ON DELETE CASCADE,
    FOREIGN KEY ("bookId") REFERENCES "CatalogBook"("id") ON DELETE CASCADE,
    FOREIGN KEY ("chapterId") REFERENCES "Chapter"("id") ON DELETE SET NULL
);

-- Chapter Summaries (3 tiers)
CREATE TABLE "ChapterSummary" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "chapterId" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "short" TEXT NOT NULL, -- 2-3 sentences
    "medium" TEXT NOT NULL, -- 1 paragraph
    "long" TEXT NOT NULL, -- 3-4 paragraphs
    "keyTakeaways" TEXT[], -- Array of key points
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("chapterId") REFERENCES "Chapter"("id") ON DELETE CASCADE,
    FOREIGN KEY ("bookId") REFERENCES "CatalogBook"("id") ON DELETE CASCADE
);

-- Processing Log (track pipeline progress)
CREATE TABLE "ProcessingLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookId" TEXT NOT NULL,
    "stage" TEXT NOT NULL, -- UPLOAD, CHAPTERS, RAG, AUDIO, QA, PUBLISH
    "status" TEXT NOT NULL, -- IN_PROGRESS, COMPLETED, FAILED
    "message" TEXT,
    "cost" REAL, -- Dollar cost for this stage
    "duration" INTEGER, -- Seconds taken
    "metadata" TEXT, -- JSON metadata
    "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("bookId") REFERENCES "CatalogBook"("id") ON DELETE CASCADE
);

-- Create indexes for performance
CREATE INDEX "ChapterConcept_bookId_idx" ON "ChapterConcept"("bookId");
CREATE INDEX "ChapterConcept_chapterId_idx" ON "ChapterConcept"("chapterId");
CREATE INDEX "ParagraphEmbedding_bookId_idx" ON "ParagraphEmbedding"("bookId");
CREATE INDEX "ParagraphEmbedding_paragraphId_idx" ON "ParagraphEmbedding"("paragraphId");
CREATE INDEX "ChapterSummary_bookId_idx" ON "ChapterSummary"("bookId");
CREATE INDEX "ProcessingLog_bookId_idx" ON "ProcessingLog"("bookId");

