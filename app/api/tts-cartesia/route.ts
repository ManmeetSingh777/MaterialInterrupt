import { NextRequest, NextResponse } from 'next/server';
import { generateCartesiaTTS } from '@/lib/cartesia';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import type { VoiceId } from '@/lib/voices';

const AUDIO_DIR = join(process.cwd(), 'public', 'audio');

/**
 * POST /api/tts-cartesia
 * Body: { text: string, voiceId?: VoiceId }
 * Returns: { audioUrl: string }
 * 
 * Generates TTS audio using Cartesia REST API (fast!)
 * Falls back to OpenAI if Cartesia fails
 */
export async function POST(req: NextRequest) {
  try {
    const { text, voiceId } = await req.json();

    if (!text) {
      return NextResponse.json(
        { error: 'Missing text parameter' },
        { status: 400 }
      );
    }

    console.log(`🎤 TTS API: Cartesia REST (with OpenAI fallback)`);
    console.log(`   Text length: ${text.length} chars`);
    console.log(`   Voice: ${voiceId || 'default'}`);

    let audioBuffer: Buffer;
    let provider = 'cartesia-rest';

    try {
      // Use Cartesia REST API
      audioBuffer = await generateCartesiaTTS(text, { voiceId });
      console.log('✅ Using Cartesia REST API');
    } catch (cartesiaError) {
      // Fallback to OpenAI
      console.warn('⚠️ Cartesia failed, falling back to OpenAI');
      console.error(cartesiaError);

      provider = 'openai-fallback';
      const openai = await import('@/lib/openai').then(m => m.openai);
      
      const mp3 = await openai.audio.speech.create({
        model: 'tts-1',
        voice: 'alloy',
        input: text,
      });

      audioBuffer = Buffer.from(await mp3.arrayBuffer());
      console.log('✅ Using OpenAI TTS (fallback)');
    }

    // Save to file
    await mkdir(AUDIO_DIR, { recursive: true });
    
    const filename = `answer_${Date.now()}_${Math.random().toString(36).substring(7)}.mp3`;
    const filepath = join(AUDIO_DIR, filename);
    
    await writeFile(filepath, audioBuffer);

    const audioUrl = `/audio/${filename}`;
    
    console.log(`✅ TTS saved: ${audioUrl} (provider: ${provider})`);

    return NextResponse.json({ audioUrl, provider });
  } catch (error: any) {
    console.error('❌ TTS API error:', error);
    return NextResponse.json(
      { error: error.message || 'TTS generation failed' },
      { status: 500 }
    );
  }
}

