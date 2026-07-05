import { useEffect, useRef, useState, useCallback } from 'react';
import { useReaderStore } from '@/store/readerStore';
import { useBookStore } from '@/store/bookStore';
import { paginateContent } from '@/services/documentService';
import { Highlighter, StickyNote } from 'lucide-react';

interface ReaderContentProps {
  bookId: string;
}

export default function ReaderContent({ bookId }: ReaderContentProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const {
    currentPage,
    totalPages,
    readingMode,
    fontSize,
    theme,
    setCurrentPage,
    setTotalPages,
  } = useReaderStore();
  const { getBookById, annotations } = useBookStore();
  const [pages, setPages] = useState<string[]>([]);
  const [showHighlightTooltip, setShowHighlightTooltip] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState({ x: 0, y: 0 });
  const [selectedText, setSelectedText] = useState('');
  const [turnDirection, setTurnDirection] = useState<'left' | 'right' | null>(null);

  const book = getBookById(bookId);
  const bookAnnotations = annotations.filter((a) => a.bookId === bookId);

  useEffect(() => {
    if (book) {
      const paginated = paginateContent(book.content, 1500);
      setPages(paginated);
      setTotalPages(paginated.length);
      if (book.currentPage > 0) {
        setCurrentPage(Math.min(book.currentPage, paginated.length));
      }
    }
  }, [book, setTotalPages, setCurrentPage]);

  const getThemeStyles = useCallback(() => {
    switch (theme) {
      case 'sepia':
        return {
          bg: 'bg-amber-50',
          text: 'text-amber-900',
        };
      case 'dark':
        return {
          bg: 'bg-ink-900',
          text: 'text-paper-100',
        };
      default:
        return {
          bg: 'bg-paper-50',
          text: 'text-ink-800',
        };
    }
  }, [theme]);

  const themeStyles = getThemeStyles();

  const handleTextSelection = useCallback(() => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      setTooltipPosition({
        x: rect.left + rect.width / 2,
        y: rect.top - 10,
      });
      setSelectedText(selection.toString());
      setShowHighlightTooltip(true);
    } else {
      setShowHighlightTooltip(false);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('mouseup', handleTextSelection);
    return () => document.removeEventListener('mouseup', handleTextSelection);
  }, [handleTextSelection]);

  const handlePageTurn = useCallback(
    (direction: 'next' | 'prev') => {
      if (readingMode !== 'paged') return;

      setTurnDirection(direction === 'next' ? 'right' : 'left');
      setTimeout(() => setTurnDirection(null), 400);

      if (direction === 'next' && currentPage < totalPages) {
        setCurrentPage(currentPage + 1);
      } else if (direction === 'prev' && currentPage > 1) {
        setCurrentPage(currentPage - 1);
      }
    },
    [readingMode, currentPage, totalPages, setCurrentPage]
  );

  const handlePageClick = useCallback(
    (e: React.MouseEvent) => {
      if (readingMode !== 'paged') return;

      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const width = rect.width;

      if (clickX < width * 0.2) {
        handlePageTurn('prev');
      } else if (clickX > width * 0.8) {
        handlePageTurn('next');
      }
    },
    [readingMode, handlePageTurn]
  );

  const handleScroll = useCallback(() => {
    if (readingMode !== 'scroll' || !contentRef.current) return;

    const container = contentRef.current;
    const scrollTop = container.scrollTop;
    const pageHeight = container.scrollHeight / totalPages;
    const newPage = Math.max(1, Math.min(totalPages, Math.floor(scrollTop / pageHeight) + 1));

    if (newPage !== currentPage) {
      setCurrentPage(newPage);
    }
  }, [readingMode, totalPages, currentPage, setCurrentPage]);

  const handleAddHighlight = useCallback(() => {
    setShowHighlightTooltip(false);
    const event = new CustomEvent('add-annotation', {
      detail: { type: 'highlight', text: selectedText, page: currentPage },
    });
    window.dispatchEvent(event);
    window.getSelection()?.removeAllRanges();
  }, [selectedText, currentPage]);

  const handleAddNote = useCallback(() => {
    setShowHighlightTooltip(false);
    const event = new CustomEvent('add-annotation', {
      detail: { type: 'note', text: selectedText, page: currentPage },
    });
    window.dispatchEvent(event);
    window.getSelection()?.removeAllRanges();
  }, [selectedText, currentPage]);

  const renderContentWithHighlights = useCallback(
    (content: string, pageNum: number) => {
      const pageAnnotations = bookAnnotations.filter(
        (a) => a.type === 'highlight' && a.page === pageNum
      );

      if (pageAnnotations.length === 0) {
        return <p className="whitespace-pre-wrap">{content}</p>;
      }

      let result: React.ReactNode[] = [];
      let lastIndex = 0;

      pageAnnotations.forEach((annotation, idx) => {
        const text = annotation.text;
        const foundIndex = content.indexOf(text, lastIndex);
        if (foundIndex !== -1) {
          if (foundIndex > lastIndex) {
            result.push(
              <span key={`text-${idx}`}>{content.substring(lastIndex, foundIndex)}</span>
            );
          }
          result.push(
            <span key={`highlight-${idx}`} className="highlight-annotation" title={annotation.content}>
              {text}
            </span>
          );
          lastIndex = foundIndex + text.length;
        }
      });

      if (lastIndex < content.length) {
        result.push(<span key="text-end">{content.substring(lastIndex)}</span>);
      }

      return <p className="whitespace-pre-wrap">{result.length > 0 ? result : content}</p>;
    },
    [bookAnnotations]
  );

  if (pages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 border-3 border-amber-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (readingMode === 'paged') {
    return (
      <div className="relative h-full flex items-center justify-center" onClick={handlePageClick}>
        <div className="absolute left-4 top-1/2 -translate-y-1/2 w-16 h-16 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity cursor-pointer text-ink-400 hover:text-ink-600">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </div>

        <div
          className={`relative w-full max-w-3xl mx-auto px-8 md:px-16 py-12 overflow-hidden ${
            turnDirection === 'right' ? 'page-turn-right' : turnDirection === 'left' ? 'page-turn-left' : ''
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className={`${themeStyles.bg} ${themeStyles.text} paper-texture rounded-xl shadow-paper p-8 md:p-12 min-h-[60vh]`}
            style={{ fontSize: `${fontSize}px`, lineHeight: '2' }}
          >
            <div className="reader-text max-w-none">
              {renderContentWithHighlights(pages[currentPage - 1] || '', currentPage)}
            </div>
          </div>

          <div className="text-center mt-6 text-sm text-ink-400">
            第 {currentPage} 页 / 共 {totalPages} 页
          </div>
        </div>

        <div className="absolute right-4 top-1/2 -translate-y-1/2 w-16 h-16 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity cursor-pointer text-ink-400 hover:text-ink-600">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </div>

        {showHighlightTooltip && (
          <div
            className="fixed z-50 flex items-center gap-1 px-2 py-1.5 bg-ink-800 rounded-lg shadow-soft-lg animate-scale-in"
            style={{
              left: tooltipPosition.x,
              top: tooltipPosition.y - 50,
              transform: 'translateX(-50%)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={handleAddHighlight}
              className="p-2 rounded-md hover:bg-ink-700 text-amber-light transition-colors"
              title="高亮批注"
            >
              <Highlighter size={18} />
            </button>
            <button
              onClick={handleAddNote}
              className="p-2 rounded-md hover:bg-ink-700 text-paper-100 transition-colors"
              title="添加感想"
            >
              <StickyNote size={18} />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={contentRef}
      className={`h-full overflow-y-auto scroll-smooth ${themeStyles.bg} ${themeStyles.text}`}
      onScroll={handleScroll}
    >
      <div className="max-w-3xl mx-auto px-6 md:px-8 py-16" style={{ fontSize: `${fontSize}px` }}>
        {pages.map((page, index) => (
          <div key={index} className="mb-16 reader-text">
            {renderContentWithHighlights(page, index + 1)}
          </div>
        ))}
        <div className="text-center text-sm text-ink-400 pb-8">
          —— 全书完 ——
        </div>
      </div>

      {showHighlightTooltip && (
        <div
          className="fixed z-50 flex items-center gap-1 px-2 py-1.5 bg-ink-800 rounded-lg shadow-soft-lg animate-scale-in"
          style={{
            left: tooltipPosition.x,
            top: tooltipPosition.y - 50,
            transform: 'translateX(-50%)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={handleAddHighlight}
            className="p-2 rounded-md hover:bg-ink-700 text-amber-light transition-colors"
            title="高亮批注"
          >
            <Highlighter size={18} />
          </button>
          <button
            onClick={handleAddNote}
            className="p-2 rounded-md hover:bg-ink-700 text-paper-100 transition-colors"
            title="添加感想"
          >
            <StickyNote size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
