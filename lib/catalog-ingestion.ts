/**
 * Catalog Ingestion Pipeline
 * 10-step process with 3 manual checkpoints
 */

import { prisma } from './prisma';
import { extractPages, detectChapters, detectTOC, extractMatterFromTOC } from './pdf';
import { extractEPUBPages } from './epub';
import { generateAndSaveAudio } from './audio';
import OpenAI from 'openai';
import {
  createShortSummaryPrompt,
  createMediumSummaryPrompt,
  createLongSummaryPrompt,
  createChapterAnalysisPrompt,
  createConceptExtractionPrompt,
  createBookAnalysisPrompt,
  estimatePromptCost,
  estimateTokens,
} from './catalog-prompts';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// =====================================
// HELPER: Log Processing Step
// =====================================

async function logStep(
  documentId: string,
  step: number,
  stepName: string,
  status: 'IN_PROGRESS' | 'COMPLETED' | 'FAILED',
  cost?: number,
  duration?: number,
  message?: string,
  metadata?: any
) {
  await prisma.processingLog.create({
    data: {
      documentId,
      step,
      stepName,
      status,
      cost,
      duration,
      message,
      metadata,
    },
  });
}

async function updateDocumentStatus(documentId: string, status: string) {
  await prisma.document.update({
    where: { id: documentId },
    data: { status },
  });
}

// =====================================
// CHECKPOINT 1: TEXT & CHAPTERS
// =====================================

/**
 * Step 1: Extract text from PDF/EPUB
 */
export async function runStep1ExtractText(documentId: string): Promise<void> {
  const startTime = Date.now();
  await logStep(documentId, 1, 'Extract Text', 'IN_PROGRESS');

  try {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      include: { paragraphs: true },
    });

    if (!doc) throw new Error('Document not found');
    if (doc.paragraphs.length > 0) {
      // Already extracted
      const duration = Math.floor((Date.now() - startTime) / 1000);
      await logStep(documentId, 1, 'Extract Text', 'COMPLETED', 0, duration, 'Already extracted');
      return;
    }

    // Determine file type and build full path
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const fullPath = `${uploadDir}/${doc.filePath}`;
    
    const isEpub = doc.filePath.toLowerCase().endsWith('.epub');
    const pages = isEpub
      ? await extractEPUBPages(fullPath)
      : await extractPages(fullPath);

    // Save paragraphs in BULK (much faster than one-by-one!)
    const allParagraphs: Array<{ documentId: string; paraIndex: number; text: string }> = [];
    let paraIndex = 0;
    
    for (const page of pages) {
      const paragraphs = page.text
        .split('\n\n')
        .map((p) => p.trim())
        .filter((p) => p.length > 0);

      for (let text of paragraphs) {
        // CRITICAL FIX: Join split ALL CAPS headings
        // PDFs often split headings like "LIVE\nBY YOUR\nVALUES" into separate lines
        const lines = text.split('\n');
        if (lines.length > 1) {
          const normalizedLines: string[] = [];
          let i = 0;
          
          while (i < lines.length) {
            const line = lines[i].trim();
            
            // Check if this is a short ALL CAPS line (likely part of a split heading)
            const isShortAllCaps = (l: string) => 
              l.length > 0 && 
              l.length < 50 && 
              l === l.toUpperCase() && 
              l.match(/^[A-Z\s]+$/);
            
            if (isShortAllCaps(line)) {
              // Collect ALL consecutive ALL CAPS lines
              const capsLines = [line];
              let j = i + 1;
              
              while (j < lines.length && isShortAllCaps(lines[j].trim())) {
                capsLines.push(lines[j].trim());
                j++;
              }
              
              // If we found multiple consecutive ALL CAPS lines, join them
              if (capsLines.length > 1) {
                normalizedLines.push(capsLines.join(' '));
                i = j; // Skip all the lines we just joined
                continue;
              }
            }
            
            normalizedLines.push(line);
            i++;
          }
          
          text = normalizedLines.join('\n');
        }
        
        allParagraphs.push({
          documentId,
          paraIndex: paraIndex++,
          text,
        });
      }
    }
    
    
    // Bulk insert all paragraphs at once (1 DB query instead of 1000!)
    if (allParagraphs.length > 0) {
      await prisma.paragraph.createMany({
        data: allParagraphs,
      });
    }

    const duration = Math.floor((Date.now() - startTime) / 1000);
    await logStep(documentId, 1, 'Extract Text', 'COMPLETED', 0, duration, `Extracted ${paraIndex} paragraphs`);
    await updateDocumentStatus(documentId, 'TEXT_EXTRACTED');
  } catch (error) {
    const duration = Math.floor((Date.now() - startTime) / 1000);
    const message = error instanceof Error ? error.message : 'Unknown error';
    await logStep(documentId, 1, 'Extract Text', 'FAILED', 0, duration, message);
    throw error;
  }
}

