import pdf from 'pdf-parse';
import { readFile } from 'fs/promises';
import { openai } from './openai';
import { analyzeTOCFormat, getFormatSpecificPrompt, postProcessChapters } from './toc-types';

export interface PageData {
  page: number;
  text: string;
}

export interface Paragraph {
  index: number;
  page: number;
  text: string;
}

export interface DetectedChapter {
  title: string;
  startParaIndex: number;
  endParaIndex: number;
}

export interface LLMChapter {
  fullTitle: string;      // Complete hierarchical title: "Section II: Attraction Offers - Giveaways"
  searchTitle: string;    // Short title to search for in text: "Giveaways"
  section: string | null; // Parent section: "Section II: Attraction Offers" or null
  type: 'intro' | 'chapter' | 'conclusion'; // Type of content
}

export interface MatterSection {
  title: string;
  pages: string;
}

/**
 * Extract text from PDF - per-page breakdown
 * This allows us to detect TOC and align chapters properly
 */
export async function extractPages(filePath: string): Promise<PageData[]> {
  const dataBuffer = await readFile(filePath);
  const data = await pdf(dataBuffer);
  
  const pages: PageData[] = [];
  
  // Split by form-feed character (page separator in PDF text extraction)
  const pageTexts = data.text.split('\f');
  
  console.log(`PDF has ${data.numpages} pages, split into ${pageTexts.length} sections`);
  
  for (let i = 0; i < pageTexts.length; i++) {
    const text = pageTexts[i].trim();
    if (text.length > 10) { // Only keep pages with substantial text
      pages.push({
        page: i + 1,
        text,
      });
    }
  }
  
  // Fallback: if form-feed split didn't work well, split by paragraphs into logical pages
  if (pages.length < data.numpages * 0.5 && data.text.length > 1000) {
    console.log(`Form-feed split gave only ${pages.length} pages from ${data.numpages}-page PDF`);
    console.log('Creating logical pages by splitting text into ~3000 char chunks');
    
    // Split into chunks of ~3000 chars (about 1-2 pages of text)
    const chunkSize = 3000;
    const chunks = [];
    for (let i = 0; i < data.text.length; i += chunkSize) {
      chunks.push(data.text.substring(i, i + chunkSize));
    }
    return chunks.map((text, idx) => ({ page: idx + 1, text }));
  }
  
  console.log(`Extracted ${pages.length} pages from PDF`);
  return pages;
}

/**
 * Legacy function - extract all text as one blob
 * Kept for backwards compatibility if needed
 */
export async function extractTextFromPDF(filePath: string): Promise<string> {
  const pages = await extractPages(filePath);
  return pages.map(p => p.text).join('\n\n');
}

/**
 * Split pages into paragraphs with page tracking
 * Each paragraph knows which page it came from
 * More aggressive splitting to capture all content
 */
export function splitIntoParagraphs(pages: PageData[]): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  let globalIndex = 0;
  
  for (const page of pages) {
    // Try multiple splitting strategies
    // 1. Split on double newlines first
    let rawParagraphs = page.text.split(/\n\n+/);
    
    // 2. If we got very few paragraphs, try single newline
    if (rawParagraphs.length < 3 && page.text.length > 500) {
      rawParagraphs = page.text.split(/\n+/);
    }
    
    for (const para of rawParagraphs) {
      const cleaned = para.trim().replace(/\s+/g, ' '); // normalize whitespace
      // Keep any paragraph with at least 10 characters to reduce noise
      if (cleaned.length >= 10) {
        paragraphs.push({
          index: globalIndex,
          page: page.page,
          text: cleaned,
        });
        globalIndex++;
      }
    }
  }
  
  console.log(`Split into ${paragraphs.length} paragraphs`);
  
  // Debug: show first few paragraphs
  if (paragraphs.length > 0) {
    console.log(`First paragraph (idx 0): "${paragraphs[0].text.slice(0, 80)}..."`);
    if (paragraphs.length > 4) {
      console.log(`Paragraph 4: "${paragraphs[4].text.slice(0, 80)}..."`);
    }
  }
  
  return paragraphs;
}

/**
 * Detect TOC page(s) in first 15 pages
 * Returns the concatenated text of all TOC pages, or null if not found
 */
