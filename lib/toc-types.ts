/**
 * TOC Type Detection and Format-Specific Parsing
 * Different books have different TOC structures - detect and handle each optimally
 */

export type TOCFormat = 
  | 'numbered-with-parts'    // Part I → 1. Chapter → 2. Chapter (like Pre-Suasion)
  | 'sections-with-chapters' // Section I: Title → Chapter → Chapter (like 100M Offers)
  | 'simple-numbered'        // Chapter 1 → Chapter 2 → Chapter 3
  | 'simple-titled'          // Introduction → Title 1 → Title 2 → Conclusion
  | 'book-parts'             // Book I → Chapter → Book II → Chapter
  | 'unknown';

export interface TOCAnalysis {
  format: TOCFormat;
  hasNumberedChapters: boolean;
  hasSections: boolean;
  hasParts: boolean;
  sampleStructure: string;
}

/**
 * Analyze TOC structure to determine format
 */
export function analyzeTOCFormat(tocText: string): TOCAnalysis {
  const lower = tocText.toLowerCase();
  
  // Check for various markers
  const hasNumberedChapters = /\b\d+[:\.]\s+[A-Z]/.test(tocText);
  const hasSections = /\bsection\s+[ivxlcdm0-9]+/i.test(tocText);
  const hasParts = /\bpart\s+[ivxlcdm0-9]+/i.test(tocText);
  const hasBookMarkers = /\bbook\s+[ivxlcdm0-9]+/i.test(tocText);
  const hasChapterWord = /\bchapter\s+\d+/i.test(tocText);
  
  // Determine format
  let format: TOCFormat = 'unknown';
  let sampleStructure = '';
  
  if (hasNumberedChapters && hasParts) {
    format = 'numbered-with-parts';
    sampleStructure = 'Part 1 → 1: Chapter Title → 2: Chapter Title';
  } else if (hasParts && !hasNumberedChapters) {
    // Naval's format: PART I → Subsection → Chapters
    format = 'book-parts';  // Treat as book-parts (same structure)
    sampleStructure = 'Part I: Topic → Subsection → Chapter → Chapter';
  } else if (hasSections && !hasNumberedChapters) {
    format = 'sections-with-chapters';
    sampleStructure = 'Section I: Topic → Chapter Title → Chapter Title';
  } else if (hasNumberedChapters && !hasParts && !hasSections) {
    format = 'simple-numbered';
    sampleStructure = '1: Title → 2: Title → 3: Title';
  } else if (hasChapterWord) {
    format = 'simple-numbered';
    sampleStructure = 'Chapter 1: Title → Chapter 2: Title';
  } else if (hasBookMarkers) {
    format = 'book-parts';
    sampleStructure = 'Book I → Chapter → Book II → Chapter';
  } else if (!hasNumberedChapters && !hasSections && !hasParts) {
    format = 'simple-titled';
    sampleStructure = 'Title → Title → Title';
  }
  
  return {
    format,
    hasNumberedChapters,
    hasSections,
    hasParts,
    sampleStructure,
  };
}

/**
 * Get format-specific LLM prompt
 */