/**
 * Step 2: Detect chapters using AI
 */
export async function runStep2DetectChapters(documentId: string): Promise<void> {
  const startTime = Date.now();
  await logStep(documentId, 2, 'Detect Chapters', 'IN_PROGRESS');

  try {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      include: { paragraphs: true, chapters: true },
    });

    if (!doc) throw new Error('Document not found');
    if (doc.chapters.length > 0) {
      // Already detected
      const duration = Math.floor((Date.now() - startTime) / 1000);
      await logStep(documentId, 2, 'Detect Chapters', 'COMPLETED', 0, duration, 'Already detected');
      return;
    }

    // Use existing detectChapters function (needs pages format)
    // Convert paragraphs to pages format for detectChapters
    const fullText = doc.paragraphs.map(p => p.text).join('\n\n');
    const pages = [{ page: 1, text: fullText }];
    
    const detectedChapters = await detectChapters(pages, doc.paragraphs);

    // Extract front/back matter from TOC (if available)
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    const fullPath = `${uploadDir}/${doc.filePath}`;
    const isEpub = doc.filePath.toLowerCase().endsWith('.epub');
    const pdfPages = isEpub
      ? await extractEPUBPages(fullPath)
      : await extractPages(fullPath);
    
    const tocText = detectTOC(pdfPages);
    let frontMatter: any = null;
    let backMatter: any = null;
    
    if (tocText) {
      const matter = extractMatterFromTOC(tocText);
      frontMatter = matter.frontMatter.length > 0 ? matter.frontMatter : null;
      backMatter = matter.backMatter.length > 0 ? matter.backMatter : null;
    }

    // Estimate cost (rough - detectChapters uses AI for TOC extraction)
    const inputTokens = estimateTokens(fullText.substring(0, 30000));
    const outputTokens = estimateTokens(JSON.stringify(detectedChapters));
    const cost = estimatePromptCost(inputTokens, outputTokens);

    // Save chapters with proper index
    for (let i = 0; i < detectedChapters.length; i++) {
      const chapter = detectedChapters[i];
      await prisma.chapter.create({
        data: {
          documentId,
          title: chapter.title,
          index: i + 1, // Chapter index starts at 1
          startParaIndex: chapter.startParaIndex,
          endParaIndex: chapter.endParaIndex,
        },
      });
    }
    
    // Save front/back matter to document
    if (frontMatter || backMatter) {
      await prisma.document.update({
        where: { id: documentId },
        data: {
          frontMatter,
          backMatter,
        },
      });
    }

    const duration = Math.floor((Date.now() - startTime) / 1000);
    await logStep(documentId, 2, 'Detect Chapters', 'COMPLETED', cost, duration, `Detected ${detectedChapters.length} chapters`);
    await updateDocumentStatus(documentId, 'CHAPTERS_DETECTED');
  } catch (error) {
    const duration = Math.floor((Date.now() - startTime) / 1000);
    const message = error instanceof Error ? error.message : 'Unknown error';
    await logStep(documentId, 2, 'Detect Chapters', 'FAILED', 0, duration, message);
    throw error;
  }
}

/**
 * Step 3: Admin approves chapters
 * This is a MANUAL step - no code runs automatically
 * Admin reviews via UI and clicks "Approve Chapters"
 */