export function detectTOC(pages: PageData[]): string | null {
  const firstPages = pages.slice(0, Math.min(15, pages.length));
  let tocStartIndex = -1;
  let tocEndIndex = -1;
  
  // Find where TOC starts
  for (let i = 0; i < firstPages.length; i++) {
    const text = firstPages[i].text;
    const lowerText = text.toLowerCase();
    
    // Look for TOC markers - but be specific to avoid false positives
    // Priority 1: "Table of Contents" (most explicit)
    if (lowerText.includes('table of contents')) {
      tocStartIndex = i;
      console.log(`Found TOC at page ${i} via "Table of Contents"`);
      break;
    }
    
    // Priority 2: "Contents" as a heading (short line, usually all caps or title case)
    // Split by lines and check if any line is JUST "Contents" or "CONTENTS"
    const lines = text.split('\n').map(l => l.trim());
    const hasContentsHeading = lines.some(line => {
      const lower = line.toLowerCase();
      return (
        lower === 'contents' ||
        line === 'CONTENTS' ||
        line === 'Contents' ||
        lower === 'table of contents'
      );
    });
    
    if (hasContentsHeading) {
      tocStartIndex = i;
      console.log(`Found TOC at page ${i} via "Contents" heading`);
      break;
    }
    
    // Priority 3: "Index" only if very early AND looks like a TOC (has page numbers)
    if (lowerText.includes('index') && i <= 5 && text.match(/\d+\s*$/m)) {
      tocStartIndex = i;
      console.log(`Found TOC at page ${i} via "Index"`);
      break;
    }
  }
  
  if (tocStartIndex === -1) {
    console.log('No TOC found in first 15 pages');
    return null;
  }
  
  // Find where TOC ends
  // TOC pages have lots of chapter titles, dots, and page numbers
  // Content pages have longer paragraphs of actual text
  tocEndIndex = tocStartIndex;
  for (let i = tocStartIndex + 1; i < firstPages.length; i++) {
    const text = firstPages[i].text;
    const lowerText = text.toLowerCase();
    
    // Count lines that look like TOC entries (short lines with dots/numbers)
    const lines = text.split('\n').filter(l => l.trim().length > 0);
    const tocLikeLines = lines.filter(l => {
      const trimmed = l.trim();
      // TOC lines: short, contain dots/page numbers, or look like section headers
      return (
        trimmed.length < 100 &&
        (trimmed.match(/\d+\s*$/) || // ends with number
         trimmed.includes('...') || // has dots
         trimmed.match(/^[A-Z]/)) // starts with uppercase
      );
    });
    
    // If less than 30% of lines look like TOC, we've left the TOC
    const tocRatio = lines.length > 0 ? tocLikeLines.length / lines.length : 0;
    
    if (
      tocRatio < 0.3 || // Mostly content, not TOC
      lowerText.includes('foreword') || // Explicit content markers
      lowerText.includes('introduction') ||
      (lowerText.includes('chapter 1') && !lowerText.includes('table')) ||
      (lowerText.includes('part i:') && text.length > 500) // Actual content, not just header
    ) {
      break;
    }
    
    tocEndIndex = i;
  }
  
  // Concatenate all TOC pages
  const tocText = firstPages
    .slice(tocStartIndex, tocEndIndex + 1)
    .map(p => p.text)
    .join('\n\n');
  
  console.log(`Found TOC spanning pages ${firstPages[tocStartIndex].page} to ${firstPages[tocEndIndex].page}`);
  return tocText;
}

/**
 * Use LLM to extract chapters from TOC
 * Returns array of { title, anchor } objects
 */