export function getFormatSpecificPrompt(analysis: TOCAnalysis): string {
  switch (analysis.format) {
    case 'numbered-with-parts':
      return `**TOC FORMAT DETECTED**: Numbered chapters within parts (e.g., "Part 1" → "1: Chapter Title" → "2: Chapter Title")

CRITICAL: Chapter numbers (1:, 2:, 3:) are TOC-ONLY markers and DO NOT appear in body text!
- TOC: "1: PRE-SUASION: An Introduction"
- Body text: "PRE-SUASION: An Introduction" (NO "1:")

For EACH chapter:
- "fullTitle": Keep the number (e.g., "Part 1 - 1: PRE-SUASION: An Introduction")
- "searchTitle": REMOVE the number prefix! (e.g., "PRE-SUASION: An Introduction")
- "section": Parent part if any (e.g., "Part 1: THE FRONTLOADING OF ATTENTION")
- "type": "intro" | "chapter" | "conclusion"

Skip: "Contents", "Acknowledgments", "Author's Note", "About", "References", "Notes", "Index"`;

    case 'sections-with-chapters':
      return `**TOC FORMAT DETECTED**: Sections with unnumbered chapters (e.g., "Section I: Topic" → "Chapter Title" → "Chapter Title")

Section headers like "Section II: Attraction Offers" are CONTAINERS, not chapters!

For EACH chapter:
- "fullTitle": Include section (e.g., "Section II - Win Your Money Back")
- "searchTitle": Just the chapter name (e.g., "Win Your Money Back")
- "section": Parent section (e.g., "Section II: Attraction Offers") or null
- "type": "intro" | "chapter" | "conclusion"

Skip: "Contents", "Disclaimer", "Copyright", "Acknowledgments", "About the Author"`;

    case 'simple-numbered':
      return `**TOC FORMAT DETECTED**: Simple numbered chapters (e.g., "Chapter 1: Title" → "Chapter 2: Title")

Chapter numbers might or might not appear in body text.

For EACH chapter:
- "fullTitle": Keep format as-is (e.g., "Chapter 3: The Solution")
- "searchTitle": Try both "Chapter 3: The Solution" AND "The Solution" (provide both as variants)
- "section": null (no sections)
- "type": "intro" | "chapter" | "conclusion"

Skip: "Contents", "Preface", "Acknowledgments", "Bibliography", "Index"`;

    case 'simple-titled':
      return `**TOC FORMAT DETECTED**: Simple titled chapters (e.g., "Introduction" → "Methods" → "Results")

No numbers, no sections - just clean titles.

For EACH chapter:
- "fullTitle": Title as-is (e.g., "Introduction")
- "searchTitle": Same as fullTitle (e.g., "Introduction")
- "section": null
- "type": "intro" | "chapter" | "conclusion"

Skip: "Contents", "Acknowledgments", "About the Author", "Index"`;

    case 'book-parts':
      return `**TOC FORMAT DETECTED**: Books with parts/sections (e.g., "Part I" → "Subsection" → "Chapter" → "Chapter")

CRITICAL RULES:
1. "Part X:", "Book X:" are HIGH-LEVEL CONTAINERS (not chapters!)
2. Subsection headers (like "BUILDING WEALTH", "BUILDING JUDGMENT") are MID-LEVEL CONTAINERS (not chapters!)
3. ONLY extract LEAF-LEVEL CONTENT CHAPTERS

Example TOC Structure:
  PART I: WEALTH
    BUILDING WEALTH              ← SUBSECTION HEADER (skip!)
      Understand How Wealth...   ← CHAPTER (extract!)
      Find and Build...          ← CHAPTER (extract!)
    BUILDING JUDGMENT            ← SUBSECTION HEADER (skip!)
      Judgment                   ← CHAPTER (extract!)
      How to Think Clearly       ← CHAPTER (extract!)

For EACH chapter:
- "fullTitle": Include part + subsection (e.g., "Part I - Building Wealth - Understand How Wealth Is Created")
- "searchTitle": ONLY the chapter name (e.g., "Understand How Wealth Is Created")
- "section": Parent subsection (e.g., "Part I - Building Wealth") or parent part if no subsection
- "type": "intro" | "chapter" | "conclusion"

Skip: "Contents", "Foreword", "Acknowledgments", "Appendix", "Index", "Timeline", "Notes"`;

    default:
      return `**TOC FORMAT**: Unknown - extract all content chapters carefully.

For EACH chapter:
- "fullTitle": Complete title
- "searchTitle": Clean chapter name that appears in body text
- "section": Parent container if any, or null
- "type": "intro" | "chapter" | "conclusion"

Skip: "Contents", "Copyright", "Acknowledgments", "About", "Index"`;
  }
}

/**
 * Post-process chapters based on format
 * Removes number prefixes from searchTitle for numbered formats
 */
export function postProcessChapters(
  chapters: Array<{ searchTitle: string; [key: string]: any }>,
  analysis: TOCAnalysis
): Array<{ searchTitle: string; [key: string]: any }> {
  if (analysis.format === 'numbered-with-parts' || analysis.format === 'simple-numbered') {
    // Remove "1:", "2:", "Chapter 1:", etc. from searchTitle
    return chapters.map(ch => ({
      ...ch,
      searchTitle: ch.searchTitle
        .replace(/^\d+[:\.]\s*/, '') // Remove "1: " or "1. "
        .replace(/^Chapter\s+\d+[:\.]\s*/i, '') // Remove "Chapter 1: "
        .trim(),
    }));
  }
  
  return chapters;
}

