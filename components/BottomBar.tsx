'use client';

type ReaderState = 'READING' | 'LISTENING' | 'ANSWERING' | 'READY';

interface BottomBarProps {
  state: ReaderState;
  isPlaying: boolean;
  currentChapterTitle: string | null;
  currentSegmentIndex: number;
  onPlayPause: () => void;
  onRepeatAnswer?: () => void;
  vadActive?: boolean; // Whether VAD is listening for speech
  vadDisabled?: boolean; // Test toggle to disable VAD
  onToggleVad?: () => void; // Callback to toggle VAD
}

export default function BottomBar({
  state,
  isPlaying,
  currentChapterTitle,
  currentSegmentIndex,
  onPlayPause,
  onRepeatAnswer,
  vadActive = false,
  vadDisabled = false,
  onToggleVad,
}: BottomBarProps) {
  const getStateText = () => {
    switch (state) {
      case 'READING':
        return 'Reading... (Say "pause" to stop)';
      case 'LISTENING':
        return 'Listening...';
      case 'ANSWERING':
        return 'Answering...';
      case 'READY':
        return 'Say "continue" or press Play';
      default:
        return 'Ready';
    }
  };

  const getStateColor = () => {
    switch (state) {
      case 'READING':
        return 'text-green-600 dark:text-green-400';
      case 'LISTENING':
        return 'text-blue-600 dark:text-blue-400';
      case 'ANSWERING':
        return 'text-purple-600 dark:text-purple-400';
      case 'READY':
        return 'text-gray-600 dark:text-gray-400';
      default:
        return 'text-gray-600 dark:text-gray-400';
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-950 border-t border-gray-200 dark:border-gray-800 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button
            onClick={onPlayPause}
            disabled={state === 'ANSWERING'}
            className="p-3 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 dark:disabled:bg-gray-600 text-white transition-colors"
          >
            {isPlaying ? (
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          <div className="flex flex-col">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {currentChapterTitle} • Segment {currentSegmentIndex}
            </div>
            <div className={`text-sm font-medium ${getStateColor()}`}>
              {getStateText()}
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {/* VAD active indicator */}
          {vadActive && state !== 'LISTENING' && (
            <div className="flex items-center space-x-2 px-3 py-1 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-full">
              <svg className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
              </svg>
              <span className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Say "pause" to ask
              </span>
            </div>
          )}
          
          {/* Recording indicator */}
          {state === 'LISTENING' && (
            <div className="flex items-center space-x-2">
              <div className="flex space-x-1">
                <div className="w-2 h-8 bg-blue-500 rounded animate-pulse" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-8 bg-blue-500 rounded animate-pulse" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-8 bg-blue-500 rounded animate-pulse" style={{ animationDelay: '300ms' }}></div>
              </div>
              <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                Listening...
              </span>
            </div>
          )}

          {onRepeatAnswer && (
            <button
              onClick={onRepeatAnswer}
              className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
            >
              Repeat Answer
            </button>
          )}

          {/* VAD Disable Toggle (for testing in noisy environments) */}
          {onToggleVad && (
            <button
              onClick={onToggleVad}
              className={`px-3 py-2 text-xs font-medium rounded transition-colors ${
                vadDisabled
                  ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-300 dark:border-red-700'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700'
              }`}
              title="Toggle to disable voice interrupt for testing in noisy environments"
            >
              VAD: {vadDisabled ? 'OFF' : 'ON'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