export async function runStep3ApproveChapters(documentId: string): Promise<void> {
  // Just mark as approved
  await updateDocumentStatus(documentId, 'CHAPTERS_APPROVED');
  await logStep(documentId, 3, 'Approve Chapters', 'COMPLETED', 0, 0, 'Manual approval');
}

// =====================================
// CHECKPOINT 2: SUMMARIES & ANALYSIS
// =====================================

/**
 * Step 4: Generate three-tier summaries for all chapters
 */
export async function runStep4GenerateSummaries(documentId: string): Promise<void> {
  const startTime = Date.now();
  await logStep(documentId, 4, 'Generate Summaries', 'IN_PROGRESS');

  try {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      include: {
        chapters: {
          orderBy: { index: 'asc' },
        },
        paragraphs: {
          orderBy: { paraIndex: 'asc' },
        },
      },
    });

    if (!doc) throw new Error('Document not found');

    console.log(`🚀 Generating summaries for ${doc.chapters.length} chapters IN PARALLEL...`);

    // Process ALL chapters in parallel for speed
    const chapterResults = await Promise.all(
      doc.chapters.map(async (chapter) => {
        // Get chapter text
        const chapterParas = doc.paragraphs.filter(
          (p) => p.paraIndex >= chapter.startParaIndex && p.paraIndex <= chapter.endParaIndex
        );
        const chapterText = chapterParas.map((p) => p.text).join('\n\n');

        // Generate all 3 summaries in parallel
        const [shortResponse, mediumResponse, longResponse] = await Promise.all([
          openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: createShortSummaryPrompt(chapter.title, chapterText) }],
            temperature: 0.3,
          }),
          openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: createMediumSummaryPrompt(chapter.title, chapterText) }],
            temperature: 0.3,
          }),
          openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: createLongSummaryPrompt(chapter.title, chapterText) }],
            temperature: 0.3,
          }),
        ]);

        const shortSummary = shortResponse.choices[0].message.content?.trim() || '';
        const mediumSummary = mediumResponse.choices[0].message.content?.trim() || '';
        const longSummary = longResponse.choices[0].message.content?.trim() || '';

        // Update chapter
        await prisma.chapter.update({
          where: { id: chapter.id },
          data: {
            shortSummary,
            summary: mediumSummary,
            longSummary,
          },
        });

        // Calculate cost
        const cost =
          estimatePromptCost(shortResponse.usage?.prompt_tokens || 0, shortResponse.usage?.completion_tokens || 0) +
          estimatePromptCost(mediumResponse.usage?.prompt_tokens || 0, mediumResponse.usage?.completion_tokens || 0) +
          estimatePromptCost(longResponse.usage?.prompt_tokens || 0, longResponse.usage?.completion_tokens || 0);

        console.log(`✅ Generated summaries for chapter ${chapter.index}: ${chapter.title} ($${cost.toFixed(4)})`);
        return cost;
      })
    );

    const totalCost = chapterResults.reduce((sum, cost) => sum + cost, 0);
    const processedCount = doc.chapters.length;

    const duration = Math.floor((Date.now() - startTime) / 1000);
    await logStep(documentId, 4, 'Generate Summaries', 'COMPLETED', totalCost, duration, `Processed ${processedCount} chapters`);
    await updateDocumentStatus(documentId, 'SUMMARIZED');
  } catch (error) {
    const duration = Math.floor((Date.now() - startTime) / 1000);
    const message = error instanceof Error ? error.message : 'Unknown error';
    await logStep(documentId, 4, 'Generate Summaries', 'FAILED', 0, duration, message);
    throw error;
  }
}

/**
 * Step 5: Deep chapter analysis (insights, actions, philosophy, constraints)
 */
