import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateAndSaveAudio } from '@/lib/audio';

/**
 * GET /api/audio-full-chapter?documentId=...&chapterId=...
 * Generates audio for an ENTIRE chapter (not segments) with complete sentence timings
 * Returns: { audioUrl: string, text: string, sentenceTimings: Array<...> }
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const documentId = searchParams.get('documentId');
    const chapterId = searchParams.get('chapterId');

    if (!documentId || !chapterId) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    // Check if full chapter audio already exists
    const existing = await prisma.chapterAudioSegment.findUnique({
      where: {
        documentId_chapterId_segmentIndex: {
          documentId,
          chapterId,
          segmentIndex: -1, // -1 indicates full chapter (not a segment)
        },
      },
    });

    if (existing) {
      console.log(`✅ Full chapter audio already exists, returning cached`);
      
      // Recalculate sentence timings from the cached audio file
      const fs = await import('fs/promises');
      const path = await import('path');
      const AUDIO_DIR = process.env.AUDIO_DIR || './public/audio';
      const audioPath = path.join(AUDIO_DIR, path.basename(existing.audioUrl));
      
      let sentenceTimings: Array<{ text: string; startTime: number; endTime: number }> = [];
      
      try {
        const stats = await fs.stat(audioPath);
        const fileSizeBytes = stats.size;
        const estimatedDurationSeconds = fileSizeBytes / 14500; // MP3 @ 128kbps
        
        const sentences = existing.text.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0);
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
        
        console.log(`✅ Recalculated ${sentenceTimings.length} timings from cached MP3 (${fileSizeBytes} bytes → ${estimatedDurationSeconds.toFixed(2)}s)`);
      } catch (error) {
        console.log(`⚠️ Could not read MP3 file, will use empty timings`);
      }
      
      return NextResponse.json({
        audioUrl: existing.audioUrl,
        text: existing.text,
        sentenceTimings,
      });
    }

    // Generate new full chapter audio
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

    // Get all paragraphs for this chapter
    const chapterParas = chapter.document.paragraphs.filter(
      p => p.paraIndex >= chapter.startParaIndex && p.paraIndex <= chapter.endParaIndex
    );

    // Join into full chapter text
    let fullChapterText = chapterParas.map(p => p.text).join('\n\n');
    
    // CRITICAL FIX: Trim content before chapter heading if it exists in first paragraph
    if (chapterParas.length > 0) {
      const firstPara = chapterParas[0].text;
      
      // Extract actual chapter name from fullTitle
      // e.g., "Part I - Building Wealth - Play Long-Term Games" → "Play Long-Term Games"
      const titleParts = chapter.title.split(' - ');
      const actualChapterName = titleParts[titleParts.length - 1];
      
      // Find where the chapter heading appears
      const headingIndex = firstPara.toLowerCase().indexOf(actualChapterName.toLowerCase());
      
      if (headingIndex > 50) {
        // Heading appears after 50 chars - there's previous content before it
        const lines = firstPara.split('\n');
        let trimmedFirstPara = firstPara;
        
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].toLowerCase().includes(actualChapterName.toLowerCase())) {
            // Found the line with heading - keep from here onwards
            trimmedFirstPara = lines.slice(i).join('\n');
            break;
          }
        }
        
        // Rebuild fullChapterText with trimmed first paragraph
        const restParas = chapterParas.slice(1).map((p) => p.text);
        fullChapterText = [trimmedFirstPara, ...restParas].join('\n\n');
      }
    }

    if (!fullChapterText.trim()) {
      return NextResponse.json(
        { error: 'Empty chapter' },
        { status: 404 }
      );
    }

    console.log(`🎵 Generating audio for FULL chapter "${chapter.title}" (${fullChapterText.length} chars)`);
    
    // Generate audio for the entire chapter
    const { audioUrl, sentenceTimings } = await generateAndSaveAudio(
      fullChapterText,
      documentId,
      chapterId,
      -1 // -1 indicates full chapter
    );

    console.log(`✅ Generated full chapter audio with ${sentenceTimings.length} sentence timings`);

    // Save to database
    const segment = await prisma.chapterAudioSegment.upsert({
      where: {
        documentId_chapterId_segmentIndex: {
          documentId,
          chapterId,
          segmentIndex: -1,
        },
      },
      update: {},
      create: {
        documentId,
        chapterId,
        segmentIndex: -1,
        text: fullChapterText,
        audioUrl,
      },
    });

    return NextResponse.json({
      audioUrl: segment.audioUrl,
      text: segment.text,
      sentenceTimings,
    });
  } catch (error) {
    console.error('Full chapter audio generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate audio' },
      { status: 500 }
    );
  }
}

