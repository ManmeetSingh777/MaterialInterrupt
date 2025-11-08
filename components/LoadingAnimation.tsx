'use client';

import { useState, useEffect } from 'react';

const loadingMessages = [
  { icon: '📖', text: 'Opening your book...' },
  { icon: '🔍', text: 'Scanning pages...' },
  { icon: '🧠', text: 'Understanding content...' },
  { icon: '📚', text: 'Organizing chapters...' },
  { icon: '🎙️', text: 'Preparing voice synthesis...' },
  { icon: '✨', text: 'Almost ready...' },
];

export default function LoadingAnimation() {
  const [messageIndex, setMessageIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // Cycle through messages
    const messageInterval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % loadingMessages.length);
    }, 2000);

    // Smooth progress animation
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) return 95; // Cap at 95% until actual completion
        return prev + Math.random() * 3;
      });
    }, 200);

    return () => {
      clearInterval(messageInterval);
      clearInterval(progressInterval);
    };
  }, []);

  const currentMessage = loadingMessages[messageIndex];

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="text-center max-w-md px-8">
        {/* Animated Book Icon */}
        <div className="relative mb-8">
          <div className="text-8xl animate-bounce-slow">
            {currentMessage.icon}
          </div>
          {/* Floating particles */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="absolute w-2 h-2 bg-purple-500 rounded-full animate-ping-slow" style={{ top: '20%', left: '20%' }}></div>
            <div className="absolute w-2 h-2 bg-blue-500 rounded-full animate-ping-slower" style={{ top: '30%', right: '20%' }}></div>
            <div className="absolute w-2 h-2 bg-pink-500 rounded-full animate-ping-slowest" style={{ bottom: '20%', left: '30%' }}></div>
          </div>
        </div>

        {/* Loading Message */}
        <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-4 animate-fade-in">
          {currentMessage.text}
        </h2>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 mb-6 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-blue-500 rounded-full transition-all duration-500 ease-out relative"
            style={{ width: `${progress}%` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-30 animate-shimmer"></div>
          </div>
        </div>

        {/* Progress Percentage */}
        <p className="text-lg font-semibold text-purple-600 dark:text-purple-400 mb-4">
          {Math.floor(progress)}%
        </p>

        {/* Subtext */}
        <p className="text-sm text-gray-500 dark:text-gray-400 animate-pulse">
          This usually takes 30-60 seconds
        </p>

        {/* Animated dots */}
        <div className="flex justify-center gap-2 mt-6">
          <div className="w-3 h-3 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
          <div className="w-3 h-3 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
          <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
        </div>
      </div>

      {/* Custom animations */}
      <style jsx>{`
        @keyframes bounce-slow {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-20px);
          }
        }
        @keyframes ping-slow {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          75%, 100% {
            transform: scale(2.5);
            opacity: 0;
          }
        }
        @keyframes ping-slower {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          75%, 100% {
            transform: scale(3);
            opacity: 0;
          }
        }
        @keyframes ping-slowest {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          75%, 100% {
            transform: scale(2);
            opacity: 0;
          }
        }
        @keyframes shimmer {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-bounce-slow {
          animation: bounce-slow 2s ease-in-out infinite;
        }
        .animate-ping-slow {
          animation: ping-slow 2s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
        .animate-ping-slower {
          animation: ping-slower 2.5s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
        .animate-ping-slowest {
          animation: ping-slowest 3s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
        .animate-shimmer {
          animation: shimmer 2s infinite;
        }
        .animate-fade-in {
          animation: fade-in 0.5s ease-out;
        }
      `}</style>
    </div>
  );
}