export async function runStep5AnalyzeChapters(documentId: string): Promise<void> {
  const startTime = Date.now();
  await logStep(documentId, 5, 'Analyze Chapters', 'IN_PROGRESS');

  try {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      include: {
        chapters: {
          orderBy: { index: 'asc' },
        },
        paragraphs: {
          orderBy: { paraIndex: 'asc' },
        },
      },
    });

    if (!doc) throw new Error('Document not found');

    console.log(`🚀 Analyzing ${doc.chapters.length} chapters IN PARALLEL...`);

    // Process ALL chapters in parallel for speed
    // Note: We don't include previousChapter context for parallelization, but we could do sequential batches if needed
    const analysisResults = await Promise.all(
      doc.chapters.map(async (chapter, idx) => {
        // Get chapter text
        const chapterParas = doc.paragraphs.filter(
          (p) => p.paraIndex >= chapter.startParaIndex && p.paraIndex <= chapter.endParaIndex
        );
        const chapterText = chapterParas.map((p) => p.text).join('\n\n');

        // Get previous chapter context if available
        const previousChapter = idx > 0 ? doc.chapters[idx - 1] : null;

        // Generate analysis
        const prompt = createChapterAnalysisPrompt(
          chapter.title,
          chapterText,
          previousChapter?.title,
          previousChapter?.summary || undefined
        );

        const response = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.5,
          response_format: { type: 'json_object' },
        });

        const analysisText = response.choices[0].message.content?.trim() || '{}';
        const analysis = JSON.parse(analysisText);

        // Update chapter
        await prisma.chapter.update({
          where: { id: chapter.id },
          data: {
            analysisJson: analysis,
          },
        });

        // Calculate cost
        const cost = estimatePromptCost(
          response.usage?.prompt_tokens || 0,
          response.usage?.completion_tokens || 0
        );

        console.log(`✅ Analyzed chapter ${chapter.index}: ${chapter.title} ($${cost.toFixed(4)})`);
        console.log(`   Insights: ${analysis.insights?.length || 0}, Actions: ${analysis.actions?.length || 0}`);

        return cost;
      })
    );

    const totalCost = analysisResults.reduce((sum, cost) => sum + cost, 0);
    const processedCount = doc.chapters.length;

    const duration = Math.floor((Date.now() - startTime) / 1000);
    await logStep(documentId, 5, 'Analyze Chapters', 'COMPLETED', totalCost, duration, `Analyzed ${processedCount} chapters`);
    await updateDocumentStatus(documentId, 'CHAPTER_ANALYZED');
  } catch (error) {
    const duration = Math.floor((Date.now() - startTime) / 1000);
    const message = error instanceof Error ? error.message : 'Unknown error';
    await logStep(documentId, 5, 'Analyze Chapters', 'FAILED', 0, duration, message);
    throw error;
  }
}

/**
 * Step 6: Extract key concepts from each chapter
 */
export async function runStep6ExtractConcepts(documentId: string): Promise<void> {
  const startTime = Date.now();
  await logStep(documentId, 6, 'Extract Concepts', 'IN_PROGRESS');

  try {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      include: {
        chapters: {
          orderBy: { index: 'asc' },
        },
        paragraphs: {
          orderBy: { paraIndex: 'asc' },
        },
      },
    });

    if (!doc) throw new Error('Document not found');

    console.log(`🚀 Extracting concepts from ${doc.chapters.length} chapters IN PARALLEL...`);

    const allConcepts: { [key: string]: string[] } = {};

    // Process ALL chapters in parallel for speed
    const conceptResults = await Promise.all(
      doc.chapters.map(async (chapter) => {
        // Get chapter text
        const chapterParas = doc.paragraphs.filter(
          (p) => p.paraIndex >= chapter.startParaIndex && p.paraIndex <= chapter.endParaIndex
        );
        const chapterText = chapterParas.map((p) => p.text).join('\n\n');

        // Extract concepts
        const prompt = createConceptExtractionPrompt(chapter.title, chapterText);
        const response = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          response_format: { type: 'json_object' },
        });

        const conceptsText = response.choices[0].message.content?.trim() || '{"concepts":[]}';
        const conceptsData = JSON.parse(conceptsText);

        // Update chapter
        await prisma.chapter.update({
          where: { id: chapter.id },
          data: {
            concepts: conceptsData.concepts,
          },
        });

        // Calculate cost
        const cost = estimatePromptCost(
          response.usage?.prompt_tokens || 0,
          response.usage?.completion_tokens || 0
        );

        console.log(`✅ Extracted concepts from chapter ${chapter.index}: ${chapter.title} ($${cost.toFixed(4)})`);
        console.log(`   Concepts: ${conceptsData.concepts?.length || 0}`);

        return { cost, concepts: conceptsData.concepts || [], chapterIndex: chapter.index };
      })
    );

    // Build concept index from all results
    for (const result of conceptResults) {
      for (const concept of result.concepts) {
        const name = concept.name;
        if (!allConcepts[name]) {
          allConcepts[name] = [];
        }
        allConcepts[name].push(`ch${result.chapterIndex}`);
      }
    }

    const totalCost = conceptResults.reduce((sum, r) => sum + r.cost, 0);
    const processedCount = doc.chapters.length;

    // Save concept index to document
    await prisma.document.update({
      where: { id: documentId },
      data: {
        conceptIndex: allConcepts,
      },
    });

    const duration = Math.floor((Date.now() - startTime) / 1000);
    await logStep(documentId, 6, 'Extract Concepts', 'COMPLETED', totalCost, duration, `Processed ${processedCount} chapters, ${Object.keys(allConcepts).length} unique concepts`);
    await updateDocumentStatus(documentId, 'CONCEPTS_INDEXED');
  } catch (error) {
    const duration = Math.floor((Date.now() - startTime) / 1000);
    const message = error instanceof Error ? error.message : 'Unknown error';
    await logStep(documentId, 6, 'Extract Concepts', 'FAILED', 0, duration, message);
    throw error;
  }
}

