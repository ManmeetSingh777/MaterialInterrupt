import { NextRequest, NextResponse } from 'next/server';
import { transcribeAudioGroq } from '@/lib/groq';

/**
 * POST /api/stt-groq
 * Body: FormData with 'audio' file
 * Returns: { text: string }
 * 
 * Transcribes audio using Groq Whisper (fast, FREE)
 * Falls back to OpenAI if Groq fails
 */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get('audio') as File | null;

    if (!audioFile) {
      return NextResponse.json(
        { error: 'Missing audio file' },
        { status: 400 }
      );
    }

    console.log(`🎤 STT API: Groq Whisper`);
    console.log(`   File size: ${audioFile.size} bytes`);

    const audioBlob = new Blob([await audioFile.arrayBuffer()], {
      type: audioFile.type,
    });

    // Try Groq first
    try {
      const text = await transcribeAudioGroq(audioBlob);
      return NextResponse.json({ text, provider: 'groq' });
    } catch (groqError) {
      console.warn('⚠️ Groq Whisper failed, falling back to OpenAI');
      console.error(groqError);
      
      // Fallback to OpenAI Whisper
      const openai = await import('@/lib/openai').then(m => m.openai);
      
      const file = new File([audioBlob], 'audio.webm', { type: audioBlob.type });
      const transcription = await openai.audio.transcriptions.create({
        file,
        model: 'whisper-1',
      });

      return NextResponse.json({ 
        text: transcription.text,
        provider: 'openai-fallback'
      });
    }
  } catch (error: any) {
    console.error('❌ STT API error:', error);
    return NextResponse.json(
      { error: error.message || 'Transcription failed' },
      { status: 500 }
    );
  }
}

