import { openai } from './openai';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';

const AUDIO_DIR = process.env.AUDIO_DIR || './public/audio';

/**
 * Ensure audio directory exists
 */
async function ensureAudioDir() {
  if (!existsSync(AUDIO_DIR)) {
    await mkdir(AUDIO_DIR, { recursive: true });
  }
}

/**
 * Generate TTS audio using either ElevenLabs (if configured) or OpenAI
 * Returns audio buffer
 */
async function generateTTS(text: string): Promise<Buffer> {
  const elevenLabsKey = process.env.ELEVENLABS_API_KEY;
  const elevenLabsVoiceId = process.env.ELEVENLABS_VOICE_ID;
  
  // Use ElevenLabs if both key and voice ID are configured
  if (elevenLabsKey && elevenLabsVoiceId) {
    return await generateElevenLabsTTS(text, elevenLabsKey, elevenLabsVoiceId);
  }
  
  // Otherwise use OpenAI TTS
  return await generateOpenAITTS(text);
}

/**
 * Generate TTS using OpenAI with retry logic
 */
async function generateOpenAITTS(text: string, retries = 3): Promise<Buffer> {
  const model = process.env.OPENAI_TTS_MODEL || 'tts-1';
  const voice = 'alloy'; // Default voice
  
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await openai.audio.speech.create({
        model,
        voice,
        input: text,
      });
      
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      // Don't retry on these errors
      if (error instanceof Error && (
        error.message.includes('insufficient_quota') ||
        error.message.includes('invalid_request_error') ||
        error.message.includes('401') ||
        error.message.includes('403')
      )) {
        throw error; // Fatal error, don't retry
      }
      
      // Connection errors: wait before retrying
      if (attempt < retries - 1) {
        const backoffMs = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s
        console.log(`⚠️ TTS attempt ${attempt + 1} failed, retrying in ${backoffMs}ms...`);
        await new Promise(resolve => setTimeout(resolve, backoffMs));
      }
    }
  }
  
  // All retries exhausted
  console.error(`❌ TTS generation failed after ${retries} attempts:`, lastError);
  throw lastError || new Error('TTS generation failed');
}

/**
 * Generate TTS using ElevenLabs
 */
async function generateElevenLabsTTS(
  text: string,
  apiKey: string,
  voiceId: string
): Promise<Buffer> {
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
    {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': apiKey,
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_monolingual_v1',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      }),
    }
  );
  
  if (!response.ok) {
    throw new Error(`ElevenLabs TTS failed: ${response.statusText}`);
  }
  
  return Buffer.from(await response.arrayBuffer());
}

/**
 * Split text into sentences at punctuation marks
 */
function splitIntoSentences(text: string): string[] {
  // Match sentences ending with . ! ? followed by space or end of string
  const sentences = text.split(/(?<=[.!?])\s+/).filter(s => s.trim().length > 0);
  return sentences;
}

/**
 * Generate TTS audio and save to disk
 * Automatically uses ElevenLabs if configured, otherwise OpenAI
 * Returns both the audio URL and sentence timing data
 */
export async function generateAndSaveAudio(
  text: string,
  documentId: string,
  chapterId: string,
  segmentIndex: number,
  timeoutMs = 30000 // 30 second timeout per chapter
): Promise<{
  audioUrl: string;
  sentenceTimings: Array<{ text: string; startTime: number; endTime: number }>;
}> {
  await ensureAudioDir();
  
  // Split into sentences
  const sentences = splitIntoSentences(text);
  console.log(`📝 Splitting segment into ${sentences.length} sentences`);
  
       // Generate audio for all sentences in parallel (much faster!)
       const sentenceTimings: Array<{ text: string; startTime: number; endTime: number }> = [];
       const audioBuffers: (Buffer | null)[] = [];
       
       console.log(`🚀 Generating audio for ${sentences.length} sentences in PARALLEL...`);
       
       // Create abort controller for timeout
       const timeoutAbort = new AbortController();
       const timeoutId = setTimeout(() => timeoutAbort.abort(), timeoutMs);
       
       // Generate all in parallel
       const bufferPromises = sentences.map(sentence => 
         Promise.race([
           generateTTS(sentence),
           new Promise<Buffer>((_, reject) => {
             const unsubscribe = () => {
               if (timeoutAbort.signal.aborted) {
                 reject(new Error('TTS generation timeout - aborted'));
               }
            };
            timeoutAbort.signal.addEventListener('abort', unsubscribe);
           })
         ]).catch(error => {
           // Log but don't throw - continue with null
           if (!error.message.includes('timeout')) {
             console.error(`Failed to generate audio for sentence: "${sentence.substring(0, 50)}"`, error.message);
           }
           return null;
         })
       );
       
       const allBuffers = await Promise.all(bufferPromises);
       
       // Calculate timings with accurate duration based on MP3 bitrate
       // OpenAI TTS generates MP3 at approximately 128 kbps
       // However, MP3 has overhead (headers, padding), so we need to account for that
       // More accurate: MP3 @ 128kbps ≈ 16KB/sec, but actual varies slightly
       // We'll use a calibration factor based on typical OpenAI TTS output
       
       let currentTime = 0;
       for (let i = 0; i < sentences.length; i++) {
         const sentenceBuffer = allBuffers[i];
         
         if (sentenceBuffer) {
           audioBuffers.push(sentenceBuffer);
           
           // OpenAI TTS MP3 bitrate estimation
           // 128 kbps nominal = 16000 bytes/sec, but accounting for MP3 frame overhead
           // We use 15200 bytes/sec for better accuracy with a slight lead to compensate
           // for the lag between calculated and actual playback timing
           const durationSeconds = sentenceBuffer.length / 15200;
           
           sentenceTimings.push({
             text: sentences[i],
             startTime: currentTime,
             endTime: currentTime + durationSeconds,
           });
           
           currentTime += durationSeconds;
           console.log(`  ✓ Sentence ${i + 1}/${sentences.length}: "${sentences[i].substring(0, 50)}..." (${sentenceBuffer.length} bytes = ${durationSeconds.toFixed(2)}s @ 14.5KB/s)`);
         } else {
           console.log(`  ⊘ Sentence ${i + 1}/${sentences.length}: SKIPPED (failed to generate)`);
         }
       }
  
  // Concatenate all audio buffers (filter out nulls)
  const validBuffers = audioBuffers.filter((buf): buf is Buffer => buf !== null);
  const fullBuffer = Buffer.concat(validBuffers);
  
  // Save to disk
  const filename = `${documentId}_${chapterId}_${segmentIndex}.mp3`;
  const filepath = path.join(AUDIO_DIR, filename);
  await writeFile(filepath, fullBuffer);
  
  console.log(`✅ Generated audio with ${sentenceTimings.length} sentence timings`);
  
  return {
    audioUrl: `/audio/${filename}`,
    sentenceTimings,
  };
}

