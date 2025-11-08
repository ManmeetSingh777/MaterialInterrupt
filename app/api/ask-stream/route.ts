import { NextRequest } from 'next/server';
import { getContextForQuestion } from '@/lib/retrieval';

/**
 * POST /api/ask-stream
 * STREAMING endpoint that returns LLM tokens as they arrive
 * Client will forward these to TTS WebSocket for real-time audio
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { documentId, mode, segmentText, chapters, query, conversationHistory } = body;
    
    if (!documentId || !mode || !query) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }
    
    // Get context
    const ctx = await getContextForQuestion({
      documentId,
      mode,
      segmentText,
      chapters,
      query,
    });
    
    // Build prompt
    let contextText = ctx.chunks.map(chunk => {
      if (chunk.source === 'segment') {
        return `[Current Reading]\n${chunk.text}`;
      } else {
        return `[Chapter: ${chunk.meta?.title || 'Unknown'}]\n${chunk.text}`;
      }
    }).join('\n\n---\n\n');
    
    // Add conversation history
    if (conversationHistory && conversationHistory.length > 0) {
      const historyText = conversationHistory
        .map((item: { question: string; answer: string }) => 
          `Previous Q: ${item.question}\nPrevious A: ${item.answer}`)
        .join('\n\n');
      contextText = `[Recent Conversation]\n${historyText}\n\n---\n\n${contextText}`;
    }
    
    // INTELLIGENT answer length - analyze question type
    const queryLower = query.toLowerCase();
    const queryLength = query.split(/\s+/).length;
    
    // Simple factual questions (who, what, when, where, which)
    const isSimpleFactual = queryLower.match(/^(who|what|when|where|which)\s+(is|are|was|were|does|did)/);
    
    // Yes/No questions
    const isYesNo = queryLower.match(/^(is|are|was|were|does|did|do|can|could|should|would|will)/);
    
    // Deep explanatory questions
    const isDeepQuestion = queryLower.includes('explain') || queryLower.includes('describe') || 
                           queryLower.includes('how does') || queryLower.includes('why') ||
                           queryLength > 12;

    let maxTokens = 100; // Default: ~60-80 words
    let systemPrompt = 'You answer questions about a book the user is listening to. Be concise and clear. Answer in 2-3 sentences maximum.';

    if (isSimpleFactual && queryLength < 6) {
      // "What is wealth?" → 1 sentence
      maxTokens = 50;
      systemPrompt = 'You answer questions about a book. Give ONE clear, direct sentence.';
    } else if (isYesNo) {
      // "Should I focus on status?" → Yes/No + brief reason
      maxTokens = 60;
      systemPrompt = 'You answer questions about a book. Start with YES/NO, then give a brief 1-2 sentence explanation.';
    } else if (isDeepQuestion) {
      // "Explain how leverage works" → 3-4 sentences
      maxTokens = 150;
      systemPrompt = 'You answer questions about a book. Provide a clear explanation in 3-4 sentences.';
    }
    
    const userPrompt = `Context:\n${contextText}\n\nQuestion: ${query}`;
    
    // Stream LLM tokens using Groq
    console.log(`⏱️ Starting STREAMING LLM call (maxTokens: ${maxTokens})...`);
    const { streamGroqResponse } = await import('@/lib/groq');
    
    const stream = await streamGroqResponse(systemPrompt, userPrompt, maxTokens);
    
    // Return the stream to the client
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Ask-stream error:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to stream answer' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

