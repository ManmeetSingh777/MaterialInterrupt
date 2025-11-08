'use client';

interface Chapter {
  id: string;
  title: string;
  index: number;
  startParaIndex: number;
  endParaIndex: number;
}

interface ChapterListProps {
  chapters: Chapter[];
  currentChapterId: string | null;
  onChapterClick: (chapter: Chapter) => void;
}

export default function ChapterList({
  chapters,
  currentChapterId,
  onChapterClick,
}: ChapterListProps) {
  return (
    <div className="w-64 bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 h-screen flex flex-col">
      <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex-shrink-0">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          Chapters
        </h2>
      </div>
      
      <div className="flex-1 overflow-y-auto p-2">
        {chapters.map((chapter) => (
          <button
            key={chapter.id}
            onClick={() => onChapterClick(chapter)}
            className={`w-full text-left px-3 py-2 rounded mb-1 transition-colors ${
              chapter.id === currentChapterId
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-900 dark:text-blue-100'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <div className="text-sm font-medium truncate">{chapter.title}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

