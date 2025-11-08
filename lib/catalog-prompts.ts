/**
 * AI Prompts for Catalog Ingestion Pipeline
 * Used in Steps 4-7 of the 10-step ingestion process
 */

// =====================================
// STEP 4: Three-Tier Summaries
// =====================================

export const createShortSummaryPrompt = (chapterTitle: string, chapterText: string) => `
You are an expert at distilling complex content into concise summaries.

Chapter: "${chapterTitle}"

Full text:
${chapterText.substring(0, 10000)}

Generate a SHORT SUMMARY (2-3 sentences) that captures the core message of this chapter.
Focus on: what is this chapter about and why does it matter?

Return ONLY the summary text, no preamble.
`;

export const createMediumSummaryPrompt = (chapterTitle: string, chapterText: string) => `
You are an expert at distilling complex content into useful summaries.

Chapter: "${chapterTitle}"

Full text:
${chapterText.substring(0, 15000)}

Generate a MEDIUM SUMMARY (1 paragraph, 4-6 sentences) that:
1. Explains the main point
2. Mentions 2-3 key supporting ideas
3. Captures the author's perspective

Return ONLY the summary text, no preamble.
`;

export const createLongSummaryPrompt = (chapterTitle: string, chapterText: string) => `
You are an expert at distilling complex content into comprehensive summaries.

Chapter: "${chapterTitle}"

Full text:
${chapterText}

Generate a LONG SUMMARY (3-4 paragraphs) that:
1. Opens with the main thesis
2. Explains key arguments with specific details
3. Includes important examples or evidence
4. Closes with the implications or takeaways

Return ONLY the summary text, no preamble.
`;

// =====================================
// STEP 5: Deep Chapter Analysis
// =====================================

export const createChapterAnalysisPrompt = (
  chapterTitle: string,
  chapterText: string,
  previousChapterTitle?: string,
  previousChapterSummary?: string
) => {
  const context = previousChapterTitle
    ? `\n\nPrevious chapter context:\nChapter: "${previousChapterTitle}"\nSummary: ${previousChapterSummary}\n`
    : '';

  return `
You are an expert business book analyst helping founders learn and apply knowledge.

${context}
Current Chapter: "${chapterTitle}"

Full text:
${chapterText}

Analyze this chapter and extract:

1. **Insights** (3-5 key realizations)
   - What are the most important conceptual breakthroughs?
   - What non-obvious patterns or principles are revealed?
   - Format as bullet points starting with a strong verb

2. **Actions** (3-5 specific, actionable steps)
   - What can a reader DO with this knowledge?
   - Be specific: if it mentions a framework, name the steps
   - If it suggests a mindset shift, describe how to practice it
   - Format as bullet points starting with an action verb

3. **Philosophy** (1-2 sentences)
   - What is the core worldview or mental model this chapter promotes?
   - Capture it as a memorable principle or quote

4. **Constraints** (2-4 prerequisites or requirements)
   - What does someone need to HAVE to apply this?
   - Examples: "Requires existing audience", "Needs LinkedIn presence", "Works best with B2B"
   - Be honest about limitations
   - Format as bullet points

Return your response as valid JSON in this exact format:
{
  "insights": ["string", "string", ...],
  "actions": ["string", "string", ...],
  "philosophy": "string",
  "constraints": ["string", "string", ...]
}

Return ONLY the JSON, no markdown code blocks, no preamble, no explanation.
`;
};

// =====================================
// STEP 6: Concept Extraction
// =====================================

export const createConceptExtractionPrompt = (chapterTitle: string, chapterText: string) => `
You are an expert at identifying key concepts in business and self-improvement books.

Chapter: "${chapterTitle}"

Full text:
${chapterText.substring(0, 12000)}

Extract 5-10 key concepts from this chapter.
A "concept" is a named idea, framework, principle, or term that readers should understand.

Examples:
- "Pre-suasion"
- "Privileged moments"
- "The Law of Reciprocity"
- "Growth mindset"
- "Unit economics"

For each concept, provide:
1. The concept name (2-5 words)
2. A one-sentence definition
3. Why it matters (1 sentence)

Return your response as valid JSON in this format:
{
  "concepts": [
    {
      "name": "string",
      "definition": "string",
      "importance": "string"
    },
    ...
  ]
}

Return ONLY the JSON, no markdown code blocks, no preamble.
`;

// =====================================
// STEP 7: Book-Level Analysis
// =====================================

export const createBookAnalysisPrompt = (
  bookTitle: string,
  allChapterSummaries: Array<{ title: string; summary: string }>
) => {
  const summariesText = allChapterSummaries
    .map((ch, i) => `Chapter ${i + 1}: ${ch.title}\n${ch.summary}`)
    .join('\n\n');

  return `
You are an expert at helping founders evaluate books for relevance and applicability.

Book: "${bookTitle}"

Chapter summaries:
${summariesText}

Based on these summaries, analyze the entire book and provide:

1. **Core Promise** (1-2 sentences)
   - What transformation or outcome does this book promise?
   - What will someone be able to do after reading it?

2. **Best-Fit Reader** (1-2 sentences)
   - Who should read this book?
   - Be specific: what stage, situation, or role?

3. **Prerequisites** (3-5 bullet points)
   - What must someone already have or know to benefit?
   - Examples: "Basic understanding of marketing", "Existing product", "Sales experience"

4. **Does NOT Solve** (3-5 bullet points)
   - What problems does this book NOT address?
   - Be honest about what it won't help with
   - Examples: "Won't help with initial product ideas", "Doesn't cover team building"

5. **Main Playbooks** (3-5 titles)
   - What are the key frameworks or systems taught in this book?
   - Give each a short 2-4 word name
   - Examples: "Pre-suasion timing framework", "Cold email outreach system"

Return your response as valid JSON in this format:
{
  "core_promise": "string",
  "best_fit_reader": "string",
  "prerequisites": ["string", "string", ...],
  "does_not_solve": ["string", "string", ...],
  "main_playbooks": ["string", "string", ...]
}

Return ONLY the JSON, no markdown code blocks, no preamble.
`;
};

// =====================================
// HELPER: Cost Estimation
// =====================================

export function estimatePromptCost(inputTokens: number, outputTokens: number, model = 'gpt-4o-mini'): number {
  // gpt-4o-mini: $0.150 per 1M input, $0.600 per 1M output
  const inputCostPer1M = 0.15;
  const outputCostPer1M = 0.60;

  const inputCost = (inputTokens / 1_000_000) * inputCostPer1M;
  const outputCost = (outputTokens / 1_000_000) * outputCostPer1M;

  return inputCost + outputCost;
}

// Rough token estimation (1 token ≈ 4 characters)
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