/**
 * Step 7: Generate book-level analysis
 */
export async function runStep7AnalyzeBook(documentId: string): Promise<void> {
  const startTime = Date.now();
  await logStep(documentId, 7, 'Analyze Book', 'IN_PROGRESS');

  try {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      include: {
        chapters: {
          orderBy: { index: 'asc' },
        },
      },
    });

    if (!doc) throw new Error('Document not found');

    // Collect all chapter summaries
    const chapterSummaries = doc.chapters.map((ch) => ({
      title: ch.title,
      summary: ch.summary || ch.shortSummary || '',
    }));

    // Generate book analysis
    const prompt = createBookAnalysisPrompt(doc.title, chapterSummaries);
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,
      response_format: { type: 'json_object' },
    });

    const analysisText = response.choices[0].message.content?.trim() || '{}';
    const analysis = JSON.parse(analysisText);

    // Update document
    await prisma.document.update({
      where: { id: documentId },
      data: {
        bookAnalysis: analysis,
      },
    });

    // Estimate cost
    const cost = estimatePromptCost(
      response.usage?.prompt_tokens || 0,
      response.usage?.completion_tokens || 0
    );

    const duration = Math.floor((Date.now() - startTime) / 1000);
    await logStep(documentId, 7, 'Analyze Book', 'COMPLETED', cost, duration, 'Book analysis complete');
    await updateDocumentStatus(documentId, 'BOOK_ANALYZED');

    console.log(`✅ Book analysis complete for: ${doc.title}`);
    console.log(`   Core promise: ${analysis.core_promise}`);
    console.log(`   Best for: ${analysis.best_fit_reader}`);
  } catch (error) {
    const duration = Math.floor((Date.now() - startTime) / 1000);
    const message = error instanceof Error ? error.message : 'Unknown error';
    await logStep(documentId, 7, 'Analyze Book', 'FAILED', 0, duration, message);
    throw error;
  }
}

// =====================================
// CHECKPOINT 3: AUDIO & QA
// =====================================

/**
 * Step 9: Generate audio for all chapters
 */