/**
 * Generate TTS for one-off text (like LLM answers)
 * Returns URL to saved audio file
 */
export async function generateAnswerAudio(text: string): Promise<string> {
  await ensureAudioDir();
  
  // Generate audio using configured TTS provider
  const buffer = await generateTTS(text);
  
  // Use timestamp for unique filename
  const filename = `answer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.mp3`;
  const filepath = path.join(AUDIO_DIR, filename);
  
  await writeFile(filepath, buffer);
  
  return `/audio/${filename}`;
}

/**
 * Extract word-level timing from audio using Whisper API
 * Uses OpenAI SDK which properly handles word-level timestamps
 */
export async function extractWordTimings(audioPath: string): Promise<Array<{word: string; startTime: number; endTime: number}>> {
  const fs_module = await import('fs');
  
  try {
    console.log(`🎵 Extracting word timings from: ${audioPath}`);
    
    if (!fs_module.existsSync(audioPath)) {
      console.error(`❌ Audio file not found: ${audioPath}`);
      return [];
    }
    
    const audioBuffer = fs_module.readFileSync(audioPath);
    console.log(`📦 Audio buffer size: ${audioBuffer.length} bytes`);
    
    if (!process.env.OPENAI_API_KEY) {
      console.error('❌ OPENAI_API_KEY not set');
      return [];
    }
    
    // Use OpenAI SDK which properly handles the verbose_json format with word timestamps
    // The SDK is imported at the top of the file
    const OpenAI = await import('openai');
    const client = new OpenAI.default({
      apiKey: process.env.OPENAI_API_KEY,
    });
    
    // Create a Blob to use with the SDK
    const audioFile = new File([audioBuffer], 'audio.mp3', { type: 'audio/mpeg' });
    
    console.log(`🔄 Calling Whisper API via SDK...`);
    const transcript = await client.audio.transcriptions.create({
      file: audioFile as any,
      model: 'whisper-1',
      language: 'en',
      response_format: 'verbose_json',
      // @ts-ignore - This parameter might not be in the type definitions but is supported
      timestamp_granularities: ['word'],
    } as any);
    
    console.log(`📊 Whisper response received`);
    console.log(`📝 Response keys:`, Object.keys(transcript));
    
    // Extract word timings from response
    const wordTimings: Array<{word: string; startTime: number; endTime: number}> = [];
    
    const data = transcript as any;
    
    // Check for words in the response
    if (data.words && Array.isArray(data.words) && data.words.length > 0) {
      console.log(`✅ Found ${data.words.length} words in response`);
      data.words.forEach((wordObj: any, idx: number) => {
        if (wordObj.word) {
          wordTimings.push({
            word: wordObj.word,
            startTime: wordObj.start ?? 0,
            endTime: wordObj.end ?? 0,
          });
          if (idx < 3 || idx === data.words.length - 1) {
            console.log(`   Word ${idx}: "${wordObj.word}" [${wordObj.start?.toFixed(3)}s - ${wordObj.end?.toFixed(3)}s]`);
          }
        }
      });
    } else {
      console.warn(`⚠️ No words found in response. Keys:`, Object.keys(data).slice(0, 10));
      console.log(`📝 Response preview:`, JSON.stringify(data).substring(0, 300));
    }
    
    console.log(`✅ Successfully extracted ${wordTimings.length} word timings`);
    return wordTimings;
  } catch (error) {
    console.error('❌ Error extracting word timings:', error instanceof Error ? error.message : String(error));
    if (error instanceof Error) {
      console.error('Stack:', error.stack?.substring(0, 200));
    }
    return [];
  }
}

