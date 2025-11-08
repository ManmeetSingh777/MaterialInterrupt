/**
 * TRUE STREAMING: Cartesia WebSocket → Audio playback in real-time
 * 
 * Uses Web Audio API to play PCM chunks as they arrive
 * NO waiting for complete audio!
 */

import { getVoiceConfig, type VoiceId } from './voices';

const CARTESIA_WS_URL = 'wss://api.cartesia.ai/tts/websocket';

export class CartesiaStreamingClient {
  private ws: WebSocket | null = null;
  private audioContext: AudioContext | null = null;
  private nextPlayTime = 0;
  private isPlaying = false;
  private apiKey: string;
  private voiceId: VoiceId;
  private contextId: string = '';

  constructor(apiKey: string, voiceId: VoiceId = 'female2') {
    this.apiKey = apiKey;
    this.voiceId = voiceId;
  }

  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      console.log('🔌 Connecting to Cartesia WebSocket...');
      
      this.ws = new WebSocket(
        `${CARTESIA_WS_URL}?api_key=${this.apiKey}&cartesia_version=2025-04-16`
      );

      this.ws.onopen = () => {
        console.log('✅ Cartesia WebSocket connected!');
        
        // Initialize Web Audio API
        this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        this.nextPlayTime = this.audioContext.currentTime;
        
        // Generate context ID
        this.contextId = `ctx_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        
        resolve();
      };

      this.ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        reject(error);
      };

      this.ws.onclose = () => {
        console.log('🔌 WebSocket closed');
      };
    });
  }

  async streamText(text: string, onFirstAudio?: () => void): Promise<void> {
    if (!this.ws || !this.audioContext) {
      throw new Error('Not connected!');
    }

    const voiceConfig = getVoiceConfig(this.voiceId);
    let hasCalledFirstAudio = false;

    // Generate NEW context ID for this text (each sentence needs its own context!)
    const contextId = `ctx_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    console.log(`🆔 Generated new context ID: ${contextId}`);

    // CRITICAL: Reset playback timing for this sentence!
    // Wait for any previous audio to finish before starting new sentence
    const currentTime = this.audioContext.currentTime;
    if (this.nextPlayTime < currentTime) {
      // No audio playing, start immediately
      this.nextPlayTime = currentTime;
    }
    // Otherwise, keep nextPlayTime to queue after previous sentence

    return new Promise((resolve, reject) => {
      console.log(`🎤 Streaming text: "${text.substring(0, 50)}..." (${text.length} chars)`);

      // Send generation request with NEW context ID
      this.ws!.send(JSON.stringify({
        model_id: 'sonic-3',
        transcript: text,
        voice: {
          mode: 'id',
          id: voiceConfig.id,
        },
        output_format: {
          container: 'raw',
          encoding: 'pcm_f32le',
          sample_rate: 44100,
        },
        language: 'en',
        context_id: contextId, // NEW context for each sentence!
        continue: false, // Single generation, closes context after
      }));

      // Handle incoming audio chunks
      const messageHandler = (event: MessageEvent) => {
        try {
          const message = JSON.parse(event.data);
          console.log(`📨 Cartesia message type: ${message.type}`);

          if (message.type === 'chunk' && message.data) {
            console.log(`📥 Received audio chunk: ${message.data.length} chars (base64)`);
            
            // Decode PCM audio data
            const audioData = Uint8Array.from(atob(message.data), c => c.charCodeAt(0));
            const pcmData = new Float32Array(audioData.buffer);
            
            console.log(`   Decoded: ${pcmData.length} samples`);

            // Create audio buffer
            const audioBuffer = this.audioContext!.createBuffer(
              1, // mono
              pcmData.length,
              44100
            );
            audioBuffer.getChannelData(0).set(pcmData);

            // Schedule playback
            const source = this.audioContext!.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(this.audioContext!.destination);
            source.start(this.nextPlayTime);

            // Update next play time
            this.nextPlayTime += audioBuffer.duration;

            // Call onFirstAudio on first chunk
            if (!hasCalledFirstAudio && onFirstAudio) {
              hasCalledFirstAudio = true;
              this.isPlaying = true;
              console.log('🎵 FIRST AUDIO CHUNK playing NOW!');
              onFirstAudio();
            }

            console.log(`✅ Playing chunk: ${audioBuffer.duration.toFixed(2)}s, next at ${this.nextPlayTime.toFixed(2)}s`);
          } else if (message.type === 'done') {
            console.log('✅ Cartesia stream marked as done');
            this.ws!.removeEventListener('message', messageHandler);
            
            // Wait for audio to finish playing
            const remainingTime = (this.nextPlayTime - this.audioContext!.currentTime) * 1000;
            console.log(`⏱️ Waiting ${remainingTime.toFixed(0)}ms for audio to finish...`);
            setTimeout(() => {
              this.isPlaying = false;
              console.log('✅ Audio playback complete');
              resolve();
            }, Math.max(0, remainingTime));
          } else if (message.type === 'error') {
            console.error('❌ Cartesia error:', message.error);
            this.ws!.removeEventListener('message', messageHandler);
            reject(new Error(`Cartesia error: ${message.error}`));
          } else {
            console.log(`⚠️ Unknown message type: ${message.type}`, message);
          }
        } catch (error) {
          console.error('❌ Error processing chunk:', error);
        }
      };

      this.ws!.addEventListener('message', messageHandler);
    });
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

/**
 * Convenience function for streaming Q&A
 */
export async function streamCartesiaRealtime(
  text: string,
  apiKey: string,
  voiceId: VoiceId,
  onFirstAudio?: () => void
): Promise<void> {
  const client = new CartesiaStreamingClient(apiKey, voiceId);
  
  try {
    await client.connect();
    await client.streamText(text, onFirstAudio);
  } finally {
    client.disconnect();
  }
}

