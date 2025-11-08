'use client';

import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface Chapter {
  id: string;
  title: string;
  index: number;
  startParaIndex: number;
  endParaIndex: number;
  shortSummary: string | null;
  summary: string | null;
  longSummary: string | null;
  analysisJson: any;
  concepts: any;
}

interface ProcessingLog {
  step: number;
  stepName: string;
  status: string;
  cost: number | null;
  duration: number | null;
  message: string | null;
  createdAt: string;
}

interface Document {
  id: string;
  title: string;
  status: string;
  bookSummary: string | null;
  bookAnalysis: any;
  conceptIndex: any;
  frontMatter: Array<{ title: string; pages: string }> | null;
  backMatter: Array<{ title: string; pages: string }> | null;
  totalCost: number;
  totalDuration: number;
}

export default function ProcessBookPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const [doc, setDoc] = useState<Document | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [paragraphs, setParagraphs] = useState<Array<{ paraIndex: number; text: string }>>([]);
  const [logs, setLogs] = useState<ProcessingLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [expandedChapter, setExpandedChapter] = useState<string | null>(null);
  const [expandedMatter, setExpandedMatter] = useState<string | null>(null);

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 3000); // Poll every 3s
    return () => clearInterval(interval);
  }, []);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`/api/admin/catalog/${resolvedParams.id}/status`);
      if (res.ok) {
        const data = await res.json();
        setDoc(data.document);
        setChapters(data.chapters || []);
        setParagraphs(data.paragraphs || []);
        setLogs(data.logs || []);
      }
    } catch (error) {
      console.error('Error fetching status:', error);
    } finally {
      setLoading(false);
    }
  };

  const runStep = async (step: number) => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/admin/catalog/${resolvedParams.id}/process-step`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error);
      }
      await fetchStatus();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to run step');
    } finally {
      setProcessing(false);
    }
  };

  const approveChapters = async () => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/admin/catalog/${resolvedParams.id}/approve-chapters`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chapters }),
      });
      if (!res.ok) throw new Error('Failed to approve');
      await fetchStatus();
      
      // Run Steps 4-7 in sequence (auto-pipeline)
      console.log('🚀 Starting automated pipeline (Steps 4-7)...');
      await runStep(4); // Generate Summaries
      await runStep(5); // Chapter Analysis
      await runStep(6); // Extract Concepts
      await runStep(7); // Book Analysis
      console.log('✅ Automated pipeline complete!');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to approve');
    } finally {
      setProcessing(false);
    }
  };

  const continueToAudio = async () => {
    await runStep(9);
  };

  const publishBook = async () => {
    setProcessing(true);
    try {
      const res = await fetch(`/api/admin/catalog/${resolvedParams.id}/publish`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to publish');
      await fetchStatus();
      alert('✅ Book published!');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to publish');
    } finally {
      setProcessing(false);
    }
  };

  const getChapterText = (chapter: Chapter): string => {
    const chapterParas = paragraphs.filter(
      (p) => p.paraIndex >= chapter.startParaIndex && p.paraIndex <= chapter.endParaIndex
    );
    
    let fullText = chapterParas.map((p) => p.text).join('\n\n');
    
    // CRITICAL FIX: If the first paragraph contains previous chapter content,
    // trim everything BEFORE the chapter heading
    if (chapterParas.length > 0) {
      const firstPara = chapterParas[0].text;
      
      // Extract the actual chapter name from the fullTitle
      // e.g., "Part I - Building Wealth - Play Long-Term Games" → "Play Long-Term Games"
      const titleParts = chapter.title.split(' - ');
      const actualChapterName = titleParts[titleParts.length - 1]; // Last part is the chapter name
      
      // Find where the chapter heading appears in the first paragraph
      const headingIndex = firstPara.toLowerCase().indexOf(actualChapterName.toLowerCase());
      
      if (headingIndex > 50) {
        // If the heading appears after 50 chars, there's previous content before it
        // Trim the first paragraph to start from the heading
        const lines = firstPara.split('\n');
        let trimmedFirstPara = firstPara;
        
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].toLowerCase().includes(actualChapterName.toLowerCase())) {
            // Found the line with the heading - keep from here onwards
            trimmedFirstPara = lines.slice(i).join('\n');
            break;
          }
        }
        
        // Rebuild fullText with trimmed first paragraph
        const restParas = chapterParas.slice(1).map((p) => p.text);
        fullText = [trimmedFirstPara, ...restParas].join('\n\n');
      }
    }
    
    return fullText;
  };

  const getChapterPreview = (chapter: Chapter): string => {
    const fullText = getChapterText(chapter);
    return fullText.length > 500 ? fullText.substring(0, 500) + '...' : fullText;
  };

  // Get content for front/back matter (search for heading in paragraphs)
  const getMatterContent = (title: string, pageNumber?: string): string => {
    // Clean up title for matching (keep more structure)
    const cleanTitle = title
      .replace(/\(.*?\)/g, '') // Remove parentheses content
      .trim();
    
    // Create variations to search for
    const searchVariants = [
      cleanTitle.toUpperCase(), // "ERIC'S NOTE"
      cleanTitle.toLowerCase(), // "eric's note"
      cleanTitle, // Original case
      cleanTitle.replace(/[^\w\s]/g, '').toLowerCase(), // "erics note"
    ];
    
    // Search ALL paragraphs and collect all lines
    const allLines: Array<{ text: string; paraIdx: number }> = [];
    
    paragraphs.forEach((para, paraIdx) => {
      // Skip TOC paragraphs
      const hasManyNumbers = (para.text.match(/\d+/g) || []).length > 5;
      const hasManyDots = (para.text.match(/\.{2,}/g) || []).length > 3;
      if (hasManyNumbers || hasManyDots) return;
      
      const lines = para.text.split('\n');
      lines.forEach((line) => {
        allLines.push({ text: line.trim(), paraIdx });
      });
    });
    
    // Find the heading in all lines
    let startIdx = -1;
    let endIdx = -1;
    
    for (let i = 0; i < allLines.length; i++) {
      const line = allLines[i].text;
      
      // Check if this line matches the title
      const isMatch = searchVariants.some(variant => {
        const lineLower = line.toLowerCase().replace(/[^\w\s]/g, '');
        const variantLower = variant.toLowerCase().replace(/[^\w\s]/g, '');
        return lineLower === variantLower || (lineLower.includes(variantLower) && line.length < 150);
      });
      
      if (isMatch && line.length > 5 && line.length < 150) {
        startIdx = i;
        
        // Find the next heading (ALL CAPS, short, no ending punctuation)
        for (let j = i + 1; j < allLines.length; j++) {
          const nextLine = allLines[j].text;
          
          if (nextLine.length === 0) continue; // Skip empty lines
          
          const isAllCaps = nextLine === nextLine.toUpperCase() && nextLine.match(/[A-Z]/) !== null;
          const isShort = nextLine.length > 10 && nextLine.length < 150;
          const hasNoEndPunct = !nextLine.endsWith('.') && !nextLine.endsWith(',') && !nextLine.endsWith(';');
          const wordCount = nextLine.split(/\s+/).length;
          const isHeadingLength = wordCount >= 2 && wordCount <= 25;
          
          // If this looks like a heading AND we have at least some content
          if (isAllCaps && isShort && hasNoEndPunct && isHeadingLength && j > i + 2) {
            endIdx = j;
            break;
          }
        }
        
        // If no next heading, take the next 80 lines or end
        if (endIdx === -1) {
          endIdx = Math.min(i + 80, allLines.length);
        }
        
        break;
      }
    }
    
    if (startIdx === -1) {
      if (pageNumber) {
        return `Content for "${title}" (Page ${pageNumber}) not found in extracted text. This may be in images/graphics or formatted differently.`;
      }
      return 'Content not found in extracted text';
    }
    
    // Extract lines from start to end
    const extractedLines = allLines.slice(startIdx, endIdx).map(l => l.text);
    const extracted = extractedLines.join('\n').trim();
    
    return extracted.length > 50 ? extracted : `Content found but appears to be very short:\n\n${extracted}`;
  };

  // Group chapters by section for hierarchical display (if applicable)
  const groupChaptersBySection = () => {
    const grouped: { [section: string]: Chapter[] } = {};
    let hasAnySections = false;
    
    chapters.forEach((ch) => {
      // Extract section from fullTitle (e.g., "Section II - Win Your Money Back" → "Section II")
      // Works for: "Section X", "Part X", "Book X", "Chapter X" (numbered)
      let sectionKey = 'Chapters'; // Default group name
      
      if (ch.title.includes(' - ')) {
        const parts = ch.title.split(' - ');
        // Check if first part is a section/part marker
        if (parts[0].match(/^(Section|Part|Book)\s+[IVXLCDM0-9]+/i)) {
          sectionKey = parts[0].trim();
          hasAnySections = true;
        } else if (parts[0].match(/^Chapter\s+\d+/i)) {
          // Numbered chapters without sections - group all together
          sectionKey = 'Chapters';
        }
      } else if (ch.title.match(/^(Section|Part|Book)\s+[IVXLCDM0-9]+:/i)) {
        // Standalone section marker (shouldn't happen, but handle it)
        sectionKey = ch.title.split(':')[0] || ch.title;
        hasAnySections = true;
      } else if (ch.title.match(/^(Introduction|Preface|Foreword|Prologue)/i)) {
        sectionKey = 'Introduction';
      } else if (ch.title.match(/^(Conclusion|Epilogue|Afterword|Final)/i)) {
        sectionKey = 'Conclusion';
      }
      
      if (!grouped[sectionKey]) {
        grouped[sectionKey] = [];
      }
      grouped[sectionKey].push(ch);
    });
    
    // If no sections found, just put everything under "Chapters"
    if (!hasAnySections && Object.keys(grouped).length === 1) {
      return { 'All Chapters': chapters };
    }
    
    return grouped;
  };

  const groupedChapters = groupChaptersBySection();
  const hasMultipleGroups = Object.keys(groupedChapters).length > 1;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!doc) {
    return <div>Document not found</div>;
  }

  const getStepStatus = (step: number): 'completed' | 'in_progress' | 'pending' | 'failed' => {
    const log = logs.find((l) => l.step === step);
    if (!log) return 'pending';
    if (log.status === 'IN_PROGRESS') return 'in_progress';
    if (log.status === 'FAILED') return 'failed';
    return 'completed';
  };

  const stepNames = [
    '',
    'Extract Text',
    'Detect Chapters',
    'Approve Chapters',
    'Generate Summaries',
    'Chapter Analysis',
    'Extract Concepts',
    'Book Analysis',
    '',
    'Generate Audio',
    'Final QA',
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <button
          onClick={() => router.push('/admin/catalog')}
          className="text-sm text-gray-600 hover:text-gray-900 mb-4 flex items-center gap-2"
        >
          ← Back to Catalog
        </button>
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">{doc.title}</h2>
            <div className="mt-2 flex items-center gap-4">
              <span className="text-sm text-gray-500">Status: {doc.status.replace(/_/g, ' ')}</span>
              <span className="text-sm text-gray-500">Cost: ${doc.totalCost.toFixed(2)}</span>
              <span className="text-sm text-gray-500">
                Time: {Math.floor(doc.totalDuration / 60)}m {doc.totalDuration % 60}s
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Pipeline */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Progress Pipeline</h3>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5, 6, 7, 9, 10].map((step) => {
            const status = getStepStatus(step);
            const log = logs.find((l) => l.step === step);
            const icon =
              status === 'completed'
                ? '✅'
                : status === 'in_progress'
                ? '⏳'
                : status === 'failed'
                ? '❌'
                : '⏸️';

            return (
              <div key={step} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-lg">{icon}</span>
                  <div>
                    <span className="font-medium text-gray-900">
                      Step {step}: {stepNames[step]}
                    </span>
                    {log && log.message && (
                      <span className="ml-2 text-sm text-gray-500">({log.message})</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {log && log.cost && (
                    <span className="text-sm text-gray-500">${log.cost.toFixed(3)}</span>
                  )}
                  {log && log.duration && (
                    <span className="text-sm text-gray-500">{log.duration}s</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex items-center gap-3">
          {doc.status === 'UPLOADED' && (
            <button
              onClick={() => {
                runStep(1).then(() => runStep(2));
              }}
              disabled={processing}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {processing ? 'Processing...' : 'Start Processing'}
            </button>
          )}
          {doc.status === 'CHAPTERS_DETECTED' && (
            <button
              onClick={approveChapters}
              disabled={processing}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {processing ? 'Processing...' : 'Approve Chapters & Continue'}
            </button>
          )}
          {doc.status === 'BOOK_ANALYZED' && (
            <button
              onClick={continueToAudio}
              disabled={processing}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {processing ? 'Generating...' : 'Generate Audio'}
            </button>
          )}
          {doc.status === 'READY_FOR_QA' && (
            <button
              onClick={publishBook}
              disabled={processing}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {processing ? 'Publishing...' : '✅ Publish Book'}
            </button>
          )}
        </div>
      </div>

      {/* Front Matter */}
      {doc?.frontMatter && doc.frontMatter.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            📖 Front Matter ({doc.frontMatter.length})
          </h3>
          <div className="space-y-3">
            {doc.frontMatter.map((item, idx) => {
              const matterId = `front-${idx}`;
              const content = getMatterContent(item.title, item.pages);
              const isExpanded = expandedMatter === matterId;
              
              return (
                <div key={idx} className="border border-gray-200 rounded-lg">
                  <button
                    onClick={() => setExpandedMatter(isExpanded ? null : matterId)}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
                  >
                    <div className="text-left">
                      <div className="font-medium text-gray-900">{item.title}</div>
                      {item.pages && <div className="text-xs text-gray-400 mt-1">Page {item.pages}</div>}
                    </div>
                    <svg
                      className={`w-5 h-5 text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  
                  {isExpanded && (
                    <div className="p-4 border-t border-gray-200 bg-gray-50">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Content Preview</h4>
                      <div className="text-sm text-gray-600 whitespace-pre-wrap max-h-96 overflow-y-auto">
                        {content}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-gray-500 mt-3">
            ℹ️ Audio will be generated for front matter, but no summaries or analysis
          </p>
        </div>
      )}

      {/* Chapters */}
      {chapters.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Chapters ({chapters.length}){hasMultipleGroups && ' - Organized by Section'}
          </h3>
          <div className={hasMultipleGroups ? "space-y-6" : "space-y-3"}>
            {Object.entries(groupedChapters).map(([sectionName, sectionChapters]) => (
              <div key={sectionName} className={hasMultipleGroups ? "border-l-4 border-blue-500 pl-4" : ""}>
                {hasMultipleGroups && (
                  <h4 className="text-md font-semibold text-gray-800 mb-3">
                    {sectionName} ({sectionChapters.length} chapters)
                  </h4>
                )}
                <div className="space-y-3">
                  {sectionChapters.map((ch) => (
              <div key={ch.id} className="border border-gray-200 rounded-lg">
                <button
                  onClick={() => setExpandedChapter(expandedChapter === ch.id ? null : ch.id)}
                  className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
                >
                  <div className="text-left">
                    <div className="font-medium text-gray-900">
                      Chapter {ch.index}: {ch.title}
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      Paragraphs {ch.startParaIndex}-{ch.endParaIndex} • {getChapterText(ch).length} chars
                    </div>
                    {ch.shortSummary ? (
                      <div className="text-sm text-gray-500 mt-1 line-clamp-1">
                        {ch.shortSummary}
                      </div>
                    ) : (
                      <div className="text-sm text-gray-500 mt-1 line-clamp-2">
                        {getChapterPreview(ch)}
                      </div>
                    )}
                  </div>
                  <span className="text-gray-400">
                    {expandedChapter === ch.id ? '▼' : '▶'}
                  </span>
                </button>

                {expandedChapter === ch.id && (
                  <div className="p-4 border-t border-gray-200 space-y-4">
                    {/* Content Preview */}
                    {paragraphs.length > 0 && (
                      <div className="bg-gray-50 rounded p-3">
                        <h4 className="text-sm font-semibold text-gray-700 mb-2">
                          Chapter Content ({getChapterText(ch).split(/\s+/).length} words)
                        </h4>
                        <div className="text-sm text-gray-600 whitespace-pre-wrap max-h-64 overflow-y-auto">
                          {getChapterText(ch)}
                        </div>
                      </div>
                    )}
                    
                    {/* Summaries */}
                    {ch.shortSummary && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-1">
                          Short Summary
                        </h4>
                        <p className="text-sm text-gray-600">{ch.shortSummary}</p>
                      </div>
                    )}
                    {ch.summary && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-1">
                          Medium Summary
                        </h4>
                        <p className="text-sm text-gray-600">{ch.summary}</p>
                      </div>
                    )}
                    {ch.longSummary && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-1">Long Summary</h4>
                        <p className="text-sm text-gray-600 whitespace-pre-wrap">
                          {ch.longSummary}
                        </p>
                      </div>
                    )}

                    {/* Analysis */}
                    {ch.analysisJson && (
                      <div className="bg-blue-50 rounded p-3 space-y-3">
                        <h4 className="text-sm font-semibold text-blue-900">Deep Analysis</h4>
                        {ch.analysisJson.insights && (
                          <div>
                            <div className="text-xs font-semibold text-blue-800 mb-1">
                              Insights:
                            </div>
                            <ul className="text-sm text-blue-700 list-disc list-inside space-y-1">
                              {ch.analysisJson.insights.map((insight: string, i: number) => (
                                <li key={i}>{insight}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {ch.analysisJson.actions && (
                          <div>
                            <div className="text-xs font-semibold text-blue-800 mb-1">
                              Actions:
                            </div>
                            <ul className="text-sm text-blue-700 list-disc list-inside space-y-1">
                              {ch.analysisJson.actions.map((action: string, i: number) => (
                                <li key={i}>{action}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {ch.analysisJson.philosophy && (
                          <div>
                            <div className="text-xs font-semibold text-blue-800 mb-1">
                              Philosophy:
                            </div>
                            <p className="text-sm text-blue-700 italic">
                              "{ch.analysisJson.philosophy}"
                            </p>
                          </div>
                        )}
                        {ch.analysisJson.constraints && (
                          <div>
                            <div className="text-xs font-semibold text-blue-800 mb-1">
                              Constraints:
                            </div>
                            <ul className="text-sm text-blue-700 list-disc list-inside space-y-1">
                              {ch.analysisJson.constraints.map((constraint: string, i: number) => (
                                <li key={i}>{constraint}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Concepts */}
                    {ch.concepts && Array.isArray(ch.concepts) && ch.concepts.length > 0 && (
                      <div>
                        <h4 className="text-sm font-semibold text-gray-700 mb-2">
                          Key Concepts ({ch.concepts.length})
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {ch.concepts.map((concept: any, i: number) => (
                            <span
                              key={i}
                              className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                              title={`${concept.definition} - ${concept.importance}`}
                            >
                              {concept.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Book Analysis */}
      {doc.bookAnalysis && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Book-Level Analysis</h3>
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-1">Core Promise</h4>
              <p className="text-sm text-gray-600">{doc.bookAnalysis.core_promise}</p>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-1">Best-Fit Reader</h4>
              <p className="text-sm text-gray-600">{doc.bookAnalysis.best_fit_reader}</p>
            </div>
            {doc.bookAnalysis.prerequisites && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-1">Prerequisites</h4>
                <ul className="text-sm text-gray-600 list-disc list-inside space-y-1">
                  {doc.bookAnalysis.prerequisites.map((p: string, i: number) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
            {doc.bookAnalysis.does_not_solve && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-1">Does NOT Solve</h4>
                <ul className="text-sm text-gray-600 list-disc list-inside space-y-1">
                  {doc.bookAnalysis.does_not_solve.map((p: string, i: number) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
            {doc.bookAnalysis.main_playbooks && (
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-1">Main Playbooks</h4>
                <ul className="text-sm text-gray-600 list-disc list-inside space-y-1">
                  {doc.bookAnalysis.main_playbooks.map((p: string, i: number) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Back Matter */}
      {doc?.backMatter && doc.backMatter.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            📚 Back Matter ({doc.backMatter.length})
          </h3>
          <div className="space-y-3">
            {doc.backMatter.map((item, idx) => {
              const matterId = `back-${idx}`;
              const content = getMatterContent(item.title, item.pages);
              const isExpanded = expandedMatter === matterId;
              
              return (
                <div key={idx} className="border border-gray-200 rounded-lg">
                  <button
                    onClick={() => setExpandedMatter(isExpanded ? null : matterId)}
                    className="w-full flex items-center justify-between p-4 hover:bg-gray-50"
                  >
                    <div className="text-left">
                      <div className="font-medium text-gray-900">{item.title}</div>
                      {item.pages && <div className="text-xs text-gray-400 mt-1">Page {item.pages}</div>}
                    </div>
                    <svg
                      className={`w-5 h-5 text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  
                  {isExpanded && (
                    <div className="p-4 border-t border-gray-200 bg-gray-50">
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Content Preview</h4>
                      <div className="text-sm text-gray-600 whitespace-pre-wrap max-h-96 overflow-y-auto">
                        {content}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-gray-500 mt-3">
            ℹ️ Audio will be generated for back matter, but no summaries or analysis
          </p>
        </div>
      )}
    </div>
  );
}

