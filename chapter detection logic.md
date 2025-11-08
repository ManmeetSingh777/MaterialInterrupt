Perfect, let’s freeze it and make it stupidly explicit.

We’ll do it exactly like this every time:

1. **Look at the first 10 pages.**
2. **Find the table-of-contents page inside those 10.**
3. **Ask the LLM to turn that TOC into a clean list of chapters.**
4. **Then we go back to the full text and find where each of those chapters actually starts.**
5. **Then we build the 4-layer brain for each chapter.**
6. **Then the reader can play it.**

I’ll walk it step by step.

---

## 1. Read first 10 pages

Why? Because TOC usually lives there, and we don’t want to send 300 pages to the LLM.

So we extract:

```ts
pages = [
  { page: 1, text: "..." },
  ...
  { page: 10, text: "..." }
]
```

---

## 2. Detect the TOC page

We scan those 10 pages for these words (case-insensitive):

* `table of contents`
* `contents`
* `index`

First page that has one of these → **that’s the TOC page**.

If none of the 10 has it, we still send the first 3–4 pages to the LLM and tell it “try to extract chapter-like headings from this”, but let’s focus on the normal case.

---

## 3. Send the TOC to the LLM → get a list

We send **only** that TOC page to the LLM with a strict prompt:

> “Here is a table of contents from a PDF.
> Return JSON ONLY.
> For each entry, give me:
>
> * `title`: exact title
> * `anchor`: the first 5–12 words that will likely appear at the start of that chapter’s real content (not the TOC line!)
>   Keep the order.”

Example output the LLM returns:

```json
[
  { "title": "Section I: Start Here", "anchor": "You have to sell stuff to make money" },
  { "title": "How I Got Here", "anchor": "I didn’t start with leads" },
  { "title": "The Problem This Book Solves", "anchor": "Most business owners struggle to" },
  { "title": "Section II: Get Understanding", "anchor": "Leads alone aren’t enough" }
]
```

So now we have an ordered list.

But this list is still just **names**. We need to attach them to actual paragraphs.

---

## 4. Map those names to real content

Now we use **our code** (not the LLM) to walk through **all paragraphs** of the PDF and find where each chapter actually starts.

For each chapter from the list:

1. take the `anchor` (e.g. `"You have to sell stuff to make money"`)
2. go through the paragraphs in order
3. find the first paragraph that **contains** or **starts with** that anchor (case-insensitive, trim punctuation)
4. when we find it → that paragraph index = `startParaIndex` for that chapter

Then we do this for every chapter in the list.

For the **end** of a chapter:

* chapter 1 ends at (`chapter 2 startParaIndex` - 1)
* chapter 2 ends at (`chapter 3 startParaIndex` - 1)
* last chapter ends at last paragraph

So now every chapter has:

```ts
{
  id: "ch_1",
  title: "Section I: Start Here",
  startParaIndex: 13,
  endParaIndex: 47
}
```

Now we actually know “where the content is.”

This is the part you were asking: “now what happens?” → **this happens**: we anchor the names to real paragraphs.

---

## 5. Assign paragraphs to chapters

Now that we have ranges, we just loop:

```ts
for each chapter:
  for i = startParaIndex .. endParaIndex:
    paragraphs[i].chapterId = chapter.id
```

So later when frontend says “give me paragraphs for this chapter” it actually gets real content.

---

## 6. Now do the 4-layer thing per chapter

For every chapter we just created:

1. **raw text**: join all paragraphs in `start..end`
2. **summary**: send to LLM → “summarize in 200–250 words”
3. **concepts**: send to LLM → “give 5–10 key terms as JSON array”
4. **index**: store in the document a map like
   `{ "lead magnets": ["ch_1", "ch_2"], "warm outreach": ["ch_3"] }`

So later when user asks “compare section 1 and 3” we already have short versions.

---

## 7. Then reading out loud

Now the TTS can just:

* look at current chapter
* take its paragraphs (we already know the range)
* chunk into 1600-char segments
* read
* highlight

Because the chapter boundaries are now real, not guessed.

---

## Summary in one breath

* read 10 pages
* find TOC (contents/index)
* LLM → ordered list of chapter names + tiny anchor text
* code → find those anchors in real paragraphs → get start/end
* assign paragraphs to chapters
* build 4-layer brain
* then read

That solves “our logic isn’t working” because we stop guessing chapter names from the body — we make the LLM read the TOC, then we match to the body ourselves.


Perfect — let’s take the hood off and walk through it like an engineer, not a poet.

We want this:

1. User uploads PDF.
2. Backend figures out “what are the chapters?” from the PDF itself (not from our crappy regex).
3. Backend finds where those chapters actually start in the real text.
4. Backend saves it in DB.
5. Then we do our 4-layer thing for each chapter.
6. Then the reader can TTS it cleanly.

I’ll break it into modules with exact data structures and function signatures you can hand to Cursor.

---

## High-level pipeline

