'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { MicVAD } from '@ricky0123/vad-web';

type ReaderState = 'READING' | 'LISTENING' | 'ANSWERING' | 'READY';

interface UseVoiceInterruptOptions {
  enabled: boolean;
  readerState: ReaderState;
  currentSegmentText: string | null;
  documentId: string | null;
  onInterrupt: () => void;
  onStateChange: (state: ReaderState) => void;
  onAnswerReady: (audioUrl: string, answer: string, question: string) => void;
}

/**
 * Custom hook for voice interruption using VAD
 * - Detects speech continuously for >= 400ms before triggering
 * - Pauses audio, records question, sends to STT
 * - Calls /api/ask with context
 * - Generates TTS for answer
 * - Returns answer audio URL and text
 */
export function useVoiceInterrupt({
  enabled,
  readerState,
  currentSegmentText,
  documentId,
  onInterrupt,
  onStateChange,
  onAnswerReady,
}: UseVoiceInterruptOptions) {
  const vadRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const speechEndDelayRef = useRef<NodeJS.Timeout | null>(null);
  const [micPermissionGranted, setMicPermissionGranted] = useState(false);
  
  // Use refs to avoid recreating VAD on every state change
  const readerStateRef = useRef(readerState);
  const currentSegmentTextRef = useRef(currentSegmentText);
  const documentIdRef = useRef(documentId);
  
  // Update refs when props change
  useEffect(() => {
    readerStateRef.current = readerState;
    currentSegmentTextRef.current = currentSegmentText;
    documentIdRef.current = documentId;
  }, [readerState, currentSegmentText, documentId]);

  // Request microphone permission
  useEffect(() => {
    if (enabled && !micPermissionGranted) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then(() => setMicPermissionGranted(true))
        .catch((err) => {
          console.error('Microphone permission denied:', err);
        });
    }
  }, [enabled, micPermissionGranted]);

  // Play a subtle beep to indicate recording started
  const playBeep = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Subtle, short beep at 800Hz
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      // Quick fade in/out for smooth sound
      gainNode.gain.setValueAtTime(0, audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.3, audioContext.currentTime + 0.01);
      gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.1);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
      
      console.log('🔔 Beep played');
    } catch (err) {
      console.error('Failed to play beep:', err);
    }
  }, []);

  // Start recording
  const startRecording = useCallback(async () => {
    try {
      console.log('Starting recording...');
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        console.log('MediaRecorder stopped, processing audio...');
        // Clear timeout
        if (recordingTimeoutRef.current) {
          clearTimeout(recordingTimeoutRef.current);
          recordingTimeoutRef.current = null;
        }
        
        // Process the recorded audio
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await processRecording(audioBlob);
        
        // Stop all tracks
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      console.log('MediaRecorder started');
      
      // Play beep AFTER recording started (with small delay to ensure recording is ready)
      setTimeout(() => {
        playBeep();
      }, 100);
      
      // Automatically stop recording after 5 seconds
      recordingTimeoutRef.current = setTimeout(() => {
        console.log('⏰ Recording timeout (5s) - auto-stopping');
        console.log('   This will trigger MediaRecorder.onstop which processes the audio');
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 5000);
    } catch (err) {
      console.error('Failed to start recording:', err);
      alert('Failed to start recording: ' + err);
    }
  }, [playBeep]);

  // Stop recording
  const stopRecording = useCallback(() => {
    console.log('stopRecording called, state:', mediaRecorderRef.current?.state);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      console.log('Stopping MediaRecorder...');
      mediaRecorderRef.current.stop();
    }
  }, []);

  // Process recorded audio
  const processRecording = async (audioBlob: Blob) => {
    console.log('Processing recording, blob size:', audioBlob.size);
    console.log('Document ID:', documentIdRef.current);
    console.log('Current segment text:', currentSegmentTextRef.current ? currentSegmentTextRef.current.substring(0, 50) + '...' : 'NULL');
    
    if (!documentIdRef.current) {
      console.error('Cannot process recording: missing document ID');
      alert('Error: Document not loaded. Please refresh the page.');
      onStateChange('READY');
      return;
    }
    
    if (!currentSegmentTextRef.current) {
      console.error('Cannot process recording: no segment text available. Did you click Play first?');
      alert('Error: Please click Play to start reading before interrupting.');
      onStateChange('READY');
      return;
    }

    if (audioBlob.size < 1000) {
      console.error('❌ Audio blob too small (', audioBlob.size, 'bytes), probably no speech recorded');
      alert('No speech detected. Please speak after the beep and try again.');
      onStateChange('READY');
      return;
    }
    
    console.log('✅ Valid audio blob, proceeding with STT...');

    try {
      // 1. Send to STT
      console.log('⏱️ [STEP 1/3] Starting STT...');
      const sttStart = Date.now();
      
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');

      // Use Groq Whisper (fast, free) with OpenAI fallback
      const sttResponse = await fetch('/api/stt-groq', {
        method: 'POST',
        body: formData,
      });

      if (!sttResponse.ok) {
        const error = await sttResponse.text();
        console.error('STT failed:', error);
        throw new Error('STT failed');
      }

      const { text: question } = await sttResponse.json();
      const sttTime = Date.now() - sttStart;
      console.log(`✅ [STEP 1/3] STT completed in ${sttTime}ms`);
      console.log('🎤 Transcribed:', question);

      if (!question || question.trim().length === 0) {
        console.error('Empty transcription');
        onStateChange('READY');
        return;
      }

      // Remove punctuation and normalize
      const questionLower = question.toLowerCase().trim().replace(/[.,!?;]+$/, '');
      const questionWords = questionLower.split(/\s+/);
      
      // Check for PAUSE commands first (but not if it's a long question with "?")
      const pauseKeywords = ['pause', 'stop', 'wait', 'hold', 'hold on'];
      const matchedPauseKeyword = pauseKeywords.find(keyword => questionLower.includes(keyword));
      
      // Only treat as pause if:
      // 1. It matches a pause keyword AND
      // 2. It's either short (<=5 words) OR doesn't have a question mark
      const isShortPhrase = questionWords.length <= 5;
      const hasQuestionMark = question.includes('?');
      
      if (matchedPauseKeyword && (isShortPhrase || !hasQuestionMark)) {
        console.log(`⏸️ Pause command detected: "${question}"`);
        console.log(`   Matched keyword: "${matchedPauseKeyword}"`);
        console.log(`   Length: ${questionWords.length} words, Has '?': ${hasQuestionMark}`);
        onStateChange('READY');
        onAnswerReady('PAUSE_COMMAND', 'Paused', question);
        return;
      }
      
      // If it matched a pause keyword but is a real question, ignore the keyword
      if (matchedPauseKeyword) {
        console.log(`⚠️ Pause keyword "${matchedPauseKeyword}" found in question, but treating as real question (${questionWords.length} words, has '?': ${hasQuestionMark})`);
      }
      
      // Check for CONTINUE commands (only specific phrases to avoid false positives)
      const continueKeywords = [
        'continue', 'resume',
        'keep reading', 'keep going', 'go on', 'carry on',
        'ok', 'okay', 'alright'
      ];
      
      // If it's a real question (has "?"), don't treat as continue command even if it starts with "okay"
      const isRealQuestion = question.includes('?');
      
      // 1. Very short phrases (1-3 words) are likely continue commands or unclear speech
      if (questionWords.length <= 3 && !isRealQuestion) {
        // Common unclear STT transcriptions
        const unclearPhrases = ['thank you', 'thanks', 'you', 'yeah', 'yes', 'uh', 'um', 'yep', 'okay'];
        if (unclearPhrases.some(phrase => questionLower === phrase || questionLower.includes(phrase))) {
          console.log('⚠️ Short/unclear phrase:', question, '→ resuming');
          onStateChange('READY');
          onAnswerReady('CONTINUE_COMMAND', 'Resuming...', question);
          return;
        }
        
        // Check if any continue keyword appears in the phrase
        if (continueKeywords.some(keyword => questionLower.includes(keyword))) {
          console.log('✅ Continue command in short phrase:', question, '→ resuming');
          onStateChange('READY');
          onAnswerReady('CONTINUE_COMMAND', 'Resuming...', question);
          return;
        }
      }
      
      // 2. Check for continue keywords in longer phrases (but NOT if it's a real question)
      if (!isRealQuestion && continueKeywords.some(keyword => questionLower.includes(keyword))) {
        console.log('✅ Continue keyword detected:', question, '→ resuming');
        onStateChange('READY');
        onAnswerReady('CONTINUE_COMMAND', 'Resuming...', question);
        return;
      }
      
      // 3. If we get here, it's an actual question
      console.log('💬 Processing as question:', question);

      // 2 & 3. STREAMING PIPELINE: LLM → TTS → Audio
      console.log('⏱️ [STEP 2-3/3] Starting STREAMING pipeline (LLM → TTS → Audio)...');
      const llmStart = Date.now();
      
      // Get recent Q&A history
      const recentHistory = typeof window !== 'undefined' 
        ? (window as any).__qaHistory?.slice(-3) || [] 
        : [];

      // Get user's preferred voice
      const preferredVoice = (typeof window !== 'undefined' 
        ? localStorage.getItem('selectedVoice') || 'female2'
        : 'female2') as any;

      const cartesiaApiKey = process.env.NEXT_PUBLIC_CARTESIA_API_KEY;
      if (!cartesiaApiKey) {
        throw new Error('NEXT_PUBLIC_CARTESIA_API_KEY not configured');
      }

      onStateChange('ANSWERING');

      // Import and run streaming pipeline
      const { streamingQA } = await import('@/lib/streaming-qa');
      
      let firstAudioTime = 0;
      
      const answer = await streamingQA({
        documentId: documentIdRef.current!,
        query: question,
        segmentText: currentSegmentTextRef.current || '',
        conversationHistory: recentHistory,
        cartesiaApiKey,
        voiceId: preferredVoice,
        onTextUpdate: (partialAnswer) => {
          // DON'T update UI on every token - too many updates!
          // Just log progress
          console.log(`📝 Answer progress: ${partialAnswer.split(/\s+/).length} words...`);
        },
        onFirstAudio: () => {
          firstAudioTime = Date.now() - sttStart;
          console.log(`🎉 FIRST AUDIO in ${firstAudioTime}ms total!`);
          
          // ✨ SHOW ANSWER IN CHATBOX AS SOON AS AUDIO STARTS!
          // We'll update with partial answer, then update with full answer when complete
          onAnswerReady('', '...', question);
        },
        onSentenceComplete: (fullAnswerSoFar) => {
          // ✨ UPDATE CHATBOX WITH ACTUAL TEXT AS EACH SENTENCE COMPLETES!
          console.log(`💬 Updating UI with ${fullAnswerSoFar.split(/\s+/).length} words...`);
          onAnswerReady('', fullAnswerSoFar, question);
        },
      });

      const totalTime = Date.now() - sttStart;
      const llmTime = Date.now() - llmStart;
      console.log(`✅ COMPLETE PIPELINE in ${totalTime}ms (STT: ${sttTime}ms + Streaming: ${llmTime}ms)`);
      console.log(`   First audio: ${firstAudioTime}ms`);
      console.log(`   Answer: "${answer.substring(0, 100)}..."`);

      // No need to update UI again - onSentenceComplete already did it!
      // Just store in history

      // 4. Store in global history for next question
      if (typeof window !== 'undefined') {
        if (!(window as any).__qaHistory) {
          (window as any).__qaHistory = [];
        }
        (window as any).__qaHistory.push({ question, answer });
        // Keep only last 5 for memory efficiency
        if ((window as any).__qaHistory.length > 5) {
          (window as any).__qaHistory.shift();
        }
      }
    } catch (err) {
      console.error('Failed to process recording:', err);
      alert('Voice processing failed. Check console for details.');
      onStateChange('READY');
    }
  };

  // Initialize VAD
  useEffect(() => {
    if (!enabled || !micPermissionGranted || vadRef.current) return;

    console.log('🎙️ Initializing VAD - enabled:', enabled, '| mic permission:', micPermissionGranted);

    MicVAD.new({
      onSpeechStart: () => {
        console.log('🗣️ VAD: Speech detected - interrupting immediately');
        console.log('   Current state from ref:', readerStateRef.current);
        
        // Clear any pending speech end delay (user started speaking again)
        if (speechEndDelayRef.current) {
          clearTimeout(speechEndDelayRef.current);
          speechEndDelayRef.current = null;
          console.log('Cleared speech end delay - user still speaking');
        }
        
        // Allow interruptions in ANY state when VAD is enabled (conversation mode)
        // READING: interrupt the reading
        // READY: ask question or say "continue"
        // ANSWERING: interrupt the answer to ask follow-up
        // LISTENING: already listening, ignore (shouldn't happen)
        
        if (readerStateRef.current === 'LISTENING') {
          console.log('Already listening, ignoring duplicate trigger');
          return;
        }
        
        // Interrupt and start recording in all other states
        onInterrupt();
        onStateChange('LISTENING');
        startRecording();
        console.log('Started recording in state:', readerStateRef.current);
      },
      onSpeechEnd: () => {
        console.log('🤫 Speech paused - waiting 0.8s before stopping (in case user continues)');
        
        // Wait 0.8 seconds before actually stopping recording
        // This allows natural pauses between words/sentences while being responsive
        speechEndDelayRef.current = setTimeout(() => {
          console.log('✋ Speech ended (after 0.8s delay) - stopping recording');
          console.log('   This will trigger MediaRecorder.onstop which processes the audio');
          stopRecording();
          speechEndDelayRef.current = null;
        }, 800);
      },
      onVADMisfire: () => {
        console.log('VAD misfire');
      },
    })
      .then((vad) => {
        vadRef.current = vad;
        vad.start();
        console.log('VAD started');
      })
      .catch((err) => {
        console.error('Failed to initialize VAD:', err);
      });

    return () => {
      if (vadRef.current) {
        try {
          if (typeof vadRef.current.destroy === 'function') {
            vadRef.current.destroy();
          } else if (typeof vadRef.current.pause === 'function') {
            vadRef.current.pause();
          }
        } catch (err) {
          console.error('Failed to cleanup VAD:', err);
        }
        vadRef.current = null;
      }
      
      // Clear recording timeout on cleanup
      if (recordingTimeoutRef.current) {
        clearTimeout(recordingTimeoutRef.current);
        recordingTimeoutRef.current = null;
      }
      
      // Clear speech end delay on cleanup
      if (speechEndDelayRef.current) {
        clearTimeout(speechEndDelayRef.current);
        speechEndDelayRef.current = null;
      }
    };
  }, [enabled, micPermissionGranted, onInterrupt, onStateChange, startRecording, stopRecording]);

  // Handle state changes
  useEffect(() => {
    // When transitioning from LISTENING to ANSWERING, stop recording
    if (readerState === 'ANSWERING' && mediaRecorderRef.current) {
      stopRecording();
    }
  }, [readerState, stopRecording]);

  return {
    micPermissionGranted,
  };
}

