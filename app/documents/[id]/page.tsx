'use client';

import { use, useEffect, useState, useRef, useCallback } from 'react';
import ChapterList from '@/components/ChapterList';
import ReadingArea from '@/components/ReadingArea';
import BottomBar from '@/components/BottomBar';
import QALog from '@/components/QALog';
import LoadingAnimation from '@/components/LoadingAnimation';
import { useVoiceInterrupt } from '@/components/useVoiceInterrupt';

type ReaderState = 'READING' | 'LISTENING' | 'ANSWERING' | 'READY';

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

interface AudioSegment {
  audioUrl: string;
  text: string;
}

interface QAItem {
  question: string;
  answer: string;
  timestamp: number;
}

interface DocumentData {
  id: string;
  title: string;
  paragraphs: Paragraph[];
  chapters: Chapter[];
}

export default function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: documentId } = use(params);
  
  const [doc, setDoc] = useState<DocumentData | null>(null);
  const [currentChapter, setCurrentChapter] = useState<Chapter | null>(null);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [currentSegment, setCurrentSegment] = useState<AudioSegment | null>(null);
  const [nextSegment, setNextSegment] = useState<AudioSegment | null>(null);
  const [readerState, setReaderState] = useState<ReaderState>('READY');
  const [isPlaying, setIsPlaying] = useState(false);
  const [qaLog, setQALog] = useState<QAItem[]>([]);
  const [lastAnswerAudio, setLastAnswerAudio] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [inConversationMode, setInConversationMode] = useState(false);
  const [vadDisabled, setVadDisabled] = useState(false); // Test toggle to disable VAD

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const interruptedSegmentRef = useRef<{ 
    segment: AudioSegment; 
    index: number;
    audioPosition: number; // Exact position in seconds where audio was paused
  } | null>(null);
  const shouldAutoPlayRef = useRef(false); // Track if we should auto-play on chapter load
  
  // Define audio event handlers (stable references)
  const handleAudioPlay = useCallback(() => {
    console.log('🎵 Audio PLAY event fired!');
    console.log('   Setting isPlaying to TRUE');
    setIsPlaying(true);
    setReaderState(prev => {
      console.log('   Previous state:', prev);
      if (prev === 'READY') {
        console.log('   → Changing to READING');
        return 'READING';
      }
      console.log('   → Keeping state as', prev);
      return prev; // Don't change if already READING or ANSWERING
    });
  }, []);

  const handleAudioPause = useCallback(() => {
    console.log('⏸️ Audio PAUSE event fired!');
    console.log('   Setting isPlaying to FALSE');
    setIsPlaying(false);
    setReaderState(prev => {
      if (prev === 'READING') return 'READY';
      return prev; // Don't change if LISTENING or ANSWERING
    });
  }, []);
  
  // Ref callback to attach event listeners as soon as audio element is created
  const audioRefCallback = useCallback((element: HTMLAudioElement | null) => {
    // Clean up old listeners if audioRef is changing
    if (audioRef.current) {
      console.log('🧹 Cleaning up old audio element');
      audioRef.current.removeEventListener('play', handleAudioPlay);
      audioRef.current.removeEventListener('pause', handleAudioPause);
    }
    
    audioRef.current = element;
    
    if (element) {
      console.log('🎧 Audio element created, attaching event listeners');
      element.addEventListener('play', handleAudioPlay);
      element.addEventListener('pause', handleAudioPause);
      console.log('✅ Event listeners attached successfully');
    }
  }, [handleAudioPlay, handleAudioPause]);

  // Fix hydration issues
  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch document data
  useEffect(() => {
    const fetchDoc = async (retryCount = 0) => {
      try {
        const response = await fetch(`/api/document/${documentId}`);
        if (!response.ok) {
          throw new Error('Failed to fetch document');
        }
        const data = await response.json();
        
        // If no chapters found, wait and retry (ingestion might still be in progress)
        if (!data.chapters || data.chapters.length === 0) {
          if (retryCount < 15) {
            const delay = retryCount < 5 ? 1000 : 3000; // 1s for first 5, then 3s
            console.log(`No chapters found (attempt ${retryCount + 1}/15), retrying in ${delay}ms...`);
            setTimeout(() => fetchDoc(retryCount + 1), delay);
            return;
          } else {
            setError('Error: No chapters found in document. Ingestion may have failed.');
            return;
          }
        }

        // Sort chapters by index
        const sortedChapters = [...data.chapters].sort((a, b) => a.index - b.index);
        setDoc({ ...data, chapters: sortedChapters });
        
        // Set initial chapter (first one after sorting)
        if (sortedChapters.length > 0) {
          setCurrentChapter(sortedChapters[0]);
        }
      } catch (err) {
        console.error('Error fetching document:', err);
        setError('Error loading document. Please refresh the page.');
      }
    };

    fetchDoc();
  }, [documentId]);

  // Fetch FULL CHAPTER audio (not segments!)
  const fetchFullChapterAudio = useCallback(
    async (chapterId: string): Promise<AudioSegment | null> => {
      try {
        console.log(`🎵 Fetching FULL chapter audio for chapter ${chapterId}`);
        const response = await fetch(
          `/api/audio-full-chapter?documentId=${documentId}&chapterId=${chapterId}`
        );
        if (!response.ok) {
          console.error(`Failed to fetch full chapter audio: ${response.status}`);
          return null;
        }
        const chapterAudio = await response.json();
        
        // Load sentence timings for the ENTIRE chapter
        console.log(`📖 Full chapter loaded - has sentenceTimings: ${!!chapterAudio.sentenceTimings}, count: ${chapterAudio.sentenceTimings?.length || 0}`);
        if (chapterAudio.sentenceTimings && chapterAudio.sentenceTimings.length > 0) {
          window.__sentenceTimings = chapterAudio.sentenceTimings;
          window.__segmentText = chapterAudio.text; // This is now the full chapter text
          console.log(`✅ Loaded ${chapterAudio.sentenceTimings.length} sentence timings for ENTIRE chapter`);
          console.log(`📝 Chapter text length: ${chapterAudio.text.length} chars`);
          console.log(`   First 3 sentences:`, chapterAudio.sentenceTimings.slice(0, 3));
        } else {
          console.log(`⚠️ No sentence timings available`);
        }
        
        return chapterAudio;
      } catch (err) {
        console.error('Failed to fetch full chapter audio:', err);
        return null;
      }
    },
    [documentId]
  );


  // Load full chapter audio when chapter changes
  useEffect(() => {
    if (!currentChapter) return;

    // Capture current playing state BEFORE any state changes
    const wasPlaying = audioRef.current && !audioRef.current.paused;
    // Only update shouldAutoPlayRef if it's not already set to true (e.g., from handleAudioEnded)
    if (!shouldAutoPlayRef.current) {
      shouldAutoPlayRef.current = wasPlaying; // Store in ref to avoid re-triggering
    }
    
    setCurrentSegmentIndex(0);
    setNextSegment(null); // No more segments!
    
    // Clear interrupted segment when switching chapters (fresh start)
    interruptedSegmentRef.current = null;
    
    console.log(`🔄 Loading chapter: ${currentChapter.title}`);
    console.log(`   Was playing: ${wasPlaying}`);
    
    // Pause current audio immediately to prevent overlap
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      console.log('⏸️ Paused previous chapter audio');
    }
    
    fetchFullChapterAudio(currentChapter.id).then((chapterAudio) => {
      if (!chapterAudio) {
        console.error('Failed to load chapter audio');
        return;
      }
      
      console.log(`✅ Chapter audio loaded: ${chapterAudio.audioUrl}`);
      setCurrentSegment(chapterAudio);
      
      // Load audio source
      if (audioRef.current) {
        audioRef.current.src = chapterAudio.audioUrl;
        audioRef.current.currentTime = 0;
        
        // Auto-play if was playing before (check ref to avoid re-triggering)
        if (shouldAutoPlayRef.current) {
          console.log('🎵 Auto-playing new chapter from start');
          shouldAutoPlayRef.current = false; // Reset flag
          const playPromise = audioRef.current.play();
          if (playPromise) {
            playPromise.catch(err => {
              console.error('Failed to auto-play:', err);
              // Event listener will handle state updates
            });
          }
        }
      }
    });
  }, [currentChapter, fetchFullChapterAudio]); // REMOVED isPlaying from deps!

  // Resume reading (for voice commands and play button)
  const resumeReading = useCallback(() => {
    console.log('▶️ === RESUME READING CALLED ===');
    
    if (!audioRef.current) {
      console.error('❌ No audio ref available');
      return;
    }
    
    console.log('   Current audio src:', audioRef.current.src);
    console.log('   Current audio currentTime:', audioRef.current.currentTime.toFixed(2));
    console.log('   interruptedSegmentRef:', interruptedSegmentRef.current ? 'EXISTS' : 'NULL');
    console.log('   currentSegment:', currentSegment ? 'EXISTS' : 'NULL');
    console.log('   currentSegmentIndex:', currentSegmentIndex);
    
    // Always try to use interrupted segment if available
    if (interruptedSegmentRef.current) {
      const { segment, audioPosition } = interruptedSegmentRef.current;
      console.log('✅ Using interrupted segment:');
      console.log('   - Target audioUrl:', segment.audioUrl);
      console.log('   - Target position:', audioPosition.toFixed(2), 'seconds');
      
      // ALWAYS set the chapter audio source (might be answer audio after Q&A)
      console.log('🔄 Setting audio source...');
      audioRef.current.src = segment.audioUrl;
      console.log('✅ Audio src set to:', audioRef.current.src);
      
      // Set time AFTER a tiny delay to ensure source is applied
      setTimeout(() => {
        if (audioRef.current) {
          console.log('⏰ Timeout fired (50ms), setting currentTime...');
          console.log('   Before: currentTime =', audioRef.current.currentTime.toFixed(2));
          audioRef.current.currentTime = audioPosition;
          console.log('   After: currentTime =', audioRef.current.currentTime.toFixed(2));
          console.log('   Duration:', audioRef.current.duration.toFixed(2));
          
          setInConversationMode(false);
          setIsPlaying(true);
          setReaderState('READING');
          
          console.log('▶️ Calling play()...');
          const playPromise = audioRef.current.play();
          if (playPromise) {
            playPromise
              .then(() => {
                console.log('✅ === PLAY STARTED SUCCESSFULLY ===');
                console.log('   Playing from:', audioRef.current!.currentTime.toFixed(2), 'seconds');
                console.log('▶️ === RESUME READING COMPLETE ===\n');
              })
              .catch(err => {
                console.error('❌ === PLAY FAILED ===');
                console.error('   Error:', err);
                setIsPlaying(false);
                setReaderState('READY');
              });
          }
        } else {
          console.error('❌ audioRef.current is null in timeout');
        }
      }, 50);
    } else if (currentSegment) {
      console.log('ℹ️ No interrupted segment, playing currentSegment from current position');
      
      // Check if audio source is correct
      if (audioRef.current.src !== currentSegment.audioUrl) {
        audioRef.current.src = currentSegment.audioUrl;
        // Only reset to 0 if we're loading a new audio file
        audioRef.current.currentTime = 0;
      }
      // If same audio, keep current position (don't reset to 0!)
      
      setInConversationMode(false);
      setIsPlaying(true);
      setReaderState('READING');
      
      const playPromise = audioRef.current.play();
      if (playPromise) {
        playPromise.catch(err => {
          console.error('Failed to play:', err);
          setIsPlaying(false);
          setReaderState('READY');
        });
      }
    } else {
      console.error('❌ No segment available to play');
    }
  }, [currentSegment, currentSegmentIndex]);

  // Play/pause handler
  const handlePlayPause = useCallback(() => {
    if (!audioRef.current) return;

    if (isPlaying) {
      // Pause
      console.log('🛑 Pause button clicked');
      audioRef.current.pause();
      setIsPlaying(false);
      setReaderState('READY');
      
      // Store current position as interrupted
      if (currentSegment) {
        const currentTime = audioRef.current.currentTime;
        interruptedSegmentRef.current = {
          segment: currentSegment,
          index: currentSegmentIndex,
          audioPosition: currentTime,
        };
        console.log('📌 Stored pause position:', currentTime.toFixed(2), 'seconds');
      }
    } else {
      // Play/Resume
      console.log('▶️ Play button clicked');
      resumeReading();
    }
  }, [isPlaying, resumeReading, currentSegment, currentSegmentIndex]);

  // Audio ended handler
  const handleAudioEnded = useCallback(() => {
    if (readerState === 'ANSWERING') {
      // Answer finished, stay in READY state (conversation mode)
      // User can ask another question or say "continue" to resume reading
      setReaderState('READY');
      setIsPlaying(false);
      console.log('Answer finished - staying in conversation mode. Say "continue" to resume reading or ask another question.');
      // Keep interruptedSegmentRef so user can resume!
      return;
    }

    // Chapter finished playing - clear interrupted segment and auto-play next chapter if available
    console.log('📖 Chapter finished playing');
    interruptedSegmentRef.current = null; // Clear since chapter is complete
    
    if (doc && currentChapter) {
      const currentChapterIndex = doc.chapters.findIndex(ch => ch.id === currentChapter.id);
      const nextChapter = doc.chapters[currentChapterIndex + 1];
      
      if (nextChapter) {
        console.log(`🎵 Auto-playing next chapter: ${nextChapter.title}`);
        // SET FLAG to auto-play the next chapter
        shouldAutoPlayRef.current = true;
        setCurrentChapter(nextChapter);
        // The useEffect will automatically load and play the new chapter
      } else {
        console.log('📚 Finished last chapter of the book!');
        setIsPlaying(false);
        setReaderState('READY');
      }
    } else {
      setIsPlaying(false);
      setReaderState('READY');
    }
  }, [readerState, doc, currentChapter]);

  // Interrupt handler
  const handleInterrupt = useCallback(() => {
    if (audioRef.current) {
      const currentTime = audioRef.current.currentTime;
      console.log('🛑 === INTERRUPT TRIGGERED ===');
      console.log('   Audio currentTime:', currentTime.toFixed(2));
      console.log('   Audio src:', audioRef.current.src);
      console.log('   Current segment:', currentSegment);
      console.log('   Current segment index:', currentSegmentIndex);
      console.log('   Already in conversation mode:', inConversationMode);
      console.log('   Existing interrupted ref:', interruptedSegmentRef.current ? 'EXISTS' : 'NULL');
      
      audioRef.current.pause();
      setIsPlaying(false);
      
      // CRITICAL: Only store interrupted segment if we're NOT already in conversation mode
      // If we're already in conversation (e.g., during answer), preserve the original interrupted position
      if (!inConversationMode && currentSegment) {
        interruptedSegmentRef.current = {
          segment: currentSegment,
          index: currentSegmentIndex,
          audioPosition: currentTime,
        };
        console.log('✅ Stored interrupted segment:');
        console.log('   - Segment audioUrl:', currentSegment.audioUrl);
        console.log('   - Position:', currentTime.toFixed(2), 'seconds');
        console.log('   - Full ref:', JSON.stringify({
          index: currentSegmentIndex,
          audioPosition: currentTime,
          audioUrl: currentSegment.audioUrl.substring(0, 50) + '...'
        }));
      } else if (inConversationMode) {
        console.log('⚠️ Already in conversation mode - preserving existing interrupted ref');
        if (interruptedSegmentRef.current) {
          console.log('   Preserved position:', interruptedSegmentRef.current.audioPosition.toFixed(2), 'seconds');
        }
      } else {
        console.warn('❌ No current segment to store for resuming');
      }
      
      setInConversationMode(true);
      console.log('🎙️ Conversation mode activated');
      console.log('🛑 === INTERRUPT COMPLETE ===\n');
    }
  }, [currentSegment, currentSegmentIndex, inConversationMode]);

  // Answer ready handler
  const handleAnswerReady = useCallback((audioUrl: string, answer: string, question: string) => {
    console.log('📥 === ANSWER READY HANDLER ===');
    console.log('   audioUrl:', audioUrl);
    console.log('   answer:', answer.substring(0, 50) + '...');
    console.log('   question:', question);
    
    // Check if this is a "pause" command
    if (audioUrl === 'PAUSE_COMMAND') {
      console.log('⏸️ Pause command detected');
      console.log('   Transcribed as:', question);
      if (audioRef.current && !audioRef.current.paused) {
        const currentTime = audioRef.current.currentTime;
        audioRef.current.pause();
        
        // Store interrupted position
        if (currentSegment) {
          interruptedSegmentRef.current = {
            segment: currentSegment,
            index: currentSegmentIndex,
            audioPosition: currentTime,
          };
          console.log('📌 Stored interrupted position for pause:', currentTime.toFixed(2), 'seconds');
        }
      }
      console.log('📥 === ANSWER READY COMPLETE (PAUSE) ===\n');
      return;
    }
    
    // Check if this is a "continue" command (special marker from voice interrupt)
    if (audioUrl === 'CONTINUE_COMMAND') {
      console.log('▶️ === CONTINUE COMMAND DETECTED ===');
      console.log('   Transcribed as:', question);
      console.log('   Current audio src:', audioRef.current?.src);
      console.log('   interruptedSegmentRef before resume:', interruptedSegmentRef.current ? {
        audioUrl: interruptedSegmentRef.current.segment.audioUrl.substring(0, 50) + '...',
        audioPosition: interruptedSegmentRef.current.audioPosition
      } : 'NULL');
      
      setTimeout(() => {
        console.log('⏰ Continue timeout fired, calling resumeReading()...');
        resumeReading();
      }, 100);
      console.log('📥 === ANSWER READY COMPLETE (CONTINUE) ===\n');
      return;
    }
    
    // Add to QA log (only for actual questions, not commands)
    // If question already exists (streaming updates), update it; otherwise add new
    setQALog((prev) => {
      const existingIndex = prev.findIndex(item => item.question === question);
      if (existingIndex >= 0) {
        // Update existing entry with new answer
        const updated = [...prev];
        updated[existingIndex] = { question, answer, timestamp: updated[existingIndex].timestamp };
        return updated;
      } else {
        // Add new entry
        return [...prev, { question, answer, timestamp: Date.now() }];
      }
    });
    setLastAnswerAudio(audioUrl);

    // TEXT-ONLY MODE: If no audio URL, just show text (TTS loading in background)
    if (!audioUrl) {
      console.log('📝 TEXT-ONLY MODE: Answer displayed instantly (TTS loading...)');
      setReaderState('READY');
      console.log('📥 === ANSWER READY COMPLETE (TEXT-ONLY) ===\n');
      return;
    }

    // CRITICAL: Play answer WITHOUT clearing interrupted segment
    // The interrupted position is preserved so user can resume from where they left off
    if (audioRef.current) {
      console.log('🎙️ Playing answer audio, keeping interrupted segment:', interruptedSegmentRef.current ? 'YES' : 'NO');
      console.log('   Setting audio source to:', audioUrl);
      console.log('   Current interrupted ref:', interruptedSegmentRef.current);
      
      const audioStartTime = Date.now();
      console.log(`⏱️ [ANSWER AUDIO] Starting at ${audioStartTime}`);
      
      audioRef.current.src = audioUrl;
      audioRef.current.preload = 'auto'; // Aggressive preloading
      setReaderState('ANSWERING');
      
      // Add event listener to track when audio can actually play
      const handleCanPlay = () => {
        const canPlayTime = Date.now();
        console.log(`✅ [ANSWER AUDIO] Can play after ${canPlayTime - audioStartTime}ms`);
        audioRef.current?.removeEventListener('canplay', handleCanPlay);
      };
      audioRef.current.addEventListener('canplay', handleCanPlay);
      
      // Play and handle promise
      const playPromise = audioRef.current.play();
      if (playPromise) {
        playPromise
          .then(() => {
            const playedTime = Date.now();
            console.log(`✅ [ANSWER AUDIO] Started playing after ${playedTime - audioStartTime}ms`);
          })
          .catch(err => {
            console.error('❌ Failed to play answer audio:', err);
            setReaderState('READY');
            audioRef.current?.removeEventListener('canplay', handleCanPlay);
          });
      }
    }
  }, [resumeReading, currentSegment, currentSegmentIndex]);

  // Repeat last answer
  const handleRepeatAnswer = useCallback(() => {
    if (lastAnswerAudio && audioRef.current) {
      audioRef.current.src = lastAnswerAudio;
      audioRef.current.play();
      setIsPlaying(true);
      setReaderState('ANSWERING');
    }
  }, [lastAnswerAudio]);

  // Handle text questions (typed in chat)
  const handleTextQuestion = useCallback(async (question: string) => {
    if (!currentSegment || !documentId) return;
    
    try {
      setReaderState('LISTENING');
      console.log('📝 Processing text question:', question);
      
      // Pause audio if playing
      if (audioRef.current && isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
        
        // Store interrupted position
        const currentTime = audioRef.current.currentTime;
        if (currentSegment) {
          interruptedSegmentRef.current = {
            segment: currentSegment,
            index: currentSegmentIndex,
            audioPosition: currentTime,
          };
        }
        setInConversationMode(true);
      }
      
      // Get answer from LLM
      setReaderState('ANSWERING');
      const askResponse = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId,
          mode: 'auto', // Use concept-based retrieval with rich context
          segmentText: currentSegment.text,
          query: question,
        }),
      });
      
      if (!askResponse.ok) {
        throw new Error('Failed to get answer');
      }
      
      const { answer } = await askResponse.json();
      
      // Generate TTS
      const ttsResponse = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: answer }),
      });
      
      if (!ttsResponse.ok) {
        throw new Error('Failed to generate audio');
      }
      
      const { audioUrl } = await ttsResponse.json();
      
      // Add to QA log and play
      handleAnswerReady(audioUrl, answer, question);
    } catch (err) {
      console.error('Failed to process text question:', err);
      alert('Failed to process question. Please try again.');
      setReaderState('READY');
    }
  }, [currentSegment, documentId, isPlaying, currentSegmentIndex, handleAnswerReady]);

  // Voice interrupt hook
  useVoiceInterrupt({
    enabled: !vadDisabled && (isPlaying || inConversationMode), // Disable if toggle is on
    readerState,
    currentSegmentText: currentSegment?.text || null,
    documentId,
    onInterrupt: handleInterrupt,
    onStateChange: setReaderState,
    onAnswerReady: handleAnswerReady,
  });

  // Chapter click handler
  const handleChapterClick = useCallback(
    (chapter: Chapter) => {
      // Stop current playback
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
      setReaderState('READY');

      // Switch to new chapter
      setCurrentChapter(chapter);
    },
    []
  );

  // Fix hydration - don't render until mounted
  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">Loading...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-red-600">Error: {error}</div>
      </div>
    );
  }

  if (!doc || !currentChapter) {
    return <LoadingAnimation />;
  }

  // Check if we're currently in front matter (index 0, before actual chapters)
  const isInFrontMatter = currentChapter.index === 0;
  const firstContentChapter = doc.chapters.find(ch => ch.index === 1);

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Audio element (hidden) */}
      <audio ref={audioRefCallback} onEnded={handleAudioEnded} />

      {/* Left sidebar */}
      <ChapterList
        chapters={doc.chapters}
        currentChapterId={currentChapter.id}
        onChapterClick={handleChapterClick}
      />

      {/* Center reading area */}
      <div className="flex-1 flex flex-col">
        {/* Skip Intro Button (only show if in front matter) */}
        {isInFrontMatter && firstContentChapter && (
          <div className="bg-gradient-to-r from-blue-500 to-purple-500 px-6 py-3 flex items-center justify-between">
            <div className="text-white text-sm">
              <span className="font-semibold">📖 Front Matter</span>
              <span className="ml-2 opacity-90">You're reading the introduction</span>
            </div>
            <button
              onClick={() => handleChapterClick(firstContentChapter)}
              className="bg-white text-blue-600 font-semibold px-4 py-2 rounded-lg hover:bg-blue-50 transition-colors shadow-lg"
            >
              Skip to Chapter 1 →
            </button>
          </div>
        )}
        
        <ReadingArea
          chapter={currentChapter}
          paragraphs={doc.paragraphs}
          highlightedText={currentSegment?.text || null}
          audioRef={audioRef}
          readerState={readerState}
        />
      </div>

      {/* Right sidebar */}
      <QALog 
        items={qaLog} 
        onTextQuestion={handleTextQuestion}
        isProcessing={readerState === 'LISTENING' || readerState === 'ANSWERING'}
      />

      {/* Bottom bar */}
      <BottomBar
        state={readerState}
        isPlaying={isPlaying}
        currentChapterTitle={currentChapter.title}
        currentSegmentIndex={currentSegmentIndex}
        onPlayPause={handlePlayPause}
        onRepeatAnswer={lastAnswerAudio ? handleRepeatAnswer : undefined}
        vadActive={isPlaying || inConversationMode}
        vadDisabled={vadDisabled}
        onToggleVad={() => setVadDisabled(!vadDisabled)}
      />
    </div>
  );
}

