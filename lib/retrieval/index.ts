import { getChapterSummaries, getConceptIndex } from './chapter';
import { findConceptsInQuery, uniq } from './concepts';

export interface RetrievalInput {
  documentId: string;
  mode: 'local' | 'chapters' | 'auto';
  segmentText?: string;
  chapters?: string[];
  query: string;
}

export interface ContextChunk {
  source: 'segment' | 'chapter';
  text: string;
  meta?: {
    chapterId?: string;
    title?: string;
  };
}

/**
 * Get context for answering a question
 * Modes:
 * - local: just current segment
 * - chapters: specific chapters
 * - auto: find relevant chapters using concept matching
 */
export async function getContextForQuestion(
  input: RetrievalInput
): Promise<{ chunks: ContextChunk[] }> {
  const chunks: ContextChunk[] = [];
  
  // Always include current segment if present
  if (input.segmentText) {
    chunks.push({
      source: 'segment',
      text: input.segmentText,
    });
  }
  
  // Mode: chapters
  if (input.mode === 'chapters' && input.chapters && input.chapters.length > 0) {
    const chapterTexts = await getChapterSummaries(input.documentId, input.chapters);
    chapterTexts.forEach(ch =>
      chunks.push({
        source: 'chapter',
        text: buildRichChapterContext(ch),
        meta: { chapterId: ch.id, title: ch.title },
      })
    );
  }
  
  // Mode: auto (use concept index to find relevant chapters)
  if (input.mode === 'auto') {
    const conceptIndex = await getConceptIndex(input.documentId);
    const matched = findConceptsInQuery(conceptIndex, input.query);
    const chapterIds = uniq(matched.flatMap(concept => conceptIndex[concept] || []));
    
    if (chapterIds.length > 0) {
      const chapterTexts = await getChapterSummaries(input.documentId, chapterIds);
      chapterTexts.forEach(ch =>
        chunks.push({
          source: 'chapter',
          text: buildRichChapterContext(ch),
          meta: { chapterId: ch.id, title: ch.title },
        })
      );
    }
  }
  
  return { chunks };
}

/**
 * Build rich context from chapter with summaries, analysis, and concepts
 */
function buildRichChapterContext(chapter: any): string {
  const parts: string[] = [];
  
  // Add chapter title
  parts.push(`## ${chapter.title}\n`);
  
  // Add medium summary (best balance)
  if (chapter.summary) {
    parts.push(`**Summary:**\n${chapter.summary}\n`);
  }
  
  // Add key insights from analysis
  if (chapter.analysisJson?.insights && Array.isArray(chapter.analysisJson.insights)) {
    const insights = chapter.analysisJson.insights.slice(0, 3); // Top 3 insights
    if (insights.length > 0) {
      parts.push(`**Key Insights:**`);
      insights.forEach((insight: string) => parts.push(`- ${insight}`));
      parts.push('');
    }
  }
  
  // Add actionable items from analysis
  if (chapter.analysisJson?.actions && Array.isArray(chapter.analysisJson.actions)) {
    const actions = chapter.analysisJson.actions.slice(0, 3); // Top 3 actions
    if (actions.length > 0) {
      parts.push(`**Actions:**`);
      actions.forEach((action: string) => parts.push(`- ${action}`));
      parts.push('');
    }
  }
  
  // Add core philosophy if available
  if (chapter.analysisJson?.philosophy) {
    parts.push(`**Philosophy:** ${chapter.analysisJson.philosophy}\n`);
  }
  
  // Add key concepts
  if (chapter.concepts && Array.isArray(chapter.concepts)) {
    const concepts = chapter.concepts.slice(0, 5).map((c: any) => c.name || c).join(', ');
    if (concepts) {
      parts.push(`**Key Concepts:** ${concepts}\n`);
    }
  }
  
  return parts.join('\n');
}

