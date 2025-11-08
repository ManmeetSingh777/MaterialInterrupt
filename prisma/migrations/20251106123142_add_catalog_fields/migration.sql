/*
  Warnings:

  - You are about to drop the `WordTiming` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "WordTiming" DROP CONSTRAINT "WordTiming_segmentId_fkey";

-- AlterTable
ALTER TABLE "Chapter" ADD COLUMN     "analysisJson" JSONB,
ADD COLUMN     "longSummary" TEXT,
ADD COLUMN     "shortSummary" TEXT;

-- AlterTable
ALTER TABLE "Document" ADD COLUMN     "bookAnalysis" JSONB,
ADD COLUMN     "bookSummary" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'UPLOADED';

-- DropTable
DROP TABLE "WordTiming";

-- CreateTable
CREATE TABLE "SentenceTiming" (
    "id" TEXT NOT NULL,
    "segmentId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "startTime" DOUBLE PRECISION NOT NULL,
    "endTime" DOUBLE PRECISION NOT NULL,
    "sentenceIndex" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SentenceTiming_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessingLog" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "step" INTEGER NOT NULL,
    "stepName" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "cost" DOUBLE PRECISION,
    "duration" INTEGER,
    "message" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessingLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SentenceTiming_segmentId_idx" ON "SentenceTiming"("segmentId");

-- CreateIndex
CREATE INDEX "ProcessingLog_documentId_idx" ON "ProcessingLog"("documentId");

-- CreateIndex
CREATE INDEX "ProcessingLog_step_idx" ON "ProcessingLog"("step");

-- CreateIndex
CREATE INDEX "ProcessingLog_status_idx" ON "ProcessingLog"("status");

-- CreateIndex
CREATE INDEX "ProcessingLog_createdAt_idx" ON "ProcessingLog"("createdAt");

-- CreateIndex
CREATE INDEX "Document_status_idx" ON "Document"("status");

-- AddForeignKey
ALTER TABLE "SentenceTiming" ADD CONSTRAINT "SentenceTiming_segmentId_fkey" FOREIGN KEY ("segmentId") REFERENCES "ChapterAudioSegment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcessingLog" ADD CONSTRAINT "ProcessingLog_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;