export async function llmExtractChapters(tocText: string): Promise<LLMChapter[]> {
  const model = process.env.OPENAI_LLM_MODEL || 'gpt-4o-mini';
  
  // PROBLEM: TOC is ONE GIANT PARAGRAPH mixed with other text
  // SOLUTION: Extract TOC portion using generic patterns that work for ANY book
  
  // Strategy 1: Find "Contents" or "Table of Contents" marker
  // Look for it as a standalone line (heading), not embedded in prose
  let contentsIndex = -1;
  
  // Split by lines and find the line that's JUST "Contents" or "Table of Contents"
  const lines = tocText.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim().toLowerCase();
    if (line === 'contents' || line === 'table of contents') {
      // Found it! Calculate character index
      contentsIndex = lines.slice(0, i).join('\n').length;
      console.log(`Found TOC heading at line ${i}: "${lines[i].trim()}"`);
      break;
    }
  }
  
  if (contentsIndex === -1) {
    console.warn('Could not find TOC heading as standalone line');
    // Fallback: look for "Contents" anywhere (but skip if it's clearly copyright text)
    const fallbackIndex = tocText.search(/\bContents\b/i);
    if (fallbackIndex > -1) {
      const before = tocText.substring(Math.max(0, fallbackIndex - 50), fallbackIndex);
      const after = tocText.substring(fallbackIndex, Math.min(tocText.length, fallbackIndex + 100));
      
      // Skip if surrounded by copyright/legal language
      if (before.match(/copyright|trademark|rights|license/i) || 
          after.match(/and all information|copyright|trademark|rights reserved/i)) {
        console.warn('Skipping TOC match in copyright/legal text');
        return [];
      }
      
      contentsIndex = fallbackIndex;
      console.warn('Using fallback TOC detection');
    } else {
      return [];
    }
  }
  
  // Strategy 2: Extract from "Contents" until we hit chapter content
  // Chapter content is usually longer paragraphs (>500 chars)
  // TOC entries are shorter
  let tocEndIndex = tocText.length;
  
  // Look for common end markers:
  // - Long paragraph (likely first chapter content)
  // - Repeated "..." or page numbers
  // - Introduction/Foreword/Preface chapter starting
  const afterContents = tocText.substring(contentsIndex);
  
  // Find where first substantial chapter content starts
  // Look for patterns like:
  // - Multiple sentences with proper punctuation
  // - Paragraph > 500 chars
  // - Common intro chapter names followed by long text
  const chapterContentMatch = afterContents.search(/\n\n.{500,}/);
  if (chapterContentMatch > 0 && chapterContentMatch < 3000) {
    tocEndIndex = contentsIndex + chapterContentMatch;
  } else {
    // Fallback: take first 2000 chars after "Contents"
    tocEndIndex = Math.min(contentsIndex + 2000, tocText.length);
  }
  
  const cleanedTOC = tocText.substring(contentsIndex, tocEndIndex).trim();
  
  if (cleanedTOC.length < 50) {
    console.warn('TOC extraction too short, might be incomplete');
    return [];
  }
  
  console.log(`\n📖 Extracted TOC (${cleanedTOC.length} chars):`);
  console.log(cleanedTOC.substring(0, 800) + '...\n');
  
  // Analyze TOC format
  const analysis = analyzeTOCFormat(cleanedTOC);
  console.log(`🔍 Detected format: ${analysis.format}`);
  console.log(`   Structure: ${analysis.sampleStructure}`);
  console.log(`   Numbered: ${analysis.hasNumberedChapters}, Sections: ${analysis.hasSections}, Parts: ${analysis.hasParts}\n`);
  
  // Get format-specific prompt
  const formatPrompt = getFormatSpecificPrompt(analysis);
  
  const prompt = `Parse this Table of Contents and extract EVERY content chapter.

${formatPrompt}

**EXAMPLES** (adjust based on detected format):

**CONTEXT**: The TOC may be formatted as:
- One continuous paragraph, OR
- Properly structured lines, OR
- Mix of both

**YOUR TASK**:
1. Identify what's a SECTION/PART HEADER (container) vs. ACTUAL CHAPTER (content)
   - "Section X:", "Part Y:", "Book I:" = HEADERS (skip these!)
   - Individual chapter titles = CHAPTERS (extract these!)

2. Skip non-content items:
   - "Contents", "Table of Contents"
   - "Copyright", "Disclaimer", "Dedication"
   - "Acknowledgments", "About the Author"
   - "Index", "Glossary", "Bibliography"

3. Include ALL content chapters:
   - Intro/Preface chapters (before first section)
   - All numbered/titled chapters
   - Conclusion chapters
   - Epilogue, Afterword, etc.

**OUTPUT FORMAT** (JSON):
For EACH chapter, return:
- "fullTitle": Full hierarchical title (e.g., "Part II - Chapter 5: The Solution")
- "searchTitle": ONLY the chapter name as it appears in book body (e.g., "The Solution")
- "section": Parent section/part if any (e.g., "Part II: Growth") or null
- "type": "intro" | "chapter" | "conclusion"

**EXAMPLES**:

TOC with sections:
"Introduction Section I: Basics Chapter 1: Start Here Chapter 2: Foundations Section II: Advanced Chapter 3: Deep Dive Conclusion"

Output:
[
  {"fullTitle": "Introduction", "searchTitle": "Introduction", "section": null, "type": "intro"},
  {"fullTitle": "Section I - Chapter 1: Start Here", "searchTitle": "Start Here", "section": "Section I: Basics", "type": "chapter"},
  {"fullTitle": "Section I - Chapter 2: Foundations", "searchTitle": "Foundations", "section": "Section I: Basics", "type": "chapter"},
  {"fullTitle": "Section II - Chapter 3: Deep Dive", "searchTitle": "Deep Dive", "section": "Section II: Advanced", "type": "chapter"},
  {"fullTitle": "Conclusion", "searchTitle": "Conclusion", "section": null, "type": "conclusion"}
]

TOC without sections (just chapters):
"Chapter 1: Introduction Chapter 2: Methods Chapter 3: Results Conclusion"

Output:
[
  {"fullTitle": "Chapter 1: Introduction", "searchTitle": "Introduction", "section": null, "type": "intro"},
  {"fullTitle": "Chapter 2: Methods", "searchTitle": "Methods", "section": null, "type": "chapter"},
  {"fullTitle": "Chapter 3: Results", "searchTitle": "Results", "section": null, "type": "chapter"},
  {"fullTitle": "Conclusion", "searchTitle": "Conclusion", "section": null, "type": "conclusion"}
]

CORRECT Example (notice "Attraction Offers" and "Upsell Offers" are NOT extracted - they're section headers!):
TOC:
  Start Here
  Section I: What's A Money Model?
    The Four Types of Offers
  Section II: Attraction Offers
    Win Your Money Back
    Giveaways
    Attraction Offers Conclusion
  Section III: Upsell Offers
    The Classic Upsell
    Upsell Offers Conclusion

OUTPUT (29 items - section headers excluded):
[
  { "fullTitle": "Start Here", "searchTitle": "Start Here", "section": null, "type": "intro" },
  { "fullTitle": "Section I - The Four Types of Offers", "searchTitle": "The Four Types of Offers", "section": "Section I: What's A Money Model?", "type": "chapter" },
  { "fullTitle": "Section II - Win Your Money Back", "searchTitle": "Win Your Money Back", "section": "Section II: Attraction Offers", "type": "chapter" },
  { "fullTitle": "Section II - Giveaways", "searchTitle": "Giveaways", "section": "Section II: Attraction Offers", "type": "chapter" },
  { "fullTitle": "Section II - Attraction Offers Conclusion", "searchTitle": "Attraction Offers Conclusion", "section": "Section II: Attraction Offers", "type": "conclusion" },
  { "fullTitle": "Section III - The Classic Upsell", "searchTitle": "The Classic Upsell", "section": "Section III: Upsell Offers", "type": "chapter" },
  { "fullTitle": "Section III - Upsell Offers Conclusion", "searchTitle": "Upsell Offers Conclusion", "section": "Section III: Upsell Offers", "type": "conclusion" }
]

WRONG (don't do this - these extract section headers as chapters):
[
  { "fullTitle": "Section II: Attraction Offers", "searchTitle": "Attraction Offers", "section": null, "type": "chapter" },
  { "fullTitle": "Section III: Upsell Offers", "searchTitle": "Upsell Offers", "section": null, "type": "chapter" }
]

Return ONLY a JSON array with ALL leaf chapters. If you can't parse the TOC, return [].`;

  try {
    const response = await openai.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: 'You are a JSON extractor. Return ONLY valid JSON array, no other text.' },
        { role: 'user', content: `${prompt}\n\nTOC:\n${cleanedTOC}` },
      ],
      temperature: 0.2,
    });
    
    let content = response.choices[0].message.content || '[]';
    
    // Remove markdown code blocks if present
    content = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    
    const parsed = JSON.parse(content);
    
    if (Array.isArray(parsed)) {
      console.log(`LLM extracted ${parsed.length} chapters from TOC`);
      
      // Post-process based on format (removes number prefixes, etc.)
      const processed = postProcessChapters(parsed, analysis);
      console.log(`✅ Post-processed chapters (format: ${analysis.format})`);
      
      return processed;
    }
    
    return [];
  } catch (error) {
    console.error('Failed to extract chapters with LLM:', error);
    return [];
  }
}

