/**
 * Client-Side Cartesia WebSocket TTS
 * Streams audio chunks directly to the browser
 * MUCH faster than server-side REST API
 */

import { getVoiceConfig, type VoiceId } from './voices';

const CARTESIA_WS_URL = 'wss://api.cartesia.ai/tts/websocket';

export interface CartesiaStreamOptions {
  voiceId?: VoiceId;
  onChunk?: (chunk: Uint8Array) => void;
  onComplete?: () => void;
  onError?: (error: Error) => void;
  onFirstChunk?: (firstAudioUrl: string) => void; // NEW: Play ASAP!
}

/**
 * Stream TTS audio using WebSocket (browser only!)
 * Returns audio URL after streaming completes
 */
export async function streamCartesiaTTS(
  text: string,
  apiKey: string,
  options: CartesiaStreamOptions = {}
): Promise<string> {
  const voiceConfig = getVoiceConfig(options.voiceId as VoiceId);
  
  console.log(`🎤 Cartesia WebSocket (Client): Streaming audio...`);
  console.log(`   Voice: ${voiceConfig.name} (${voiceConfig.id})`);
  console.log(`   Length: ${text.length} characters`);

  return new Promise((resolve, reject) => {
    const startTime = Date.now();
    const audioChunks: Uint8Array[] = [];
    let hasError = false;
    let hasCompleted = false;
    let isStreaming = false; // Track if we've started receiving chunks

    // Create WebSocket with API key as query parameter (browser-friendly)
    const ws = new WebSocket(
      `${CARTESIA_WS_URL}?api_key=${apiKey}&cartesia_version=2025-04-16`
    );

    // Timeout - only if NO chunks received (connection issue)
    const timeout = setTimeout(() => {
      if (!hasCompleted && !hasError && !isStreaming) {
        hasError = true;
        ws.close();
        const error = new Error('WebSocket connection timeout (no data received)');
        options.onError?.(error);
        reject(error);
      }
    }, 10000);

    ws.onopen = () => {
      console.log('✅ WebSocket connected! (v3 - with unique context_id)');

      // Generate unique context_id for this request (required by Cartesia)
      const contextId = `ctx_${Date.now()}_${Math.random().toString(36).substring(7)}`;

      // Send SINGLE generation request with continue: false (single-shot)
      const generationRequest = {
        model_id: 'sonic-3',
        transcript: text,
        voice: {
          mode: 'id',
          id: voiceConfig.id,
        },
        output_format: {
          container: 'raw', // WebSocket only supports 'raw', not 'mp3'
          encoding: 'pcm_f32le', // 32-bit float PCM
          sample_rate: 44100,
        },
        language: 'en',
        context_id: contextId,
        continue: false, // Single-shot: this is the ONLY input
      };

      console.log('📤 Sending single-shot generation request with context_id:', contextId);
      ws.send(JSON.stringify(generationRequest));
      
      // Context will auto-close after generation completes
      // WebSocket will close when done
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        // Audio chunk - base64 encoded
        if (message.type === 'chunk' && message.data) {
          isStreaming = true; // We're receiving data!
          const audioData = Uint8Array.from(atob(message.data), c => c.charCodeAt(0));
          audioChunks.push(audioData);
          options.onChunk?.(audioData);
          console.log(`📥 Chunk ${audioChunks.length}: ${audioData.length} bytes`);
          
          // 🚀 OPTIMIZATION: After 20 chunks (~2s audio), create a playable URL
          // User can start listening immediately while rest streams in!
          if (audioChunks.length === 20 && options.onFirstChunk) {
            console.log('🎵 Creating early audio URL for immediate playback (2s buffer)...');
            const earlyChunks = combineChunks(audioChunks);
            const earlyWav = createWavBlob(earlyChunks, 44100);
            const earlyUrl = URL.createObjectURL(earlyWav);
            options.onFirstChunk(earlyUrl);
            console.log('✅ Early playback started! Continuing to stream remaining audio...');
          }
        }
        
        // Generation complete (if Cartesia sends this)
        else if (message.type === 'done') {
          console.log('✅ Received done message from Cartesia');
          completeGeneration();
        }
        
        // Error
        else if (message.type === 'error') {
          hasError = true;
          clearTimeout(timeout);
          ws.close();
          const error = new Error(`Cartesia error: ${message.error || 'Unknown'}`);
          options.onError?.(error);
          reject(error);
        }
      } catch (error) {
        console.error('❌ Error parsing message:', error);
      }
    };

    // Helper to complete generation
    function completeGeneration() {
      if (hasCompleted) return; // Already completed
      
      hasCompleted = true;
      clearTimeout(timeout);
      
      const duration = Date.now() - startTime;
      console.log(`✅ WebSocket streaming completed in ${duration}ms`);
      console.log(`   Received ${audioChunks.length} chunks`);
      
      // Combine all chunks
      const combined = combineChunks(audioChunks);
      
      // Create final WAV blob
      const wavBlob = createWavBlob(combined, 44100);
      const url = URL.createObjectURL(wavBlob);
      
      console.log(`✅ Created final audio URL: ${url.substring(0, 50)}...`);
      
      options.onComplete?.();
      resolve(url);
    }
    
    // Helper to combine chunks
    function combineChunks(chunks: Uint8Array[]): Uint8Array {
      const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
      const combined = new Uint8Array(totalLength);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.length;
      }
      return combined;
    }

    ws.onerror = (error) => {
      if (!hasError) {
        hasError = true;
        clearTimeout(timeout);
        const err = new Error('WebSocket connection error');
        options.onError?.(err);
        reject(err);
      }
    };

    ws.onclose = () => {
      console.log('🔌 WebSocket closed');
      clearTimeout(timeout);
      
      // If we received chunks but haven't completed yet, complete now
      if (isStreaming && !hasCompleted && !hasError) {
        console.log('✅ WebSocket closed naturally after streaming - completing generation');
        completeGeneration();
      } else if (!hasCompleted && !hasError) {
        const error = new Error('WebSocket closed without receiving data');
        options.onError?.(error);
        reject(error);
      }
    };
  });
}

