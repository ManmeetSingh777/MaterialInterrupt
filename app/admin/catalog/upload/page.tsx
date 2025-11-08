'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function UploadBookPage() {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFileChange = async (selectedFile: File) => {
    if (!selectedFile) return;

    // Validate file type
    const validTypes = ['application/pdf', 'application/epub+zip', 'application/x-epub+zip'];
    const isEpub = selectedFile.name.toLowerCase().endsWith('.epub');
    
    if (!validTypes.includes(selectedFile.type) && !isEpub) {
      alert('Please upload a PDF or EPUB file');
      return;
    }

    setFile(selectedFile);
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || 'Upload failed');
      }

      const data = await res.json();
      
      // Redirect to processing page
      router.push(`/admin/catalog/process/${data.documentId}`);
    } catch (error) {
      console.error('Upload error:', error);
      alert(error instanceof Error ? error.message : 'Upload failed');
      setUploading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <button
          onClick={() => router.back()}
          className="text-sm text-gray-600 hover:text-gray-900 mb-4 flex items-center gap-2"
        >
          ← Back
        </button>
        <h2 className="text-3xl font-bold text-gray-900">Upload New Book</h2>
        <p className="mt-2 text-sm text-gray-500">
          Upload a PDF or EPUB file to add it to the catalog
        </p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-8">
        {/* Upload Area */}
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
            dragActive
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <div className="space-y-4">
            <div className="flex justify-center">
              <svg
                className="h-16 w-16 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>

            {file ? (
              <div className="space-y-2">
                <div className="text-sm font-medium text-gray-900">{file.name}</div>
                <div className="text-xs text-gray-500">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB
                </div>
                <button
                  onClick={() => setFile(null)}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Remove
                </button>
              </div>
            ) : (
              <>
                <div className="text-gray-600">
                  <p className="text-lg font-medium">Drop your file here</p>
                  <p className="text-sm mt-1">or</p>
                </div>
                <label
                  htmlFor="file-upload"
                  className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer font-medium"
                >
                  Browse Files
                </label>
                <input
                  id="file-upload"
                  type="file"
                  accept=".pdf,.epub,application/pdf,application/epub+zip"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileChange(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />
                <p className="text-xs text-gray-500">
                  Supported formats: PDF, EPUB
                </p>
              </>
            )}
          </div>
        </div>

        {/* Upload Button */}
        {file && (
          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={() => router.back()}
              className="px-6 py-3 text-gray-700 hover:text-gray-900 font-medium"
            >
              Cancel
            </button>
            <button
              onClick={handleUpload}
              disabled={uploading}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {uploading ? 'Uploading...' : 'Upload & Process'}
            </button>
          </div>
        )}
      </div>

      {/* Info Box */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-blue-900 mb-2">📋 What happens next?</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Step 1-2: Text extraction & chapter detection (automatic)</li>
          <li>• Checkpoint 1: You review and approve chapters</li>
          <li>• Step 4-7: Summaries & deep analysis (automatic)</li>
          <li>• Checkpoint 2: You review summaries & analysis</li>
          <li>• Step 9: Audio generation (automatic)</li>
          <li>• Checkpoint 3: You test audio & Q&A, then publish</li>
        </ul>
      </div>
    </div>
  );
}