/**
 * Align LLM-extracted chapters to actual paragraphs
 * Finds where each chapter actually starts in the text
 */
export function alignChaptersToParagraphs(
  llmChapters: LLMChapter[],
  paragraphs: Paragraph[]
): DetectedChapter[] {
  const aligned: Array<{ title: string; startParaIndex: number; originalIndex: number }> = [];
  
  // Identify TOC paragraphs - they contain lots of numbers and page references
  const isTOCParagraph = (text: string): boolean => {
    const lowerText = text.toLowerCase();
    
    // Direct TOC markers
    if (lowerText.includes('contents') || lowerText.includes('table of contents')) {
      return true;
    }
    
    const lines = text.split('\n');
    const linesWithNumbers = lines.filter(l => /\d+\s*$/.test(l.trim())).length;
    
    // Classic TOC: many lines ending in page numbers
    if (lines.length > 10 && linesWithNumbers / lines.length > 0.5) {
      return true;
    }
    
    // Short-line TOC: lots of short lines (chapter titles) with scattered page numbers
    const shortLines = lines.filter(l => l.trim().length > 0 && l.trim().length < 100).length;
    if (lines.length > 15 && shortLines > 10 && linesWithNumbers > 5) {
      return true;
    }
    
    return false;
  };
  
  // CRITICAL: Find where the actual content starts (after TOC, copyright, dedication, etc.)
  // Look for the first paragraph that's substantial (>500 chars) and NOT part of TOC
  let contentStartIndex = 15; // Default fallback
  for (let i = 10; i < Math.min(100, paragraphs.length); i++) {
    const para = paragraphs[i];
    // Real content: long paragraph (>500 chars) that doesn't look like TOC
    if (para.text.length > 500 && !isTOCParagraph(para.text)) {
      // Also check: next few paragraphs are also substantial
      const next3 = paragraphs.slice(i + 1, i + 4);
      const hasMoreContent = next3.filter(p => p.text.length > 300).length >= 2;
      if (hasMoreContent) {
        contentStartIndex = i;
        console.log(`\n📖 Content starts at paragraph ${i} (skipping TOC/front matter)`);
        break;
      }
    }
  }
  
  // Skip first 10 paragraphs (likely cover, copyright, TOC)
  // Also skip any paragraph that looks like TOC
  const searchParagraphs = paragraphs.filter((p, idx) => 
    idx >= 10 && !isTOCParagraph(p.text)
  );
  
  // All chapters are valid now - LLM prompt is explicit about extracting everything
  const validChapters = llmChapters;
  console.log(`\n📚 Processing ${validChapters.length} chapters from TOC (including intro, content, and conclusion chapters)`);
  
  // DEBUG: Show sample paragraphs to understand content structure
  console.log(`\n🔍 Sample paragraphs for debugging:`);
  for (let i = 10; i < Math.min(20, paragraphs.length); i++) {
    console.log(`  [${i}] ${paragraphs[i].text.substring(0, 100)}...`);
  }
  
  // Track last found index for loose sequential ordering
  let lastFoundIndex = 0;
  
  for (let chapterIdx = 0; chapterIdx < validChapters.length; chapterIdx++) {
    const chapter = validChapters[chapterIdx];
    // Use searchTitle (the short version that appears in text)
    let searchTitleLower = chapter.searchTitle.toLowerCase().trim();

    console.log(`\nSearching for: "${chapter.searchTitle}" (full: "${chapter.fullTitle}", type: ${chapter.type})`);

    // Start from last found, but allow searching earlier if nothing found
    // For intro chapters, start from contentStartIndex (after TOC/front matter)
    // For others, start from last found + 1
    const preferredStartIndex = chapter.type === 'intro' 
      ? contentStartIndex 
      : Math.max(lastFoundIndex + 1, contentStartIndex);
    
    let bestMatch: { index: number; score: number } | null = null;
    
    // Try shorter version if title is very long (might not match exactly)
    const titleVariants = [searchTitleLower];
    if (searchTitleLower.split(' ').length > 5) {
      // Also try first 5 words
      const words = searchTitleLower.split(' ');
      titleVariants.push(words.slice(0, 5).join(' '));
      titleVariants.push(words.slice(0, 4).join(' '));
    }
    
    // First pass: search from preferred start (after last found)
    for (let i = preferredStartIndex; i < paragraphs.length; i++) {
      const para = paragraphs[i];
      const text = para.text.trim();
      const lowerText = text.toLowerCase();
      
      // Must contain one of the search title variants
      const matchedVariant = titleVariants.find(variant => lowerText.includes(variant));
      if (!matchedVariant) continue;
      
      const searchTitleLower = matchedVariant; // Use the variant that matched
      
      // CRITICAL: Skip if this paragraph IS the TOC itself!
      if (isTOCParagraph(text)) {
        console.log(`    ❌ Skipping para ${i} - IS THE TOC!`);
        continue;
      }
      
      // CONFIDENCE SCORING SYSTEM
      let score = 0;
      
      // CRITICAL: Find if title appears as a STANDALONE LINE (heading)
      // Naval's format: chapters are ALL CAPS headings buried ANYWHERE in paragraph
      const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      const titlePos = lowerText.indexOf(searchTitleLower);
      
      // Search ENTIRE paragraph for standalone heading (not just first 10 lines!)
      let titleLineIndex = -1;
      let titleLine = '';
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineLower = line.toLowerCase();
        
        // Check if this line contains the title
        if (lineLower.includes(searchTitleLower)) {
          // Check if this line is LIKELY a heading
          const isShortLine = line.length < 150;
          const isAllCaps = line === line.toUpperCase() && line.length > 3;
          const hasNoEndPunctuation = !line.endsWith('.') && !line.endsWith(',') && !line.endsWith(';');
          const wordCount = line.split(/\s+/).length;
          const isNotTooLong = wordCount <= 15; // Headings are usually short
          
          // Check for Title Case (Each Word Starts With Capital)
          const words = line.split(/\s+/);
          const capitalizedWords = words.filter(w => w.length > 0 && w[0] === w[0].toUpperCase());
          const isTitleCase = capitalizedWords.length >= Math.floor(words.length * 0.7); // 70%+ capitalized
          
          // Headings: short, (all caps OR title case OR no punctuation), not too many words
          if (isShortLine && isNotTooLong && (isAllCaps || isTitleCase || hasNoEndPunctuation)) {
            titleLineIndex = i;
            titleLine = line;
            break; // Take first matching heading
          }
        }
      }
      
      // 1. Check if title found as a standalone heading
      if (titleLineIndex >= 0) {
        // Title found as heading - very likely a chapter!
        score += 90;
        
        // Check if the line is ONLY the title (perfect match!)
        const titleLineLower = titleLine.toLowerCase().replace(/[^a-z\s]/g, '').trim();
        const searchTitleClean = searchTitleLower.replace(/[^a-z\s]/g, '').trim();
        if (titleLineLower === searchTitleClean) {
          score += 50; // Perfect match!
        }
        
        // HUGE bonus for ALL CAPS (Naval's format!)
        if (titleLine === titleLine.toUpperCase() && titleLine.length > 3) {
          score += 30;
        }
        
        // Bonus for short line
        if (titleLine.length < 100) score += 20;
        
        // Slight bonus for being near the top (but don't penalize if buried!)
        if (titleLineIndex <= 5) score += 10;
      } else {
        // Title NOT found as a standalone heading - probably not a chapter
        score -= 40;
      }
      
      // 3. Not mid-sentence
      const charBefore = titlePos > 0 ? text[titlePos - 1] : '\n';
      if (charBefore === '\n' || titlePos === 0 || charBefore === ' ' && text[titlePos - 2] === '.') {
        score += 20;
      }
      
      // 4. Formatting hints
      if (text === text.toUpperCase() && text.length > 2) score += 15;
      const wordCount = text.split(/\s+/).length;
      if (wordCount <= 8) score += 10;
      if (wordCount <= 15) score += 5;
      
      // 5. Followed by SUBSTANTIAL content (not just chapter previews!)
      const nextParas = paragraphs.slice(i + 1, Math.min(i + 5, paragraphs.length));
      const next3Paras = paragraphs.slice(i + 1, Math.min(i + 4, paragraphs.length));
      const contentLength = nextParas.reduce((sum, p) => sum + p.text.length, 0);
      
      // CRITICAL: Detect preview sections (TOC, "coming up next" lists, etc.)
      
      // Detection 1: Multiple short paragraphs mentioning "chapter"
      const previewParaCount = nextParas.filter(p => {
        const lower = p.text.toLowerCase();
        return (lower.includes('chapter') && p.text.length < 300) || lower.match(/^chapter \d+/);
      }).length;
      
      // Detection 2: Next paragraph is ALSO a title match (consecutive chapter titles = TOC/preview!)
      const nextParaIsAnotherChapter = paragraphs[i + 1] && 
        validChapters.some(ch => {
          const nextText = paragraphs[i + 1].text.toLowerCase();
          return nextText.includes(ch.searchTitle.toLowerCase()) && nextText.length < 200;
        });
      
      const isPreviewSection = previewParaCount >= 2 || nextParaIsAnotherChapter;
      
      // Also check: is this followed by REAL content (long paragraphs)?
      const hasSubstantialContent = next3Paras.filter(p => p.text.length > 800).length >= 2;
      
      if (isPreviewSection && !hasSubstantialContent) {
        // This is a preview list, REJECT IT COMPLETELY!
        score = -1000;  // Force rejection
        console.log(`    ⚠️  PREVIEW LIST detected at para ${i} (consecutive chapter titles) - REJECTED!`);
      } else if (hasSubstantialContent) {
        // REAL chapter content - followed by long, detailed paragraphs!
        score += 35;
        console.log(`    ✅ Substantial content detected at para ${i} - STRONG MATCH!`);
      } else {
        // Normal content - reward based on length
        if (contentLength > 1000) score += 20;
        else if (contentLength > 500) score += 10;
        
        // BONUS: If next paragraphs are LONG (>400 chars each), very likely real chapter!
        const avgParaLength = contentLength / nextParas.length;
        if (avgParaLength > 400) score += 15;
      }
      
      // 6. Exact match bonus
      if (lowerText === searchTitleLower || lowerText.replace(/[^a-z\s]/g, '') === searchTitleLower.replace(/[^a-z\s]/g, '')) {
        score += 30;
      }
      
      // 7. Title is most of the paragraph
      const titleRatio = searchTitleLower.length / lowerText.length;
      if (titleRatio > 0.7) score += 15;
      else if (titleRatio > 0.5) score += 10;

      // 8. Conclusion chapters: often short and generic, boost confidence if type is conclusion
      if (chapter.type === 'conclusion' && text.length < 150) {
        score += 20;
      }

      // Track best match
      if (!bestMatch || score > bestMatch.score) {
        bestMatch = { index: i, score };
      }
      
      // If we found a very high confidence match, stop searching
      if (score >= 100) break;
    }
    
    // Second pass: if nothing found, search ENTIRE document (fallback)
    if (!bestMatch || bestMatch.score < 50) {
      // Always search the entire document in fallback - chapter could be anywhere!
      const fallbackStart = 0;
      const fallbackEnd = paragraphs.length;
      
      console.log(`  ↻ Retrying full document search (para 0 to ${fallbackEnd})...`);
      for (let i = fallbackStart; i < fallbackEnd; i++) {
        const para = paragraphs[i];
        const text = para.text.trim();
        const lowerText = text.toLowerCase();

        const matchedVariant = titleVariants.find(variant => lowerText.includes(variant));
        if (!matchedVariant) continue;
        
        const searchTitleLower = matchedVariant;
        
        // Skip TOC paragraphs in fallback search too
        if (isTOCParagraph(text)) {
          continue;
        }
        
                let score = 0;
                
                // Search ENTIRE paragraph for standalone heading
                const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
                const titlePos = lowerText.indexOf(searchTitleLower);
                
                let titleLineIndex = -1;
                let titleLine = '';
                for (let i = 0; i < lines.length; i++) {
                  const line = lines[i];
                  const lineLower = line.toLowerCase();
                  
                  if (lineLower.includes(searchTitleLower)) {
                    const isShortLine = line.length < 150;
                    const isAllCaps = line === line.toUpperCase() && line.length > 3;
                    const hasNoEndPunctuation = !line.endsWith('.') && !line.endsWith(',') && !line.endsWith(';');
                    const wordCount = line.split(/\s+/).length;
                    const isNotTooLong = wordCount <= 15;
                    
                    // Check for Title Case
                    const words = line.split(/\s+/);
                    const capitalizedWords = words.filter(w => w.length > 0 && w[0] === w[0].toUpperCase());
                    const isTitleCase = capitalizedWords.length >= Math.floor(words.length * 0.7);
                    
                    if (isShortLine && isNotTooLong && (isAllCaps || isTitleCase || hasNoEndPunctuation)) {
                      titleLineIndex = i;
                      titleLine = line;
                      break;
                    }
                  }
                }
                
                if (titleLineIndex >= 0) {
                  score += 90;
                  
                  const titleLineLower = titleLine.toLowerCase().replace(/[^a-z\s]/g, '').trim();
                  const searchTitleClean = searchTitleLower.replace(/[^a-z\s]/g, '').trim();
                  if (titleLineLower === searchTitleClean) {
                    score += 50;
                  }
                  
                  if (titleLine === titleLine.toUpperCase() && titleLine.length > 3) {
                    score += 30;
                  }
                  
                  if (titleLine.length < 100) score += 20;
                  if (titleLineIndex <= 5) score += 10;
                } else {
                  score -= 40;
                }
        
        const charBefore = titlePos > 0 ? text[titlePos - 1] : '\n';
        if (charBefore === '\n' || titlePos === 0 || charBefore === ' ' && text[titlePos - 2] === '.') {
          score += 20;
        }
        
        if (text === text.toUpperCase() && text.length > 2) score += 15;
        const wordCount = text.split(/\s+/).length;
        if (wordCount <= 8) score += 10;
        if (wordCount <= 15) score += 5;
        
        // Same preview detection logic for fallback search
        const nextParas = paragraphs.slice(i + 1, Math.min(i + 5, paragraphs.length));
        const next3Paras = paragraphs.slice(i + 1, Math.min(i + 4, paragraphs.length));
        const contentLength = nextParas.reduce((sum, p) => sum + p.text.length, 0);
        
        const previewParaCount = nextParas.filter(p => {
          const lower = p.text.toLowerCase();
          return (lower.includes('chapter') && p.text.length < 300) || lower.match(/^chapter \d+/);
        }).length;
        
        const nextParaIsAnotherChapter = paragraphs[i + 1] && 
          validChapters.some(ch => {
            const nextText = paragraphs[i + 1].text.toLowerCase();
            return nextText.includes(ch.searchTitle.toLowerCase()) && nextText.length < 200;
          });
        
        const isPreviewSection = previewParaCount >= 2 || nextParaIsAnotherChapter;
        const hasSubstantialContent = next3Paras.filter(p => p.text.length > 800).length >= 2;
        
        if (isPreviewSection && !hasSubstantialContent) {
          score = -1000;  // Force rejection
        } else if (hasSubstantialContent) {
          score += 35;
        } else {
          if (contentLength > 1000) score += 20;
          else if (contentLength > 500) score += 10;
          const avgParaLength = contentLength / nextParas.length;
          if (avgParaLength > 400) score += 15;
        }
        
        if (lowerText === searchTitleLower || lowerText.replace(/[^a-z\s]/g, '') === searchTitleLower.replace(/[^a-z\s]/g, '')) {
          score += 30;
        }
        
        const titleRatio = searchTitleLower.length / lowerText.length;
        if (titleRatio > 0.7) score += 15;
        else if (titleRatio > 0.5) score += 10;

        // Conclusion bonus
        if (chapter.type === 'conclusion' && text.length < 150) {
          score += 20;
        }

        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { index: i, score };
          if (score > 10) {
            console.log(`    📍 Fallback found at para ${i} (score: ${score}): "${text.substring(0, 50)}..."`);
          }
        }
        
        if (score >= 100) break;
      }
    }
    
            // Accept matches with confidence >= 50 (lowered from 70)
            if (bestMatch && bestMatch.score >= 50) {
              // For now, just use the matched paragraph as-is
              // The chapter heading acts as a natural visual separator
              // Even if there's previous content before it in the same paragraph
              const adjustedStartIndex = bestMatch.index;
              
              aligned.push({
                title: chapter.fullTitle, // Store the full hierarchical title
                startParaIndex: adjustedStartIndex,
                originalIndex: chapterIdx,  // Track TOC order
              });
              lastFoundIndex = adjustedStartIndex;
      
              const matchedPara = paragraphs.find(p => p.paraIndex === bestMatch.index);
              console.log(`  ✓ Found at paragraph ${adjustedStartIndex} (confidence: ${bestMatch.score.toFixed(0)})`);
              console.log(`    Text: "${matchedPara?.text.slice(0, 80)}..."`);
    } else {
      console.warn(`  ⚠️  Low confidence or not found (best: ${bestMatch?.score.toFixed(0) || 0}) - needs manual review`);
      console.warn(`     This chapter might be a SUB-HEADING within another chapter (not a standalone chapter in the actual book)`);
    }
  }
  
  // CRITICAL: Sort by ORIGINAL TOC ORDER (not by paragraph index!)
  // This ensures chapters appear in the same order as the book's TOC
  aligned.sort((a, b) => a.originalIndex - b.originalIndex);
  
  console.log(`\n📋 Reordered chapters to match TOC sequence`);

  // Compute end indices and ensure minimum chapter size
  const chapters: DetectedChapter[] = [];
  for (let i = 0; i < aligned.length; i++) {
    const current = aligned[i];
    const next = aligned[i + 1];
    const endIndex = next ? next.startParaIndex - 1 : paragraphs.length - 1;

    // Only add chapter if it has at least 1 paragraph
    if (endIndex >= current.startParaIndex) {
      chapters.push({
        title: current.title,
        startParaIndex: current.startParaIndex,
        endParaIndex: endIndex,
      });
    }
  }

  console.log(`\n✅ Successfully aligned ${chapters.length} chapters with high confidence (in TOC order)`);
  return chapters;
}

