/**
 * Streaming Q&A Pipeline - TRUE STREAMING VERSION
 * LLM tokens → Cartesia WebSocket → IMMEDIATE audio playback
 * 
 * Uses Web Audio API to play chunks as they arrive - NO WAITING!
 */

import { CartesiaStreamingClient } from './cartesia-streaming';
import type { VoiceId } from './voices';

export async function streamingQA(params: {
  documentId: string;
  query: string;
  segmentText: string;
  conversationHistory: Array<{ question: string; answer: string }>;
  cartesiaApiKey: string;
  voiceId: string;
  onTextUpdate: (text: string) => void;
  onFirstAudio: () => void;
  onSentenceComplete?: (fullAnswerSoFar: string) => void;
}): Promise<string> {
  const {
    documentId,
    query,
    segmentText,
    conversationHistory,
    cartesiaApiKey,
    voiceId,
    onTextUpdate,
    onFirstAudio,
    onSentenceComplete,
  } = params;

  console.log('🚀 Starting TRUE STREAMING Q&A pipeline...');
  const pipelineStart = Date.now();

  // Step 1: Connect to Cartesia WebSocket (keep it open!)
  const cartesiaClient = new CartesiaStreamingClient(cartesiaApiKey, voiceId as VoiceId);
  await cartesiaClient.connect();
  console.log('✅ Cartesia WebSocket ready');

  // Step 2: Call streaming LLM endpoint
  const response = await fetch('/api/ask-stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      documentId,
      mode: 'auto',
      segmentText,
      query,
      conversationHistory,
    }),
  });

  if (!response.ok) {
    throw new Error('Streaming LLM failed');
  }

  let fullAnswer = '';
  let sentenceBuffer = '';
  let hasPlayedFirstAudio = false;

  // Step 3: Process SSE stream and forward to TTS immediately
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  
  if (!reader) {
    throw new Error('No response body');
  }

  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) {
        // Send final sentence to TTS
        if (sentenceBuffer.trim()) {
          console.log(`📝 Final sentence: "${sentenceBuffer}"`);
          
          // Update UI with final answer before TTS
          if (onSentenceComplete) {
            onSentenceComplete(fullAnswer);
          }
          
          await cartesiaClient.streamText(sentenceBuffer, !hasPlayedFirstAudio ? () => {
            hasPlayedFirstAudio = true;
            const firstAudioTime = Date.now() - pipelineStart;
            console.log(`🎵 FIRST AUDIO in ${firstAudioTime}ms!`);
            onFirstAudio();
          } : undefined);
        }
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;
          
          try {
            const parsed = JSON.parse(data);
            const token = parsed.choices[0]?.delta?.content || '';
            
            if (token) {
              fullAnswer += token;
              sentenceBuffer += token;
              
              // Update UI
              onTextUpdate(fullAnswer);
              
              // When we complete a sentence, stream it to TTS IMMEDIATELY!
              if (token.match(/[.!?]\s*$/) && sentenceBuffer.trim().length > 20) {
                const sentence = sentenceBuffer.trim();
                console.log(`📝 Complete sentence (${sentence.split(/\s+/).length} words)`);
                
                // Update UI with answer so far (before waiting for TTS)
                if (onSentenceComplete) {
                  onSentenceComplete(fullAnswer);
                }
                
                // Stream to TTS with TRUE STREAMING (plays as chunks arrive!)
                // AWAIT each sentence so they play sequentially!
                await cartesiaClient.streamText(sentence, !hasPlayedFirstAudio ? () => {
                  hasPlayedFirstAudio = true;
                  const firstAudioTime = Date.now() - pipelineStart;
                  console.log(`🎵 FIRST AUDIO in ${firstAudioTime}ms!`);
                  onFirstAudio();
                } : undefined).catch(err => {
                  console.warn('TTS failed for sentence:', err);
                });
                
                sentenceBuffer = '';
              }
            }
          } catch (e) {
            console.warn('Failed to parse SSE chunk:', e);
          }
        }
      }
    }
  } catch (error) {
    console.error('Streaming pipeline error:', error);
    throw error;
  }

  // DON'T close WebSocket yet - wait for all audio to finish!
  const totalTime = Date.now() - pipelineStart;
  console.log(`✅ TRUE STREAMING PIPELINE COMPLETE in ${totalTime}ms`);
  console.log(`   Full answer: ${fullAnswer.split(/\s+/).length} words`);
  console.log(`⏳ Keeping WebSocket open until audio finishes...`);
  
  // Disconnect WebSocket AFTER all audio completes
  // This is handled by the streamText awaits above
  cartesiaClient.disconnect();
  
  return fullAnswer;
}

