'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import UploadCard from '@/components/UploadCard';

interface Document {
  id: string;
  title: string;
  filename: string;
  createdAt: string;
  _count?: {
    chapters: number;
  };
}

export default function Home() {
  const router = useRouter();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLibrary, setShowLibrary] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const response = await fetch('/api/documents');
      if (response.ok) {
        const data = await response.json();
        setDocuments(data);
      }
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentClick = (docId: string) => {
    router.push(`/documents/${docId}`);
  };

  const handleUploadSuccess = (docId: string) => {
    // Navigate to the new document
    router.push(`/documents/${docId}`);
  };

  const handleDelete = async (docId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this book?')) return;

    try {
      const response = await fetch(`/api/documents/${docId}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        fetchDocuments();
      }
    } catch (error) {
      console.error('Failed to delete document:', error);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <div className="max-w-7xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-600 mb-4">
            📚 Voice PDF Reader
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300">
            Your personal AI audiobook library with voice interaction
          </p>
        </div>

        {/* Upload Box - Directly Shown */}
        <div className="flex justify-center mb-8">
          <div className="w-full max-w-2xl">
            <UploadCard onSuccess={handleUploadSuccess} />
          </div>
        </div>

        {/* Document Library */}
        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent"></div>
            <p className="mt-4 text-gray-600 dark:text-gray-300">Loading your library...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-8xl mb-6">📖</div>
            <h2 className="text-2xl font-semibold text-gray-700 dark:text-gray-200 mb-2">
              No books yet
            </h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              Upload your first PDF to get started
            </p>
          </div>
        ) : (
          <div>
            <h2 className="text-3xl font-bold text-gray-800 dark:text-gray-100 mb-6">
              My Library ({documents.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => handleDocumentClick(doc.id)}
                  className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer transform hover:scale-105 overflow-hidden group"
                >
                  <div className="bg-gradient-to-br from-purple-500 to-blue-500 h-32 flex items-center justify-center">
                    <span className="text-6xl">📕</span>
                  </div>
                  <div className="p-6">
                    <h3 className="font-bold text-xl text-gray-800 dark:text-gray-100 mb-2 line-clamp-2">
                      {doc.title}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                      {doc.filename}
                    </p>
                    {doc._count && (
                      <p className="text-sm text-purple-600 dark:text-purple-400 mb-3">
                        {doc._count.chapters} chapters
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-400">
                        {new Date(doc.createdAt).toLocaleDateString()}
                      </p>
                      <button
                        onClick={(e) => handleDelete(doc.id, e)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700 text-sm font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