/**
 * Extract front/back matter from TOC
 * Returns simple { title, pages } objects for display only
 */
export function extractMatterFromTOC(tocText: string): { frontMatter: MatterSection[], backMatter: MatterSection[] } {
  const frontMatter: MatterSection[] = [];
  const backMatter: MatterSection[] = [];
  
  const lines = tocText.split('\n').map(l => l.trim()).filter(l => l.length > 5);
  
  // Front matter keywords - match anywhere in the line, not just at start
  const frontKeywords = /important notes|disclaimer|foreword|preface|acknowledgments?|dedication|eric'?s|about this book|timeline|now,? here is/i;
  
  // Back matter keywords - match anywhere in the line
  const backKeywords = /bonus|about the author|appendix|glossary|index|bibliography|references|recommended reading|naval'?s writing|next on/i;
  
  // Main content markers (when we see these, we're past front matter)
  const mainContentMarkers = /^(part |section |chapter |book )/i;
  
  let inMainContent = false;
  
  for (const line of lines) {
    // Skip empty lines and pure numbers
    if (!line || line.match(/^\d+$/)) continue;
    
    // Check for main content start
    if (mainContentMarkers.test(line)) {
      inMainContent = true;
      continue;
    }
    
    // Extract page numbers if present (e.g., "Foreword 13" or "Foreword.......13")
    const pageMatch = line.match(/^(.+?)\s+(\d+)$/);
    const title = pageMatch ? pageMatch[1].trim() : line;
    const pages = pageMatch ? pageMatch[2] : '';
    
    // Remove dots/spaces used for alignment in TOC
    const cleanTitle = title.replace(/\.{2,}/g, '').trim();
    
    // Categorize - match anywhere in the line, not just at start
    if (!inMainContent && frontKeywords.test(cleanTitle)) {
      frontMatter.push({ title: cleanTitle, pages });
    } else if (backKeywords.test(cleanTitle)) {
      backMatter.push({ title: cleanTitle, pages });
    }
  }
  
  console.log(`📚 Extracted ${frontMatter.length} front matter sections, ${backMatter.length} back matter sections`);
  return { frontMatter, backMatter };
}

