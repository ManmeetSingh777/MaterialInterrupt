'use client';

import { useEffect, useRef, useState } from 'react';

interface QAItem {
  question: string;
  answer: string;
  timestamp: number;
}

interface QALogProps {
  items: QAItem[];
  onTextQuestion?: (question: string) => void;
  isProcessing?: boolean;
}

export default function QALog({ items, onTextQuestion, isProcessing }: QALogProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [textInput, setTextInput] = useState('');
  
  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [items]);
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (textInput.trim() && onTextQuestion && !isProcessing) {
      onTextQuestion(textInput.trim());
      setTextInput('');
    }
  };

  return (
    <div className="w-80 bg-gray-50 dark:bg-gray-900 border-l border-gray-200 dark:border-gray-800 flex flex-col overflow-hidden" style={{ height: 'calc(100vh - 80px)' }}>
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 flex-shrink-0">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Q&A Chat
        </h2>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Voice or type your questions
        </p>
      </div>
      
      {/* Messages area - flexible, scrollable */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
        {items.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Your questions will appear here
          </p>
        ) : (
          <>
            {items.map((item) => (
              <div key={item.timestamp} className="space-y-2">
                <div className="bg-blue-100 dark:bg-blue-900/30 p-3 rounded-lg">
                  <div className="text-xs font-medium text-blue-900 dark:text-blue-300 mb-1">
                    You asked:
                  </div>
                  <div className="text-sm text-gray-800 dark:text-gray-200">
                    {item.question}
                  </div>
                </div>
                
                <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                    Reader:
                  </div>
                  <div className="text-sm text-gray-800 dark:text-gray-200">
                    {item.answer}
                  </div>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </>
        )}
      </div>
      
      {/* Text input area - always visible at bottom, fixed position */}
      {onTextQuestion && (
        <div className="border-t border-gray-200 dark:border-gray-800 p-4 bg-gray-50 dark:bg-gray-900 flex-shrink-0">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Type your question..."
              disabled={isProcessing}
              className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!textInput.trim() || isProcessing}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 dark:disabled:bg-gray-600 text-white text-sm font-medium rounded-lg transition-colors disabled:cursor-not-allowed flex-shrink-0"
            >
              {isProcessing ? (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

