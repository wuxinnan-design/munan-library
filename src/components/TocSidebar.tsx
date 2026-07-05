import { useEffect, useState } from 'react';
import { X, BookOpen, Sparkles } from 'lucide-react';
import { useReaderStore } from '@/store/readerStore';
import { useBookStore } from '@/store/bookStore';
import { generateTableOfContents } from '@/services/aiService';
import type { Chapter } from '@/types';

interface TocSidebarProps {
  bookId: string;
}

export default function TocSidebar({ bookId }: TocSidebarProps) {
  const { showToc, currentPage, setCurrentPage, toggleToc } = useReaderStore();
  const { getBookById, chapters, addChapters, updateBook } = useBookStore();
  const [isGenerating, setIsGenerating] = useState(false);

  const book = getBookById(bookId);
  const bookChapters = chapters.filter((c) => c.bookId === bookId);

  const handleGenerateToc = async () => {
    if (!book) return;
    setIsGenerating(true);

    setTimeout(() => {
      const generatedChapters = generateTableOfContents(book.content, book.totalPages);
      const bookChapters = generatedChapters.map((c) => ({ ...c, bookId }));
      addChapters(bookChapters);
      updateBook(bookId, { hasGeneratedToc: true });
      setIsGenerating(false);
    }, 1500);
  };

  const handleChapterClick = (page: number) => {
    setCurrentPage(page);
    toggleToc();
  };

  useEffect(() => {
    if (book && !book.hasGeneratedToc && bookChapters.length === 0) {
      handleGenerateToc();
    }
  }, [book?.id]);

  if (!showToc) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm animate-fade-in"
        onClick={toggleToc}
      />
      <div className="fixed left-0 top-0 bottom-0 z-50 w-80 max-w-[85vw] bg-paper-50 shadow-soft-lg animate-slide-in-left flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-paper-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-accent/10 flex items-center justify-center">
              <BookOpen size={20} className="text-amber-accent" />
            </div>
            <div>
              <h3 className="font-serif font-semibold text-ink-800">目录</h3>
              <p className="text-xs text-ink-500">{book?.title}</p>
            </div>
          </div>
          <button
            onClick={toggleToc}
            className="p-2 rounded-lg hover:bg-paper-200 text-ink-500 hover:text-ink-700 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {isGenerating ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="relative">
                <div className="w-12 h-12 rounded-full border-2 border-amber-accent/20" />
                <div className="absolute inset-0 w-12 h-12 rounded-full border-2 border-transparent border-t-amber-accent animate-spin" />
              </div>
              <p className="mt-4 text-ink-600 font-medium">AI 正在生成目录</p>
              <p className="text-sm text-ink-500 mt-1">通读全文并提取章节标题...</p>
            </div>
          ) : bookChapters.length > 0 ? (
            <div className="space-y-1">
              {bookChapters.map((chapter) => (
                <button
                  key={chapter.id}
                  onClick={() => handleChapterClick(chapter.startPage)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl transition-all duration-200 group ${
                    currentPage >= chapter.startPage &&
                    currentPage < (bookChapters[bookChapters.indexOf(chapter) + 1]?.startPage || Infinity)
                      ? 'bg-amber-accent/10 text-amber-accent'
                      : 'hover:bg-paper-200/50 text-ink-700'
                  }`}
                  style={{ paddingLeft: `${12 + (chapter.level - 1) * 16}px` }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium truncate">
                      {chapter.title}
                    </span>
                    <span className="text-xs text-ink-400 flex-shrink-0 ml-2">
                      第{chapter.startPage}页
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-ink-500">暂无目录</p>
              <button
                onClick={handleGenerateToc}
                className="mt-4 px-4 py-2 bg-amber-accent text-white rounded-xl text-sm hover:bg-amber-light transition-colors flex items-center gap-2 mx-auto"
              >
                <Sparkles size={16} />
                AI 生成目录
              </button>
            </div>
          )}
        </div>

        {book?.hasGeneratedToc && (
          <div className="p-4 border-t border-paper-200">
            <button
              onClick={handleGenerateToc}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-sm text-sage-mid hover:text-sage-dark hover:bg-sage-dark/5 rounded-xl transition-colors"
            >
              <Sparkles size={16} />
              重新生成目录
            </button>
          </div>
        )}
      </div>
    </>
  );
}
