import { readFile } from 'fs/promises';

export interface EPUBPageData {
  page: number;
  text: string;
}

/**
 * Extract text from EPUB file
 * EPUB files are ZIP archives containing XML/HTML content
 */
export async function extractEPUBPages(filePath: string): Promise<EPUBPageData[]> {
  const buffer = await readFile(filePath);
  
  const pages: EPUBPageData[] = [];
  let pageNumber = 0;
  
  try {
    // Import JSZip dynamically
    const JSZip = (await import('jszip')).default;
    const zip = new JSZip();
    await zip.loadAsync(buffer);

    const htmlFiles: string[] = [];

    // Collect all HTML/XHTML files in reading order
    zip.forEach((relativePath: string) => {
      if (relativePath.match(/\.(html|xhtml|htm)$/i)) {
        htmlFiles.push(relativePath);
      }
    });

    // Sort to ensure proper order
    htmlFiles.sort();

    // Extract text from each HTML file
    for (const htmlFile of htmlFiles) {
      try {
        const fileData = await zip.file(htmlFile)?.async('string');
        if (!fileData) continue;
        
        const text = extractTextFromHTML(fileData);
        
        if (text.trim().length > 10) {
          pageNumber++;
          pages.push({
            page: pageNumber,
            text: text.trim(),
          });
        }
      } catch (err) {
        console.warn(`Failed to extract ${htmlFile}:`, err);
      }
    }

    console.log(`EPUB extracted ${pages.length} pages`);
    return pages;
  } catch (error) {
    console.error('EPUB extraction error:', error);
    throw new Error('Failed to extract EPUB content');
  }
}

/**
 * Extract plain text from HTML content
 * CRITICAL: Preserves structure by converting headers/paragraphs to line breaks
 */
function extractTextFromHTML(html: string): string {
  // Remove script and style tags
  let text = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  text = text.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
  
  // CRITICAL: Convert block elements to line breaks BEFORE removing tags
  // This preserves document structure!
  text = text.replace(/<\/h[1-6]>/gi, '\n\n'); // Headers get double line break
  text = text.replace(/<h[1-6][^>]*>/gi, '\n\n'); // Before headers too
  text = text.replace(/<\/p>/gi, '\n\n'); // Paragraphs
  text = text.replace(/<p[^>]*>/gi, ''); // Opening p tags
  text = text.replace(/<\/div>/gi, '\n'); // Divs
  text = text.replace(/<br\s*\/?>/gi, '\n'); // Line breaks
  
  // NOW remove remaining tags
  text = text.replace(/<[^>]+>/g, '');
  
  // Decode HTML entities
  text = decodeHTMLEntities(text);
  
  // Clean up excessive whitespace but PRESERVE line breaks!
  text = text.replace(/ +/g, ' '); // Multiple spaces → single space
  text = text.replace(/\n +/g, '\n'); // Remove spaces after newlines
  text = text.replace(/ +\n/g, '\n'); // Remove spaces before newlines
  text = text.replace(/\n\n\n+/g, '\n\n'); // Max 2 consecutive newlines
  
  return text.trim();
}

/**
 * Decode HTML entities
 */
function decodeHTMLEntities(text: string): string {
  const entities: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&nbsp;': ' ',
  };
  
  return text.replace(/&[a-zA-Z0-9#]+;/g, (entity) => entities[entity] || entity);
}

