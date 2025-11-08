import { prisma } from './prisma';
import { extractPages, splitIntoParagraphs, detectChapters } from './pdf';
import { extractEPUBPages } from './epub';
import { openai } from './openai';
import path from 'path';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

/**
 * Main ingestion function - runs in background after upload
 * Steps:
 * 1. Extract pages from PDF (per-page text)
 * 2. Detect TOC in first 10 pages
 * 3. Use LLM to extract chapters from TOC
 * 4. Split all pages into paragraphs
 * 5. Align chapters to paragraphs (find where they start)
 * 6. Save paragraphs and chapters to DB
 * 7. Generate summaries and concepts for each chapter
 * 8. Build document-level concept index
 */
export async function ingestDocument(documentId: string): Promise<void> {
  console.log(`Starting ingestion for document ${documentId}`);
  
  try {
    // 1. Get document from database to find the file path
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      select: { filePath: true, title: true },
    });
    
    if (!document) {
      throw new Error(`Document ${documentId} not found in database`);
    }
    
    if (!document.filePath) {
      throw new Error(`Document ${documentId} has no file path`);
    }
    
    // 2. Build full path to the file
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const fullPath = path.join(uploadDir, document.filePath);
    
    console.log(`Reading file from: ${fullPath}`);
    console.log(`Document title: ${document.title}`);
    
    // 3. Extract pages (PDF or EPUB)
    const isEPUB = document.filePath.toLowerCase().endsWith('.epub');
    let pages;
    
    if (isEPUB) {
      console.log('Extracting EPUB file...');
      pages = await extractEPUBPages(fullPath);
    } else {
      console.log('Extracting PDF file...');
      pages = await extractPages(fullPath);
    }
    
    console.log(`Extracted ${pages.length} pages`);
    
    // 4. Split all pages into paragraphs (with page numbers)
    const paragraphs = splitIntoParagraphs(pages);
    console.log(`Split into ${paragraphs.length} paragraphs`);
    
    // 5. Detect chapters using TOC + LLM approach
    const detectedChapters = await detectChapters(pages, paragraphs);
    console.log(`Detected ${detectedChapters.length} chapters`);
    
    // 6. Save all paragraphs with page numbers
    await prisma.paragraph.createMany({
      data: paragraphs.map(p => ({
        documentId,
        paraIndex: p.index,
        text: p.text,
        // Note: page number is not in schema, but we have it if needed later
      })),
    });
    
    // 7. Save chapters
    const savedChapters = await Promise.all(
      detectedChapters.map((ch, idx) =>
        prisma.chapter.create({
          data: {
            documentId,
            title: ch.title,
            index: idx,
            startParaIndex: ch.startParaIndex,
            endParaIndex: ch.endParaIndex,
          },
        })
      )
    );
    
    // 8. Generate summaries and concepts for each chapter IN PARALLEL
    console.log(`Processing ${savedChapters.length} chapters in parallel...`);
    const allConcepts: Record<string, string[]> = {};
    
    // Process all chapters in parallel
    const chapterProcessingPromises = savedChapters.map(async (chapter) => {
      // Get chapter text (truncated to 4500 chars)
      const chapterParas = paragraphs.filter(
        p => p.index >= chapter.startParaIndex && p.index <= chapter.endParaIndex
      );
      const chapterText = chapterParas.map(p => p.text).join('\n\n');
      const truncatedText = chapterText.slice(0, 4500);
      
      // Generate summary and concepts in parallel
      const [summary, concepts] = await Promise.all([
        generateSummary(truncatedText),
        extractConcepts(truncatedText),
      ]);
      
      // Update chapter
      await prisma.chapter.update({
        where: { id: chapter.id },
        data: {
          summary,
          concepts,
        },
      });
      
      console.log(`✓ Processed chapter: ${chapter.title}`);
      
      return { chapterId: chapter.id, concepts };
    });
    
    // Wait for all chapters to be processed
    const processedChapters = await Promise.all(chapterProcessingPromises);
    
    // Build concept index from results
    for (const { chapterId, concepts } of processedChapters) {
      for (const concept of concepts) {
        if (!allConcepts[concept]) {
          allConcepts[concept] = [];
        }
        allConcepts[concept].push(chapterId);
      }
    }
    
    // 9. Update document with concept index
    await prisma.document.update({
      where: { id: documentId },
      data: {
        conceptIndex: allConcepts,
      },
    });
    
    // 10. CRITICAL: Link paragraphs to their chapters IN PARALLEL
    console.log('Linking paragraphs to chapters in parallel...');
    
    // Update all chapters' paragraphs in parallel
    const linkingPromises = savedChapters.map(async (chapter) => {
      const result = await prisma.paragraph.updateMany({
        where: {
          documentId,
          paraIndex: {
            gte: chapter.startParaIndex,
            lte: chapter.endParaIndex,
          },
        },
        data: {
          chapterId: chapter.id,
        },
      });
      
      console.log(`✓ Linked ${result.count} paragraphs to: ${chapter.title}`);
      return result.count;
    });
    
    await Promise.all(linkingPromises);
    
    console.log(`Ingestion complete for document ${documentId}`);
  } catch (error) {
    console.error(`Ingestion failed for document ${documentId}:`, error);
    throw error;
  }
}

/**
 * Generate a summary using OpenAI
 * Prompt: "Summarize this chapter in 200–250 words..."
 */
async function generateSummary(text: string): Promise<string> {
  const model = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini';
  
  const response = await openai.chat.completions.create({
    model,
    messages: [
      {
        role: 'system',
        content: 'You are a helpful assistant that summarizes academic and technical text.',
      },
      {
        role: 'user',
        content: `Summarize this chapter in 200–250 words. Keep the main argument, definitions, and important entities. Write in plain English.\n\n${text}`,
      },
    ],
    temperature: 0.3,
  });
  
  return response.choices[0].message.content || '';
}

/**
 * Extract concepts/terms using OpenAI
 * Prompt: "From the following text, extract 5 to 10 important terms..."
 * Returns array of strings
 */
async function extractConcepts(text: string): Promise<string[]> {
  const model = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini';
  
  const response = await openai.chat.completions.create({
    model,
    messages: [
      {
        role: 'system',
        content: 'You extract key concepts and terms from text. Return only valid JSON arrays.',
      },
      {
        role: 'user',
        content: `From the following text, extract 5 to 10 important terms or concepts. Return ONLY a JSON array of strings, like ["term1", "term2"].\n\n${text}`,
      },
    ],
    temperature: 0.2,
  });
  
  let content = response.choices[0].message.content || '[]';
  
  try {
    // Remove markdown code blocks if present
    content = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    
    const parsed = JSON.parse(content);
    if (Array.isArray(parsed)) {
      return parsed;
    }
    return [];
  } catch {
    console.error('Failed to parse concepts JSON:', content);
    return [];
  }
}

