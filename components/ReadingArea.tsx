'use client';

import { useEffect, useRef, useState } from 'react';

interface Paragraph {
  id: string;
  paraIndex: number;
  text: string;
  chapterId: string | null;
}

interface Chapter {
  id: string;
  title: string;
  index: number;
  startParaIndex: number;
  endParaIndex: number;
}

interface SentenceTiming {
  text: string;
  startTime: number;
  endTime: number;
}

interface ReadingAreaProps {
  chapter: Chapter | null;
  paragraphs: Paragraph[];
  highlightedText: string | null;
  audioRef?: React.RefObject<HTMLAudioElement>;
  readerState?: 'READY' | 'READING' | 'LISTENING' | 'ANSWERING';
}

export default function ReadingArea({
  chapter,
  paragraphs,
  highlightedText,
  audioRef,
  readerState = 'READY',
}: ReadingAreaProps) {
  const [currentSentenceIndex, setCurrentSentenceIndex] = useState(-1);
  const [chapterText, setChapterText] = useState(''); // State to trigger re-render when text changes
  const updateIntervalRef = useRef<NodeJS.Timeout>();
  const sentenceTimingsRef = useRef<SentenceTiming[]>([]);
  const sentencePositionsRef = useRef<Array<{ index: number; start: number; end: number }>>([]);
  const segmentTextRef = useRef<string>('');
  const readerStateRef = useRef(readerState); // Track readerState in ref so interval can access latest value
  
  // Update ref when readerState changes
  useEffect(() => {
    readerStateRef.current = readerState;
    console.log('📖 ReadingArea: readerState changed to', readerState);
  }, [readerState]);
  
  if (!chapter) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
        Loading...
      </div>
    );
  }

  // Filter paragraphs for this chapter
  const chapterParagraphs = paragraphs.filter((p) => {
    if (p.chapterId) {
      return p.chapterId === chapter.id;
    }
    return p.paraIndex >= chapter.startParaIndex && p.paraIndex <= chapter.endParaIndex;
  });

  // Reset timings when chapter changes
  useEffect(() => {
    console.log(`🔄 Chapter changed to: ${chapter.id}, resetting timings`);
    sentenceTimingsRef.current = [];
    sentencePositionsRef.current = [];
    segmentTextRef.current = '';
    setChapterText(''); // Reset state
    setCurrentSentenceIndex(-1);
    window.__sentenceTimings = undefined;
    window.__segmentText = undefined;
  }, [chapter.id]);

  // Update sentence timings when they change - check continuously
  // This needs to keep checking even after loading, because chapters can change
  useEffect(() => {
    const checkTimings = setInterval(() => {
      if (window.__sentenceTimings && Array.isArray(window.__sentenceTimings) && window.__sentenceTimings.length > 0) {
        const newLength = window.__sentenceTimings.length;
        const oldLength = sentenceTimingsRef.current.length;
        
        // Also check if chapter changed (text is different)
        const newText = window.__segmentText || '';
        const oldText = segmentTextRef.current;
        const textChanged = newText !== oldText && newText.length > 0;
        
        if (newLength !== oldLength || textChanged) {
          // Get the raw timings from the API
          let timings = [...window.__sentenceTimings];
          const text = window.__segmentText || '';
          segmentTextRef.current = text;
          setChapterText(text); // Update state to trigger re-render
          
          console.log(`📖 Loaded ${timings.length} sentence timings (was ${oldLength})`);
          console.log(`📝 Segment text length: ${text.length} chars`);
          
          // Recalibrate timings based on actual audio element
          // Try to get duration, but it might not be loaded yet
          let totalDuration = audioRef?.current?.duration || 0;
          
          // If duration is NaN or 0, try again after a short delay (audio might still be loading)
          if (!totalDuration || isNaN(totalDuration) || totalDuration === Infinity) {
            console.log(`⏳ Audio duration not ready yet (${totalDuration}), will retry in 500ms`);
            
            setTimeout(() => {
              if (audioRef?.current?.duration && audioRef.current.duration > 0 && !isNaN(audioRef.current.duration)) {
                const actualDuration = audioRef.current.duration;
                const apiDuration = sentenceTimingsRef.current[sentenceTimingsRef.current.length - 1]?.endTime || 0;
                
                if (apiDuration > 0) {
                  const ratio = actualDuration / apiDuration;
                  console.log(`⏱️ RECALIBRATED! API: ${apiDuration.toFixed(2)}s → Actual: ${actualDuration.toFixed(2)}s (ratio: ${ratio.toFixed(3)})`);
                  
                  // Recalibrate stored timings
                  sentenceTimingsRef.current = sentenceTimingsRef.current.map(timing => ({
                    ...timing,
                    startTime: timing.startTime * ratio,
                    endTime: timing.endTime * ratio,
                  }));
                }
              }
            }, 500);
          } else {
            // Duration is available now, recalibrate immediately
            const apiTotalDuration = timings[timings.length - 1]?.endTime || 0;
            
            if (apiTotalDuration > 0 && totalDuration > 0) {
              const durationRatio = totalDuration / apiTotalDuration;
              console.log(`⏱️ RECALIBRATED immediately! API: ${apiTotalDuration.toFixed(2)}s → Actual: ${totalDuration.toFixed(2)}s (ratio: ${durationRatio.toFixed(3)})`);
              
              // Recalibrate all timings
              timings = timings.map(timing => ({
                ...timing,
                startTime: timing.startTime * durationRatio,
                endTime: timing.endTime * durationRatio,
              }));
            }
          }
          
          sentenceTimingsRef.current = timings;
          
          // Build positions by finding each sentence text in the segment
          const positions: Array<{ index: number; start: number; end: number }> = [];
          let searchPos = 0;
          
          for (let i = 0; i < timings.length; i++) {
            const sentenceText = timings[i].text;
            const idx = text.indexOf(sentenceText, searchPos);
            
            if (idx !== -1) {
              positions.push({
                index: i,
                start: idx,
                end: idx + sentenceText.length,
              });
              searchPos = idx + sentenceText.length;
              console.log(`✅ Sentence ${i}: found at ${idx}-${idx + sentenceText.length}`);
            } else {
              console.warn(`⚠️ Sentence ${i} NOT found in text. Looking for: "${sentenceText.substring(0, 30)}..."`);
            }
          }
          
          sentencePositionsRef.current = positions;
          console.log(`📍 Built positions for ${positions.length} sentences`);
          // Don't clear the interval - we need to keep checking for chapter changes!
        }
      }
    }, 500);
    
    return () => clearInterval(checkTimings);
  }, [audioRef]);

  // Update highlighting based on audio position using PROPORTIONAL (character-based) highlighting
  // This avoids the "drift" problem of sentence-based timing estimates
  useEffect(() => {
    if (!audioRef?.current) {
      if (updateIntervalRef.current) clearInterval(updateIntervalRef.current);
      return;
    }

    updateIntervalRef.current = setInterval(() => {
      const audio = audioRef.current;
      if (!audio) return;

      const currentTime = audio.currentTime;
      const totalDuration = audio.duration;
      const isPaused = audio.paused;

      let foundSentenceIdx = -1;

      // Don't update highlight during ANSWERING or LISTENING (answer audio is playing or recording)
      if (readerStateRef.current === 'ANSWERING' || readerStateRef.current === 'LISTENING') {
        setCurrentSentenceIndex(-1); // Clear highlight
        return;
      }

      if (!isPaused && totalDuration > 0 && segmentTextRef.current.length > 0) {
        // PROPORTIONAL HIGHLIGHTING: currentTime / totalDuration = progress through text
        const progress = currentTime / totalDuration;
        const highlightUpToChar = Math.floor(segmentTextRef.current.length * progress);
        
        // Find which sentence contains this character position
        const positions = sentencePositionsRef.current;
        for (let i = 0; i < positions.length; i++) {
          const pos = positions[i];
          // Highlight the sentence if we're anywhere within it
          if (highlightUpToChar >= pos.start && highlightUpToChar <= pos.end) {
            foundSentenceIdx = i;
            break;
          }
          // If we're past this sentence, keep it highlighted until we reach the next one
          if (i < positions.length - 1 && highlightUpToChar > pos.end && highlightUpToChar < positions[i + 1].start) {
            foundSentenceIdx = i;
            break;
          }
        }
        
        // If we're at the end, highlight the last sentence
        if (highlightUpToChar >= segmentTextRef.current.length && positions.length > 0) {
          foundSentenceIdx = positions.length - 1;
        }
        
        // Log for debugging (only occasionally to reduce spam)
        if (Math.random() < 0.05) {
          const progressPct = (progress * 100).toFixed(1);
          console.log(`🎵 Proportional: ${progressPct}% (${currentTime.toFixed(2)}s/${totalDuration.toFixed(2)}s) → char ${highlightUpToChar}/${segmentTextRef.current.length} → sentence ${foundSentenceIdx}`);
        }
      }
      
      setCurrentSentenceIndex(isPaused ? -1 : foundSentenceIdx);
    }, 100);

    return () => {
      if (updateIntervalRef.current) clearInterval(updateIntervalRef.current);
    };
  }, [audioRef]);

  // Handle sentence click to jump to that position using PROPORTIONAL positioning
  const handleSentenceClick = (sentenceIndex: number) => {
    if (!audioRef?.current || sentenceIndex < 0) return;

    const audio = audioRef.current;
    const positions = sentencePositionsRef.current;
    const totalDuration = audio.duration;
    
    if (!positions[sentenceIndex] || !totalDuration) return;
    
    // Calculate proportional position based on character position of sentence start
    const sentenceStartChar = positions[sentenceIndex].start;
    const totalChars = segmentTextRef.current.length;
    const progress = sentenceStartChar / totalChars;
    const newTime = progress * totalDuration;

    console.log(`🖱️ Click sentence ${sentenceIndex}: char ${sentenceStartChar}/${totalChars} (${(progress*100).toFixed(1)}%) → ${newTime.toFixed(2)}s`);
    
    audio.currentTime = newTime;
    if (audio.paused) {
      audio.play();
      console.log(`▶️ Playing from sentence ${sentenceIndex}`);
    }
  };

  const fullChapterText = chapterText; // Use state instead of ref for reactivity
  const positions = sentencePositionsRef.current;

  return (
    <div className="flex-1 overflow-y-auto p-8 pb-96">
      <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-8">
        {chapter.title}
      </h1>

      <div className="max-w-4xl mx-auto">
        {fullChapterText && sentenceTimingsRef.current.length > 0 ? (
          // Render the full chapter with sentence-level highlighting
          // Split by double newlines (\n\n) to preserve paragraph structure
          <div className="space-y-6">
            {fullChapterText.split('\n\n').map((paragraph, paraIndex) => {
              if (!paragraph.trim()) return null;
              
              return (
                <p key={`para-${paraIndex}`} className="text-lg leading-loose text-gray-800 dark:text-gray-200">
                  {sentencePositionsRef.current
                    .filter((pos) => {
                      const sentenceText = fullChapterText.substring(pos.start, pos.end);
                      return paragraph.includes(sentenceText);
                    })
                    .map((pos) => {
                      const isCurrent = pos.index === currentSentenceIndex;
                      const sentenceText = fullChapterText.substring(pos.start, pos.end);
                      
                      return (
                        <span
                          key={`sent-${pos.index}`}
                          onClick={() => handleSentenceClick(pos.index)}
                          className={`${isCurrent ? 'bg-purple-400/90 dark:bg-purple-500 text-white font-medium rounded px-1 py-0.5 shadow-sm' : 'cursor-pointer hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors rounded'}`}
                        >
                          {sentenceText}
                        </span>
                      );
                    })}
                </p>
              );
            })}
          </div>
        ) : (
          // Fallback: render paragraphs if chapter audio not loaded yet
          <div className="space-y-6">
            {chapterParagraphs.map((para) => (
              <p key={para.id} className="text-lg leading-loose text-gray-800 dark:text-gray-200">
                {para.text}
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Debug panel */}
      <div className="mt-8 p-4 bg-gray-900 rounded text-gray-400 text-sm font-mono max-w-2xl">
        <div>Sentence Index: {currentSentenceIndex}</div>
        <div>Total Timings: {sentenceTimingsRef.current.length}</div>
        <div>Positions Found: {positions.length}</div>
        <div>Chapter Text Length: {fullChapterText.length} chars</div>
      </div>
    </div>
  );
}

declare global {
  interface Window {
    __sentenceTimings?: SentenceTiming[];
    __segmentText?: string;
  }
}
