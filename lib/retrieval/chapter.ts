import { prisma } from '../prisma';

/**
 * Get chapter summaries by chapter IDs
 * Returns full chapter data including summaries, analysis, and concepts
 */
export async function getChapterSummaries(
  documentId: string,
  chapterIds: string[]
): Promise<Array<{ 
  id: string; 
  summary: string; 
  title: string;
  analysisJson?: any;
  concepts?: any;
}>> {
  const chapters = await prisma.chapter.findMany({
    where: {
      documentId,
      id: { in: chapterIds },
    },
    select: {
      id: true,
      title: true,
      summary: true,
      analysisJson: true,
      concepts: true,
    },
  });
  
  return chapters.map(ch => ({
    id: ch.id,
    title: ch.title,
    summary: ch.summary || '',
    analysisJson: ch.analysisJson,
    concepts: ch.concepts,
  }));
}

/**
 * Get concept index for a document
 */
export async function getConceptIndex(
  documentId: string
): Promise<Record<string, string[]>> {
  const doc = await prisma.document.findUnique({
    where: { id: documentId },
    select: { conceptIndex: true },
  });
  
  if (!doc || !doc.conceptIndex) {
    return {};
  }
  
  return doc.conceptIndex as Record<string, string[]>;
}