```txt
upload -> save pdf -> ingestDocument(docId)
ingestDocument:
  1. extractPages(docId)              // PDF -> per-page text
  2. detectTOC(pages[0..9])           // find ToC page in first 10 pages
  3. chapters = llmExtractChapters(tocText or firstPagesText)
  4. paragraphs = splitIntoParagraphs(allPagesText)
  5. chapterRanges = alignChaptersToParagraphs(chapters, paragraphs)
  6. saveDocumentStructure(docId, paragraphs, chapterRanges)
  7. buildChapterBrains(docId, chapterRanges, paragraphs)
```

Now let’s zoom into each part.

---

## 1. `extractPages(docId)`

**Goal:** get text per page, not one huge blob. We need page boundaries to align ToC items.

**Signature:**

```ts
async function extractPages(pdfPath: string): Promise<Array<{page: number, text: string}>> {}
```

**Implementation idea (Node):**

* read the file from disk (`fs.readFileSync(...)`)
* use `pdf-parse` — it gives you full text but not per-page cleanly by default
* option A (simple): call `pdfParse(buffer, { pagerender: ... })` and collect per-page
* option B: split on `\f` if your PDF extractor outputs form-feed per page

**Output example:**

```ts
[
  { page: 1, text: "100M LEADS\nby Alex Hormozi\n..." },
  { page: 2, text: "Table of Contents\nSection I: Start Here\n..." },
  { page: 3, text: "Section I: Start Here\nYou have to sell stuff..." },
  ...
]
```

We store this array in memory for ingestion; we don’t have to store every page in DB.

---

## 2. `detectTOC(pages)`

**Goal:** find which of the first 10 pages is the table of contents.

**Signature:**

```ts
function detectTOC(pages: Array<{page: number, text: string}>): string | null
```

Return: the raw text of that page, or `null` if none.

**Logic:**

* look at pages 1–10
* lower-case text
* if text includes `"table of contents"` OR `"contents"` OR `"index"` → return this page’s text
* else → return `null`

This is dumb but reliable.

---

## 3. `llmExtractChapters(...)`

Now we ask the LLM to read the TOC and give us a clean list.

**Signature:**

```ts
async function llmExtractChapters(tocText: string): Promise<Array<{ title: string, anchor: string }>>
```

**Prompt (write it like this):**

> You are given the Table of Contents of a PDF book.
> Extract the top-level items in reading order.
> For each item, return:
>
> * "title": the exact title as shown
> * "anchor": the first 5-12 words that are likely to appear at the actual start of that chapter's content (not the page number).
>   Return ONLY JSON array. Example:
>
> ```json
> [
>   { "title": "Section I: Start Here", "anchor": "You have to sell stuff to make money" },
>   { "title": "How I Got Here", "anchor": "I didn't start with leads I started" }
> ]
> ```

So LLM’s job is: **list + tiny text anchor**.

If `detectTOC(...)` returned `null`, then instead of TOC we pass the **first 3–4 pages joined** and say:

> “This might not be a TOC. If you can't see a clear list, return an empty array.”

So the function always returns an array — it might be empty.

---

## 4. `splitIntoParagraphs(allPages)`

We also need the actual content as paragraphs to match against.

**Signature:**

```ts
function splitIntoParagraphs(pages: Array<{page: number, text: string}>): Array<{ index: number, page: number, text: string }>
```

**Logic:**

1. join all pages into one array of lines
2. group lines into paragraphs by blank lines
3. each paragraph gets:

   * `index` (0,1,2,…)
   * `page` (original page number)
   * `text` (trimmed)

Example output:

```ts
[
  { index: 0, page: 1, text: "100M LEADS" },
  { index: 1, page: 2, text: "Table of Contents ..." },
  { index: 12, page: 5, text: "You have to sell stuff to make money." },
  ...
]
```

This is what goes into the DB as `Paragraph` rows.

---

## 5. `alignChaptersToParagraphs(chapters, paragraphs)`

This is the key step. We have:

* LLM output: `[{ title, anchor }, ... ]`
* actual text: `paragraphs[...]`

We now find: for each chapter, which paragraph starts it.

**Signature:**

```ts
function alignChaptersToParagraphs(
  chapters: Array<{ title: string, anchor: string }>,
  paragraphs: Array<{ index: number, text: string }>
): Array<{ title: string, startParaIndex: number, endParaIndex: number }>
```

**Algorithm:**

For each chapter `chapters[i]`:

1. normalize anchor:

   ```ts
   const anchor = chap.anchor.toLowerCase().slice(0, 120);
   ```
2. scan paragraphs in order:

   ```ts
   let foundIndex = -1;
   for (const p of paragraphs) {
     const pt = p.text.toLowerCase();
     if (pt.includes(anchor) || pt.startsWith(anchor.slice(0, 30))) {
       foundIndex = p.index;
       break;
     }
     // fallback: match title if anchor not found
     const title = chap.title.toLowerCase();
     if (pt.includes(title) && title.length > 5) {
       foundIndex = p.index;
       break;
     }
   }
   ```
