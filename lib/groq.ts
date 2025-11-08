/**
 * Groq Client
 * Ultra-fast STT (Whisper) and LLM (Mixtral)
 */

const GROQ_API_URL = 'https://api.groq.com/openai/v1';

/**
 * Groq Whisper STT - 4x faster than OpenAI, FREE tier
 */
export async function transcribeAudioGroq(audioBlob: Blob): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  
  if (!apiKey) {
    throw new Error('GROQ_API_KEY not configured');
  }

  console.log('🎤 Groq Whisper: Transcribing audio...');
  console.log(`   Blob size: ${audioBlob.size} bytes`);

  const formData = new FormData();
  formData.append('file', audioBlob, 'audio.webm');
  formData.append('model', 'whisper-large-v3');
  formData.append('response_format', 'json');

  try {
    const startTime = Date.now();
    
    const response = await fetch(`${GROQ_API_URL}/audio/transcriptions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Groq Whisper failed:', response.status, errorText);
      throw new Error(`Groq Whisper failed: ${response.status}`);
    }

    const result = await response.json();
    const duration = Date.now() - startTime;
    
    console.log(`✅ Groq Whisper completed in ${duration}ms`);
    console.log(`   Transcribed: "${result.text}"`);

    return result.text;
  } catch (error) {
    console.error('❌ Groq Whisper error:', error);
    throw error;
  }
}

/**
 * Groq Mixtral LLM - 5x faster than GPT-4o-mini, FREE tier
 */
export async function askQuestionGroq(
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number = 150
): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  
  if (!apiKey) {
    throw new Error('GROQ_API_KEY not configured');
  }

  console.log('🤖 Groq Mixtral: Generating answer...');
  console.log(`   Max tokens: ${maxTokens}`);

  try {
    const startTime = Date.now();
    
    const response = await fetch(`${GROQ_API_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile', // Updated model (mixtral-8x7b-32768 decommissioned)
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: maxTokens,
        temperature: 0.7,
        top_p: 1,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Groq Mixtral failed:', response.status, errorText);
      throw new Error(`Groq Mixtral failed: ${response.status}`);
    }

    const result = await response.json();
    const duration = Date.now() - startTime;
    
    const answer = result.choices[0]?.message?.content || '';
    
    console.log(`✅ Groq Mixtral completed in ${duration}ms`);
    console.log(`   Answer: "${answer.substring(0, 100)}..."`);

    return answer;
  } catch (error) {
    console.error('❌ Groq Mixtral error:', error);
    throw error;
  }
}

/**
 * Groq Mixtral LLM - STREAMING version for real-time TTS
 * Returns a ReadableStream of tokens
 */
export async function streamGroqResponse(
  systemPrompt: string,
  userPrompt: string,
  maxTokens: number = 250
): Promise<ReadableStream> {
  const apiKey = process.env.GROQ_API_KEY;
  
  if (!apiKey) {
    throw new Error('GROQ_API_KEY not configured');
  }

  console.log('🤖 Groq Mixtral STREAMING: Starting...');
  console.log(`   Max tokens: ${maxTokens}`);

  const response = await fetch(`${GROQ_API_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: maxTokens,
      temperature: 0.7,
      top_p: 1,
      stream: true, // Enable streaming!
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('❌ Groq Mixtral streaming failed:', response.status, errorText);
    throw new Error(`Groq Mixtral streaming failed: ${response.status}`);
  }

  return response.body!;
}

/**
 * Check if Groq is available (no cost estimate - it's FREE!)
 */
export function isGroqAvailable(): boolean {
  return !!(process.env.GROQ_API_KEY);
}