/**
 * Convert raw PCM f32le audio data to WAV format
 */
function createWavBlob(pcmData: Uint8Array, sampleRate: number): Blob {
  // PCM f32le = 32-bit float, little-endian
  const numChannels = 1; // mono
  const bitsPerSample = 32;
  const bytesPerSample = bitsPerSample / 8;
  
  // WAV header
  const wavHeader = new ArrayBuffer(44);
  const view = new DataView(wavHeader);
  
  // "RIFF" chunk descriptor
  view.setUint32(0, 0x52494646, false); // "RIFF"
  view.setUint32(4, 36 + pcmData.length, true); // File size - 8
  view.setUint32(8, 0x57415645, false); // "WAVE"
  
  // "fmt " sub-chunk
  view.setUint32(12, 0x666d7420, false); // "fmt "
  view.setUint32(16, 16, true); // Sub-chunk size
  view.setUint16(20, 3, true); // Audio format (3 = IEEE float)
  view.setUint16(22, numChannels, true); // Number of channels
  view.setUint32(24, sampleRate, true); // Sample rate
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true); // Byte rate
  view.setUint16(32, numChannels * bytesPerSample, true); // Block align
  view.setUint16(34, bitsPerSample, true); // Bits per sample
  
  // "data" sub-chunk
  view.setUint32(36, 0x64617461, false); // "data"
  view.setUint32(40, pcmData.length, true); // Sub-chunk size
  
  // Combine header and PCM data
  // TypeScript workaround: explicitly cast to ArrayBuffer
  const pcmBuffer = pcmData.buffer as ArrayBuffer;
  const wavBlob = new Blob([wavHeader, pcmBuffer], { type: 'audio/wav' });
  return wavBlob;
}