3. if still not found → skip this chapter

This gives us an array of `{ title, startParaIndex }`.

Then we compute the ends:

```ts
const aligned = [];
for (let i = 0; i < foundChapters.length; i++) {
  const current = foundChapters[i];
  const next = foundChapters[i + 1];
  aligned.push({
    title: current.title,
    startParaIndex: current.startParaIndex,
    endParaIndex: next ? next.startParaIndex - 1 : paragraphs[paragraphs.length - 1].index
  });
}
```

Now we have real ranges.

---

## 6. Save to DB

Now we can persist:

* `Document` (already exists)
* for each paragraph:

  ```ts
  await prisma.paragraph.create({
    data: {
      documentId: docId,
      paraIndex: p.index,
      text: p.text,
      // we'll fill chapterId in a moment
    }
  })
  ```
* for each aligned chapter:

  ```ts
  const ch = await prisma.chapter.create({
    data: {
      documentId: docId,
      title: chapter.title,
      index: i,
      startParaIndex: chapter.startParaIndex,
      endParaIndex: chapter.endParaIndex
    }
  })
  // then stamp paragraphs in that range
  await prisma.paragraph.updateMany({
    where: {
      documentId: docId,
      paraIndex: {
        gte: chapter.startParaIndex,
        lte: chapter.endParaIndex
      }
    },
    data: { chapterId: ch.id }
  });
  ```

Notice: **we’re updating paragraphs based on index range**, not hoping some earlier logic filled `chapterId`.

---

## 7. Build the 4 layers

Now that we have real chapters with real ranges, we can do what we originally wanted.

**Per chapter:**

```ts
async function buildChapterBrain(docId: string, chapter: Chapter) {
  // 1. get paragraphs in range
  const paras = await prisma.paragraph.findMany({
    where: {
      documentId: docId,
      paraIndex: {
        gte: chapter.startParaIndex,
        lte: chapter.endParaIndex
      }
    },
    orderBy: { paraIndex: 'asc' }
  });

  const fullText = paras.map(p => p.text).join('\n');

  // 2. summary
  const summary = await openai.chat.completions.create({
    model: process.env.OPENAI_LLM_MODEL ?? "gpt-4o-mini",
    messages: [
      { role: "system", content: "Summarize this chapter in 200-250 words..." },
      { role: "user", content: fullText.slice(0, 16000) } // cap for safety
    ]
  });

  // 3. concepts
  const concepts = await openai.chat.completions.create({
    model: process.env.OPENAI_LLM_MODEL ?? "gpt-4o-mini",
    messages: [
      { role: "system", content: "Extract 5-10 key terms as JSON array of strings." },
      { role: "user", content: fullText.slice(0, 16000) }
    ]
  });

  // 4. save to chapter
  await prisma.chapter.update({
    where: { id: chapter.id },
    data: {
      summary: summary.choices[0].message.content,
      concepts: JSON.parse(concepts.choices[0].message.content)
    }
  });
}
```

**Document-level concept index** = just walk all chapters and build a reverse map:

```ts
const chapters = await prisma.chapter.findMany({ where: { documentId: docId } });
const conceptIndex: Record<string, string[]> = {};
for (const ch of chapters) {
  const conceptArr = (ch.concepts ?? []) as string[];
  for (const c of conceptArr) {
    const key = c.toLowerCase();
    if (!conceptIndex[key]) conceptIndex[key] = [];
    conceptIndex[key].push(ch.id);
  }
}
await prisma.document.update({
  where: { id: docId },
  data: { conceptIndex }
});
```

Now your `/api/ask` can say:

* user said “lead magnets” → look up `"lead magnets"` in `conceptIndex` → get chapters → pull their summaries → answer.

---

## 8. Edge cases

What if:

1. **No TOC and LLM returns empty list?**
   → create one chapter `"Document"` from para 0 → last para.
   → still run summary/concepts on that.

2. **LLM gives a chapter we can’t find in text?**
   → skip it. Don’t crash.

3. **The anchor is slightly different in body (“You’ve got to sell stuff…” vs “You have to sell stuff…”):**
   → add small fuzzy match: compare only first 4 words, lowercased, remove apostrophes.

4. **First 10 pages didn’t have TOC but page 11 did:**
   → in future we can extend to first 15 pages — but start with 10.

---

## 9. Where to schedule this

All of this runs in `ingestDocument(docId)` right after upload.

User uploads → we respond fast (“doc created”) → ingestion runs → when reader loads `/documents/{id}` it will either:

* find chapters and show them
* or see “Document” and show linear

We don’t do this in the request that handles file upload if it’s too slow — we can `void ingestDocument(...)` and let it run async.

---

That’s the full technical story: extract pages → detect TOC → LLM → align → save → 4-layer. No more guessing from random headings.
