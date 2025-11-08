'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface UploadCardProps {
  onSuccess?: (documentId: string) => void;
}

export default function UploadCard({ onSuccess }: UploadCardProps = {}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Upload failed');
      }

      const { documentId } = await response.json();
      
      if (onSuccess) {
        onSuccess(documentId);
      } else {
        router.push(`/documents/${documentId}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setUploading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-12 text-center hover:border-blue-500 dark:hover:border-blue-400 transition-colors">
        <input
          type="file"
          accept=".pdf,.epub,application/pdf,application/epub+zip"
          onChange={handleFileChange}
          disabled={uploading}
          className="hidden"
          id="pdf-upload"
        />
        <label
          htmlFor="pdf-upload"
          className={`cursor-pointer flex flex-col items-center ${
            uploading ? 'opacity-50' : ''
          }`}
        >
          <svg
            className="w-16 h-16 text-gray-400 dark:text-gray-600 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
          <p className="text-xl font-medium text-gray-700 dark:text-gray-300 mb-2">
            {uploading ? 'Uploading...' : 'Drop your PDF or EPUB here or click to upload'}
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Max 50MB, text-based PDFs and EPUBs work best
          </p>
        </label>
      </div>
      
      {error && (
        <div className="mt-4 p-4 bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-700 text-red-700 dark:text-red-400 rounded">
          {error}
        </div>
      )}
    </div>
  );
}

