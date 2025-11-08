-- CreateTable
CREATE TABLE "WordTiming" (
    "id" TEXT NOT NULL,
    "segmentId" TEXT NOT NULL,
    "word" TEXT NOT NULL,
    "startTime" DOUBLE PRECISION NOT NULL,
    "endTime" DOUBLE PRECISION NOT NULL,
    "wordIndex" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WordTiming_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WordTiming_segmentId_idx" ON "WordTiming"("segmentId");

-- AddForeignKey
ALTER TABLE "WordTiming" ADD CONSTRAINT "WordTiming_segmentId_fkey" FOREIGN KEY ("segmentId") REFERENCES "ChapterAudioSegment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
