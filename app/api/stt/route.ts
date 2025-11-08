import { NextRequest, NextResponse } from 'next/server';
import { openai } from '@/lib/openai';

/**
 * POST /api/stt
 * Body: audio blob (multipart/form-data)
 * Returns: { text: string }
 */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audio = formData.get('audio') as File;
    
    if (!audio) {
      return NextResponse.json({ error: 'No audio provided' }, { status: 400 });
    }
    
    // Call OpenAI Whisper
    const model = process.env.OPENAI_STT_MODEL || 'whisper-1';
    
    const transcription = await openai.audio.transcriptions.create({
      file: audio,
      model,
    });
    
    return NextResponse.json({ text: transcription.text });
  } catch (error) {
    console.error('STT error:', error);
    return NextResponse.json(
      { error: 'Speech-to-text failed' },
      { status: 500 }
    );
  }
}

