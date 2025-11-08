import { NextRequest, NextResponse } from 'next/server';
import { openai } from '@/lib/openai';
import { getContextForQuestion } from '@/lib/retrieval';

/**
 * POST /api/ask
 * Body: { documentId, mode, segmentText?, chapters?, query }
 * Returns: { answer: string }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { documentId, mode, segmentText, chapters, query, conversationHistory } = body;
    
    if (!documentId || !mode || !query) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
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
    
    // Build prompt with conversation history
    let contextText = ctx.chunks.map(chunk => {
      if (chunk.source === 'segment') {
        return `[Current Reading]\n${chunk.text}`;
      } else {
        return `[Chapter: ${chunk.meta?.title || 'Unknown'}]\n${chunk.text}`;
      }
    }).join('\n\n---\n\n');
    
    // Add conversation history if available
    if (conversationHistory && conversationHistory.length > 0) {
      const historyText = conversationHistory
        .map((item: { question: string; answer: string }) => 
          `Previous Q: ${item.question}\nPrevious A: ${item.answer}`)
        .join('\n\n');
      contextText = `[Recent Conversation]\n${historyText}\n\n---\n\n${contextText}`;
    }
    
    // Shorter answers optimized for VOICE (not reading)
    // CRITICAL: Front-load the answer so first sentence is SHORT!
    const queryLength = query.split(/\s+/).length;
    const isSimpleQuestion = query.toLowerCase().match(/^(what|who|when|where|which|how many)\s+(is|are|was|were|does|did)/);
    
    let maxTokens = 80; // ~50-60 words (shorter for voice!)
    let systemPrompt = 'You answer questions about a book. CRITICAL: Start with a 1-sentence answer (10-15 words), then add details. Total maximum 60 words for voice playback.';
    
    if (isSimpleQuestion && queryLength < 8) {
      maxTokens = 50; // ~30-40 words
      systemPrompt = 'You answer questions about a book. Give ONE brief sentence (10-15 words), then optionally add 1 sentence of context. Maximum 40 words total.';
    } else if (queryLength > 15 || query.includes('explain') || query.includes('describe') || query.includes('how does')) {
      maxTokens = 100; // ~70 words max
      systemPrompt = 'You answer questions about a book. CRITICAL: First sentence should be 10-15 words summarizing the answer, then add 2 sentences of details. Maximum 80 words for voice playback.';
    }
    
    const userPrompt = `Context:\n${contextText}\n\nQuestion: ${query}`;
    
    // Try Groq first (fast + free), fallback to OpenAI
    console.log(`⏱️ Starting LLM call (max_tokens: ${maxTokens})...`);
    const llmStart = Date.now();
    
    let answer = '';
    let provider = 'groq';
    
    try {
      const { askQuestionGroq } = await import('@/lib/groq');
      answer = await askQuestionGroq(systemPrompt, userPrompt, maxTokens);
      provider = 'groq';
    } catch (groqError) {
      console.warn('⚠️ Groq failed, falling back to OpenAI GPT-4o-mini');
      console.error(groqError);
      
      provider = 'openai-fallback';
      const model = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini';
      
      const response = await openai.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.5,
        max_tokens: maxTokens,
      });
      
      answer = response.choices[0].message.content || 'Sorry, I could not generate an answer.';
    }
    
    const llmTime = Date.now() - llmStart;
    console.log(`✅ LLM response in ${llmTime}ms using ${provider} (${answer.split(/\s+/).length} words)`);
    
    return NextResponse.json({ answer, provider });
  } catch (error) {
    console.error('Ask error:', error);
    return NextResponse.json(
      { error: 'Failed to answer question' },
      { status: 500 }
    );
  }
}

