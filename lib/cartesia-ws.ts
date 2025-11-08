/**
 * Cartesia WebSocket TTS Client
 * Ultra-fast streaming text-to-speech for real-time Q&A
 */

import { getVoiceConfig, type VoiceId } from './voices';
import WebSocket from 'ws';

const CARTESIA_WS_URL = 'wss://api.cartesia.ai/tts/websocket';

export interface CartesiaWSOptions {
  voiceId?: VoiceId;
  language?: string;
  speed?: number;
}

/**
 * Generate TTS using WebSocket (MUCH faster - streaming audio)
 */
export async function generateCartesiaTTSWebSocket(
  text: string,
  options: CartesiaWSOptions = {}
): Promise<Buffer> {
  const apiKey = process.env.CARTESIA_API_KEY;
  
  if (!apiKey) {
    throw new Error('CARTESIA_API_KEY not configured');
  }

  const voiceConfig = getVoiceConfig(options.voiceId);
  
  console.log(`🎤 Cartesia WebSocket TTS: Generating audio for "${text.substring(0, 50)}..."`);
  console.log(`   Voice: ${voiceConfig.name} (${voiceConfig.id})`);
  console.log(`   Length: ${text.length} characters`);

  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const audioChunks: Buffer[] = [];
    let isComplete = false;
    let hasError = false;

    // Create WebSocket connection with API key in URL
    const ws = new WebSocket(`${CARTESIA_WS_URL}?api_key=${apiKey}&cartesia_version=2025-04-16`);

    // Set timeout for connection
    const timeout = setTimeout(() => {
      if (!isComplete && !hasError) {
        hasError = true;
        ws.close();
        reject(new Error('WebSocket connection timeout (10s)'));
      }
    }, 10000);

    ws.on('open', () => {
      console.log('✅ WebSocket connected to Cartesia');

      // Send generation request
      const request = {
        model_id: 'sonic-3',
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
        generation_config: {
          speed: options.speed || 1.0,
        },
      };

      console.log('📤 Sending generation request...');
      ws.send(JSON.stringify(request));
    });

    ws.on('message', (data: WebSocket.Data) => {
      try {
        const message = JSON.parse(data.toString());

        // Audio chunk received - collect it
        if (message.type === 'chunk' && message.data) {
          const audioData = Buffer.from(message.data, 'base64');
          audioChunks.push(audioData);
          console.log(`📥 Received audio chunk: ${audioData.length} bytes (total: ${audioChunks.length} chunks)`);
        }
        
        // Generation complete
        else if (message.type === 'done') {
          isComplete = true;
          clearTimeout(timeout);
          ws.close();
          
          const totalAudio = Buffer.concat(audioChunks);
          const duration = Date.now() - startTime;
          
          console.log(`✅ Cartesia WebSocket TTS completed in ${duration}ms`);
          console.log(`   Total audio size: ${totalAudio.length} bytes from ${audioChunks.length} chunks`);
          
          resolve(totalAudio);
        }
        
        // Error occurred
        else if (message.type === 'error') {
          hasError = true;
          clearTimeout(timeout);
          ws.close();
          console.error('❌ Cartesia WebSocket error:', message);
          reject(new Error(`Cartesia error: ${message.error || 'Unknown error'}`));
        }
      } catch (error) {
        console.error('❌ Error parsing WebSocket message:', error);
      }
    });

    ws.on('error', (error) => {
      if (!hasError) {
        hasError = true;
        clearTimeout(timeout);
        console.error('❌ WebSocket error:', error);
        reject(error);
      }
    });

    ws.on('close', () => {
      clearTimeout(timeout);
      if (!isComplete && !hasError) {
        reject(new Error('WebSocket closed before completion'));
      }
    });
  });
}

/**
 * Estimate cost for Cartesia TTS
 * $0.00005 per character
 */
export function estimateCartesiaCost(characterCount: number): number {
  return characterCount * 0.00005;
}