/**
 * Main chapter detection function
 * Uses TOC + LLM approach, with fallback to heuristic + single "Document" chapter
 */
export async function detectChapters(
  pages: PageData[],
  paragraphs: Paragraph[]
): Promise<DetectedChapter[]> {
  console.log('Starting TOC-based chapter detection...');
  
  // 1. Try to find TOC
  const tocText = detectTOC(pages);
  
  if (tocText) {
    // 2. Extract chapters with LLM
    const llmChapters = await llmExtractChapters(tocText);
    
    if (llmChapters.length > 0) {
      // 3. Align to paragraphs
      const chapters = alignChaptersToParagraphs(llmChapters, paragraphs);
      
      if (chapters.length > 0) {
        console.log(`Successfully detected ${chapters.length} chapters via TOC`);
        return chapters;
      } else {
        console.warn('TOC found and LLM extracted chapters, but alignment failed. Falling back to heuristic detection...');
      }
    } else {
      console.warn('TOC found but LLM failed to extract chapters. Falling back to heuristic detection...');
    }
  }
  
  // Fallback 1: Try heuristic detection on all paragraphs
  console.log('Attempting heuristic chapter detection...');
  const heuristicChapters = detectChaptersHeuristic(paragraphs);
  if (heuristicChapters.length > 1) {
    console.log(`Successfully detected ${heuristicChapters.length} chapters via heuristic`);
    return heuristicChapters;
  }
  
  // Fallback 2: Single "Document" chapter
  console.log('No chapters detected via TOC or heuristic. Using single "Document" chapter.');
  return [
    {
      title: 'Document',
      startParaIndex: 0,
      endParaIndex: paragraphs.length - 1,
    },
  ];
}