export async function runStep9GenerateAudio(documentId: string): Promise<void> {
  const startTime = Date.now();
  await logStep(documentId, 9, 'Generate Audio', 'IN_PROGRESS');

  try {
    const doc = await prisma.document.findUnique({
      where: { id: documentId },
      include: {
        chapters: {
          orderBy: { index: 'asc' },
        },
        paragraphs: {
          orderBy: { paraIndex: 'asc' },
        },
      },
    });

    if (!doc) throw new Error('Document not found');

    let totalCost = 0;
    let processedCount = 0;

    for (const chapter of doc.chapters) {
      // Get chapter text
      const chapterParas = doc.paragraphs.filter(
        (p) => p.paraIndex >= chapter.startParaIndex && p.paraIndex <= chapter.endParaIndex
      );
      const chapterText = chapterParas.map((p) => p.text).join('\n\n');

      // Generate audio (uses existing generateAndSaveAudio function)
      const { audioUrl } = await generateAndSaveAudio(
        chapterText,
        documentId,
        chapter.id,
        0 // segmentIndex (always 0 for full chapter)
      );

      console.log(`✅ Generated audio for chapter ${chapter.index}: ${chapter.title}`);
      console.log(`   Audio: ${audioUrl}`);

      // Rough TTS cost estimate: ~$0.015 per 1000 characters
      const cost = (chapterText.length / 1000) * 0.015;
      totalCost += cost;
      processedCount++;
    }

    const duration = Math.floor((Date.now() - startTime) / 1000);
    await logStep(documentId, 9, 'Generate Audio', 'COMPLETED', totalCost, duration, `Generated audio for ${processedCount} chapters`);
    await updateDocumentStatus(documentId, 'AUDIO_GENERATED');
  } catch (error) {
    const duration = Math.floor((Date.now() - startTime) / 1000);
    const message = error instanceof Error ? error.message : 'Unknown error';
    await logStep(documentId, 9, 'Generate Audio', 'FAILED', 0, duration, message);
    throw error;
  }
}

/**
 * Step 10: Mark ready for QA
 * Admin manually tests audio sync and Q&A in the UI
 */
export async function runStep10MarkReadyForQA(documentId: string): Promise<void> {
  await updateDocumentStatus(documentId, 'READY_FOR_QA');
  await logStep(documentId, 10, 'Ready for QA', 'COMPLETED', 0, 0, 'Ready for manual QA testing');
}

/**
 * Final step: Publish book
 */
export async function publishBook(documentId: string): Promise<void> {
  await updateDocumentStatus(documentId, 'PUBLISHED');
  await logStep(documentId, 10, 'Publish', 'COMPLETED', 0, 0, 'Book published');
}

// =====================================
// ORCHESTRATOR: Run specific steps
// =====================================

export async function runIngestionStep(documentId: string, step: number): Promise<void> {
  const stepFunctions: { [key: number]: (id: string) => Promise<void> } = {
    1: runStep1ExtractText,
    2: runStep2DetectChapters,
    3: runStep3ApproveChapters,
    4: runStep4GenerateSummaries,
    5: runStep5AnalyzeChapters,
    6: runStep6ExtractConcepts,
    7: runStep7AnalyzeBook,
    9: runStep9GenerateAudio,
    10: runStep10MarkReadyForQA,
  };

  const fn = stepFunctions[step];
  if (!fn) {
    throw new Error(`Invalid step: ${step}`);
  }

  await fn(documentId);
}

/**
 * Run all steps in sequence (for testing)
 * In production, run steps in phases with manual checkpoints
 */
export async function runFullIngestion(documentId: string): Promise<void> {
  console.log('🚀 Starting full ingestion pipeline...');
  
  // Phase 1: Text & Chapters
  await runStep1ExtractText(documentId);
  await runStep2DetectChapters(documentId);
  console.log('⏸️  CHECKPOINT 1: Review chapters in admin UI, then approve');
  
  // (In production, pause here for manual review)
  // For testing, auto-approve:
  await runStep3ApproveChapters(documentId);
  
  // Phase 2: Summaries & Analysis
  await runStep4GenerateSummaries(documentId);
  await runStep5AnalyzeChapters(documentId);
  await runStep6ExtractConcepts(documentId);
  await runStep7AnalyzeBook(documentId);
  console.log('⏸️  CHECKPOINT 2: Review summaries & analysis in admin UI');
  
  // Phase 3: Audio & QA
  await runStep9GenerateAudio(documentId);
  await runStep10MarkReadyForQA(documentId);
  console.log('⏸️  CHECKPOINT 3: Test audio sync & Q&A in admin UI, then publish');
  
  console.log('✅ Ingestion pipeline complete!');
}

