import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useBookStore } from '@/store/bookStore';
import { useUserStore } from '@/store/userStore';
import { useReaderStore } from '@/store/readerStore';
import ReaderContent from '@/components/ReaderContent';
import BottomToolbar from '@/components/BottomToolbar';
import TocSidebar from '@/components/TocSidebar';
import SearchPanel from '@/components/SearchPanel';
import AIChatPanel from '@/components/AIChatPanel';
import FloatingAnnotationBar from '@/components/FloatingAnnotationBar';
import SummaryModal from '@/components/SummaryModal';

export default function Reader() {
  const { bookId } = useParams<{ bookId: string }>();
  const navigate = useNavigate();
  const { getBookById, updateBook, annotations, getBookAnnotations, incrementReadCount } = useBookStore();
  const { addReadTime, incrementBooksRead } = useUserStore();
  const {
    currentPage,
    totalPages,
    isReading,
    setIsReading,
    currentTime,
    setCurrentTime,
    resetReader,
  } = useReaderStore();

  const [showSummary, setShowSummary] = useState(false);
  const [summaryType, setSummaryType] = useState<'daily' | 'bookComplete'>('daily');
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [sessionPages, setSessionPages] = useState(0);
  const timerRef = useRef<number | null>(null);
  const prevPageRef = useRef(1);

  const book = bookId ? getBookById(bookId) : undefined;
  const bookAnnotations = bookId ? getBookAnnotations(bookId) : [];

  const formatTime = useCallback((seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const startTimer = useCallback(() => {
    if (timerRef.current) return;
    timerRef.current = window.setInterval(() => {
      setCurrentTime(currentTime + 1);
    }, 1000);
  }, [currentTime, setCurrentTime]);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const handleToggleReading = useCallback(() => {
    if (isReading) {
      stopTimer();
      setIsReading(false);
    } else {
      setIsReading(true);
      if (sessionStartTime === null) {
        setSessionStartTime(Date.now());
      }
    }
  }, [isReading, stopTimer, setIsReading, sessionStartTime]);

  const handleEndReading = useCallback(() => {
    stopTimer();
    setIsReading(false);

    const totalSessionTime = currentTime;
    const pagesRead = Math.abs(currentPage - prevPageRef.current + sessionPages);

    if (bookId && totalSessionTime > 0) {
      const book = getBookById(bookId);
      if (book) {
        updateBook(bookId, {
          totalReadTime: book.totalReadTime + totalSessionTime,
          currentPage,
          lastReadAt: new Date().toISOString(),
        });
      }
      addReadTime(totalSessionTime);
    }

    setSummaryType('daily');
    setShowSummary(true);
  }, [stopTimer, setIsReading, currentTime, currentPage, sessionPages, bookId, getBookById, updateBook, addReadTime]);

  useEffect(() => {
    if (currentPage !== prevPageRef.current) {
      setSessionPages((prev) => prev + Math.abs(currentPage - prevPageRef.current));
      prevPageRef.current = currentPage;
    }
  }, [currentPage]);

  useEffect(() => {
    if (book && book.currentPage > 0) {
      prevPageRef.current = book.currentPage;
    }
  }, [book?.id]);

  useEffect(() => {
    if (isReading) {
      startTimer();
    }
    return () => stopTimer();
  }, [isReading, startTimer, stopTimer]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isReading) {
        stopTimer();
        setIsReading(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isReading, stopTimer, setIsReading]);

  useEffect(() => {
    if (totalPages > 0 && currentPage >= totalPages && isReading) {
      stopTimer();
      setIsReading(false);

      if (bookId) {
        const book = getBookById(bookId);
        if (book) {
          updateBook(bookId, {
            totalReadTime: book.totalReadTime + currentTime,
            currentPage: totalPages,
            lastReadAt: new Date().toISOString(),
          });
          incrementReadCount(bookId);
        }
        addReadTime(currentTime);
      }

      incrementBooksRead();
      setSummaryType('bookComplete');
      setShowSummary(true);
    }
  }, [currentPage, totalPages, isReading, bookId, getBookById, updateBook, addReadTime, incrementReadCount, incrementBooksRead, stopTimer, setIsReading, currentTime]);

  const handleSummaryClose = () => {
    setShowSummary(false);
    if (summaryType === 'daily') {
      navigate('/');
      resetReader();
    }
  };

  const handleBack = () => {
    if (isReading) {
      stopTimer();
      setIsReading(false);
      if (bookId && currentTime > 0) {
        const book = getBookById(bookId);
        if (book) {
          updateBook(bookId, {
            totalReadTime: book.totalReadTime + currentTime,
            currentPage,
            lastReadAt: new Date().toISOString(),
          });
        }
        addReadTime(currentTime);
      }
    }
    navigate('/');
    resetReader();
  };

  useEffect(() => {
    return () => {
      stopTimer();
      resetReader();
    };
  }, [stopTimer, resetReader]);

  if (!book || !bookId) {
    return (
      <div className="min-h-screen bg-paper-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-ink-600 mb-4">未找到这本书</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-2 bg-amber-accent text-white rounded-xl hover:bg-amber-light transition-colors"
          >
            返回书架
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-paper-100 overflow-hidden">
      <div className="glass-effect border-b border-paper-200/60 px-4 py-3 flex-shrink-0">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleBack}
              className="p-2 rounded-xl hover:bg-paper-200/60 text-ink-600 hover:text-ink-800 transition-colors"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="font-serif font-semibold text-ink-800 text-sm md:text-base truncate max-w-[200px] md:max-w-md">
                {book.title}
              </h1>
              <p className="text-xs text-ink-500">{book.author}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isReading && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 rounded-full">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-xs text-green-600 font-medium">阅读中</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden">
        <ReaderContent bookId={bookId} />
        <FloatingAnnotationBar bookId={bookId} />
      </div>

      <BottomToolbar
        formatTime={formatTime}
        currentTime={currentTime}
        isReading={isReading}
        onToggleReading={handleToggleReading}
        onEndReading={handleEndReading}
      />

      <TocSidebar bookId={bookId} />
      <SearchPanel bookId={bookId} />
      <AIChatPanel bookId={bookId} />

      <SummaryModal
        isOpen={showSummary}
        onClose={handleSummaryClose}
        type={summaryType}
        stats={{
          totalTime: currentTime,
          pagesRead: sessionPages || 1,
          annotations: bookAnnotations.length,
          readCount: (book?.readCount || 0) + 1,
        }}
        annotationTexts={bookAnnotations.map((a) => ({
          content: a.content || a.text,
          type: a.type,
        }))}
      />
    </div>
  );
}