/**
 * Heuristic-based chapter detection
 * Matches chapter patterns like "Chapter N", "N. Title", "ALL CAPS", proper-case titles, etc.
 */
function detectChaptersHeuristic(paragraphs: Paragraph[]): DetectedChapter[] {
  const chapters: DetectedChapter[] = [];
  
  for (let i = 0; i < paragraphs.length; i++) {
    const text = paragraphs[i].text.trim();
    const wordCount = text.split(/\s+/).length;
    const charCount = text.length;
    
    // Skip very short or very long lines
    if (charCount < 3 || charCount > 100) continue;
    
    let isChapterTitle = false;
    
    // 1. Explicit chapter lines
    if (/^chapter\s+\d+/i.test(text) || /^chap\.\s*\d+/i.test(text)) {
      isChapterTitle = true;
    }
    // 2. Numbered headings "N. ..." under 80 chars
    else if (/^\d+\.\s+.+/.test(text) && charCount <= 80) {
      isChapterTitle = true;
    }
    // 3. ALL CAPS lines 3-60 chars with multiple words
    else if (/^[A-Z\s,.'"-]+$/.test(text.replace(/[^\w\s]/g, '')) && charCount >= 3 && charCount <= 60 && wordCount >= 1) {
      isChapterTitle = true;
    }
    // 4. Proper-case title (starts with uppercase, short, looks like a heading)
    else if (
      /^[A-Z]/.test(text) &&  // Starts with uppercase
      !/^[a-z]/.test(text.slice(1, 20)) &&  // Not all lowercase after first char
      wordCount >= 1 && wordCount <= 8 &&  // 1-8 words
      charCount <= 80 &&  // Short enough to be a title
      !text.endsWith('.')  // Not a sentence ending
    ) {
      isChapterTitle = true;
    }
    
    if (isChapterTitle) {
      chapters.push({ title: text, startParaIndex: i, endParaIndex: -1 });
    }
  }
  
  // Compute end indices
  const result: DetectedChapter[] = [];
  for (let i = 0; i < chapters.length; i++) {
    const current = chapters[i];
    const next = chapters[i + 1];
    const endIndex = next ? next.startParaIndex - 1 : paragraphs.length - 1;
    
    result.push({
      title: current.title,
      startParaIndex: current.startParaIndex,
      endParaIndex: endIndex,
    });
  }
  
  console.log(`Heuristic detection found ${result.length} potential chapters`);
  return result;
}

