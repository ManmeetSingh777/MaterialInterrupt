/**
 * Cartesia TTS Client
 * Ultra-fast text-to-speech for Q&A responses
 */

import { getVoiceConfig, type VoiceId } from './voices';

const CARTESIA_API_URL = 'https://api.cartesia.ai/tts/bytes';
const CARTESIA_API_VERSION = '2025-04-16'; // Latest version

export interface CartesiaTTSOptions {
  voiceId?: VoiceId;
  language?: string;
  speed?: number; // 0.5 to 2.0
  emotion?: string[];
}

export async function generateCartesiaTTS(
  text: string,
  options: CartesiaTTSOptions = {}
): Promise<Buffer> {
  const apiKey = process.env.CARTESIA_API_KEY;
  
  if (!apiKey) {
    throw new Error('CARTESIA_API_KEY not configured');
  }

  const voiceConfig = getVoiceConfig(options.voiceId);
  
  console.log(`🎤 Cartesia TTS: Generating audio for "${text.substring(0, 50)}..."`);
  console.log(`   Voice: ${voiceConfig.name} (${voiceConfig.id})`);
  console.log(`   Length: ${text.length} characters`);
  console.log(`   API URL: ${CARTESIA_API_URL}`);

  // Correct payload format from Cartesia docs
  const payload = {
    model_id: 'sonic-3', // Use sonic-3 (latest), not "sonic-english"
    transcript: text,
    voice: {
      mode: 'id',
      id: voiceConfig.id,
    },
    output_format: {
      container: 'mp3',
      encoding: 'mp3',
      sample_rate: 44100,
    },
    language: options.language || 'en',
    // Use generation_config for sonic-3 (not top-level speed)
    generation_config: {
      speed: options.speed || 1.0,
      emotion: options.emotion?.[0] || 'neutral',
    },
  };

  console.log('📤 Cartesia payload:', JSON.stringify(payload, null, 2));

  try {
    const startTime = Date.now();
    
    const response = await fetch(CARTESIA_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`, // Use Bearer auth, not X-API-Key
        'Cartesia-Version': CARTESIA_API_VERSION,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    console.log(`📥 Cartesia response status: ${response.status}`);
    console.log(`📥 Cartesia response headers:`, Object.fromEntries(response.headers.entries()));

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Cartesia TTS failed:', response.status, errorText);
      throw new Error(`Cartesia TTS failed: ${response.status} ${errorText}`);
    }

    const audioBuffer = Buffer.from(await response.arrayBuffer());
    const duration = Date.now() - startTime;
    
    console.log(`✅ Cartesia TTS completed in ${duration}ms`);
    console.log(`   Audio size: ${audioBuffer.length} bytes`);

    return audioBuffer;
  } catch (error) {
    console.error('❌ Cartesia TTS error:', error);
    throw error;
  }
}

/**
 * Estimate cost for Cartesia TTS
 * $0.00005 per character
 */
export function estimateCartesiaCost(characterCount: number): number {
  return characterCount * 0.00005;
}

