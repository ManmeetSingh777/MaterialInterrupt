import { NextRequest, NextResponse } from 'next/server';
import { generateAnswerAudio } from '@/lib/audio';

/**
 * POST /api/tts
 * Body: { text: string }
 * Returns: { audioUrl: string }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text } = body;
    
    if (!text) {
      return NextResponse.json({ error: 'No text provided' }, { status: 400 });
    }
    
    console.log('⏱️ Starting TTS generation... (', text.length, 'chars)');
    const ttsStart = Date.now();
    
    const audioUrl = await generateAnswerAudio(text);
    
    const ttsTime = Date.now() - ttsStart;
    console.log(`✅ TTS generated in ${ttsTime}ms`);
    
    return NextResponse.json({ audioUrl });
  } catch (error) {
    console.error('TTS error:', error);
    return NextResponse.json(
      { error: 'Text-to-speech failed' },
      { status: 500 }
    );
  }
}

