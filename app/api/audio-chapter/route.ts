import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateAndSaveAudio } from '@/lib/audio';
import path from 'path';
import { writeFileSync, appendFileSync } from 'fs';

const AUDIO_DIR = process.env.AUDIO_DIR || './public/audio';
const LOG_FILE = process.env.TEMP ? `${process.env.TEMP}\\audio-chapter-debug.log` : './audio-chapter-debug.log';
function debugLog(msg: string) {
  const timestamp = new Date().toISOString();
  try {
    appendFileSync(LOG_FILE, `[${timestamp}] ${msg}\n`);
  } catch {}
}

/**
 * GET /api/audio-chapter?documentId=...&chapterId=...&segmentIndex=...
 * Returns: { audioUrl: string, text: string }
 * 
 * Generates 1600-char segments on-demand and caches them
 */
export async function GET(req: NextRequest) {
  try {
    debugLog('ROUTE START');
    const { searchParams } = new URL(req.url);
    const documentId = searchParams.get('documentId');
    const chapterId = searchParams.get('chapterId');
    const segmentIndexStr = searchParams.get('segmentIndex');
    
    debugLog(`Params: docId=${documentId}, chapId=${chapterId}, segIdx=${segmentIndexStr}`);
    
    if (!documentId || !chapterId || segmentIndexStr === null) {
      debugLog('Missing parameters');
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }
    
    const segmentIndex = parseInt(segmentIndexStr, 10);
    
    // Check if segment already exists
    debugLog(`Checking for existing segment...`);
    const existing = await prisma.chapterAudioSegment.findUnique({
      where: {
        documentId_chapterId_segmentIndex: {
          documentId,
          chapterId,
          segmentIndex,
        },
      },
    });
    
    if (existing) {
      debugLog(`Segment already exists, returning cached`);
      // For cached segments, try to read the actual MP3 file and calculate timings accurately
      const fs = await import('fs/promises');
      const audioPath = path.join(AUDIO_DIR, path.basename(existing.audioUrl));
      
      let sentenceTimings: Array<{ text: string; startTime: number; endTime: number }> = [];
      
      try {
        // Try to read the actual MP3 file size
        const stats = await fs.stat(audioPath);
        const fileSizeBytes = stats.size;
        
        // MP3 at 128kbps ≈ 14.5 KB/sec (same calibration as generation)
        const estimatedDurationSeconds = fileSizeBytes / 14500;
        
        // Split text into sentences
        const sentences = existing.text.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0);
        
        // Calculate timings weighted by sentence length
        const totalChars = existing.text.length;
        let currentTime = 0;
        
        for (const sentence of sentences) {
          const charRatio = sentence.length / totalChars;
          const sentenceDuration = estimatedDurationSeconds * charRatio;
          
          sentenceTimings.push({
            text: sentence,
            startTime: currentTime,
            endTime: currentTime + sentenceDuration,
          });
          
          currentTime += sentenceDuration;
        }
        
        debugLog(`✅ Recalculated ${sentenceTimings.length} timings from actual MP3 (${fileSizeBytes} bytes → ${estimatedDurationSeconds.toFixed(2)}s)`);
      } catch (error) {
        debugLog(`⚠️ Could not read MP3 file (${error}), will use empty timings for frontend recalibration`);
        // If we can't read the file, return empty timings - frontend will recalibrate
        sentenceTimings = [];
      }
      
      return NextResponse.json({
        audioUrl: existing.audioUrl,
        text: existing.text,
        sentenceTimings,
      });
    }
    
    debugLog(`Segment does NOT exist, will generate...`);
    
    // Generate new segment
    // 1. Get chapter
    const chapter = await prisma.chapter.findUnique({
      where: { id: chapterId },
      include: {
        document: {
          include: {
            paragraphs: {
              orderBy: { paraIndex: 'asc' },
            },
          },
        },
      },
    });
    
    if (!chapter) {
      return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });
    }
    
    // 2. Get chapter's paragraphs
    const chapterParas = chapter.document.paragraphs.filter(
      p => p.paraIndex >= chapter.startParaIndex && p.paraIndex <= chapter.endParaIndex
    );
    
    // 3. Join into one big string
    const fullChapterText = chapterParas.map(p => p.text).join('\n\n');
    
    // 4. Slice into segment
    const SEGMENT_LENGTH = parseInt(process.env.AUDIO_SEGMENT_MAX_CHARS || '1600', 10);
    const start = segmentIndex * SEGMENT_LENGTH;
    
    if (start >= fullChapterText.length) {
      return NextResponse.json(
        { error: 'Segment index out of range' },
        { status: 404 }
      );
    }
    
    let end = start + SEGMENT_LENGTH;
    
    // Cut at last space to avoid mid-word
    if (end < fullChapterText.length) {
      const lastSpace = fullChapterText.lastIndexOf(' ', end);
      if (lastSpace > start) {
        end = lastSpace;
      }
    } else {
      end = fullChapterText.length;
    }
    
    const segmentText = fullChapterText.slice(start, end).trim();
    
    if (!segmentText) {
      return NextResponse.json(
        { error: 'Empty segment' },
        { status: 404 }
      );
    }
    
    // 5. Generate audio with sentence-level timings
    debugLog(`📝 Generating audio with sentence timings...`);
    const { audioUrl, sentenceTimings } = await generateAndSaveAudio(
      segmentText,
      documentId,
      chapterId,
      segmentIndex
    );
    debugLog(`✅ Generated ${sentenceTimings.length} sentence timings`);
    
    // 6. Save to database (or return existing if already created)
    const segment = await prisma.chapterAudioSegment.upsert({
      where: {
        documentId_chapterId_segmentIndex: {
          documentId,
          chapterId,
          segmentIndex,
        },
      },
      update: {}, // Don't update if already exists
      create: {
        documentId,
        chapterId,
        segmentIndex,
        text: segmentText,
        audioUrl,
      },
    });
    
    // 7. Skip database storage for now - sentence timings are already in API response
    // TODO: migrate SentenceTiming table when ready, currently just using API response
    debugLog(`📊 Sentence timings will be sent in API response (${sentenceTimings.length} timings)`);
    
    return NextResponse.json({
      audioUrl: segment.audioUrl,
      text: segment.text,
      sentenceTimings,
    });
  } catch (error) {
    console.error('Audio generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate audio' },
      { status: 500 }
    );
  }
}

