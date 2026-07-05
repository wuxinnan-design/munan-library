import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useBookStore } from '@/stores/bookStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAnnotationStore } from '@/stores/annotationStore';
import { useSessionStore } from '@/stores/sessionStore';
import { respondToAnnotation, generateDailySummary, generateBookSummary, fuzzySearch, generateTOC } from '@/services/ai';
import type { Annotation, AnnotationType, SearchResult } from '@/types';
import {
  ArrowLeft, ChevronLeft, ChevronRight, List, Search, MessageSquare,
  Hash, Clock, BookOpen, X, GripVertical, Type, Sun, Moon
} from 'lucide-react';

function formatTimer(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export default function ReaderPage() {
  const { bookId } = useParams<{ bookId: string }>();
  const navigate = useNavigate();
  const book = useBookStore((s) => s.books.find((b) => b.id === bookId));
  const updateBook = useBookStore((s) => s.updateBook);
  const settings = useSettingsStore();
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const {
    annotations, addAnnotation, updateAnnotation,
    getBookAnnotations, getPageAnnotations,
  } = useAnnotationStore();
  const {
    activeSession, startSession, endSession, addAnnotationToSession,
  } = useSessionStore();

  // Reader state
  const [currentPage, setCurrentPage] = useState(book?.currentPage || 1);
  const [timerSeconds, setTimerSeconds] = useState(book?.totalReadingTime || 0);
  const [isReading, setIsReading] = useState(true);
  const [showToolbar, setShowToolbar] = useState(false);
  const [showToc, setShowToc] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showJump, setShowJump] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [showBookSummary, setShowBookSummary] = useState(false);

  // Annotation state
  const [annotationPanel, setAnnotationPanel] = useState<{
    visible: boolean;
    type: AnnotationType;
    selectedText: string;
    position: { x: number; y: number };
  }>({ visible: false, type: 'highlight', selectedText: '', position: { x: 0, y: 0 } });
  const [noteInput, setNoteInput] = useState('');
  const [selectedColor, setSelectedColor] = useState('highlight-yellow');
  const [aiResponding, setAiResponding] = useState(false);
  const [aiResponse, setAiResponse] = useState('');
  const [currentAnnotationId, setCurrentAnnotationId] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  // Summary state
  const [dailySummary, setDailySummary] = useState('');
  const [bookSummary, setBookSummary] = useState('');
  const [loadingSummary, setLoadingSummary] = useState(false);

  const toolbarTimerRef = useRef<ReturnType<typeof setTimeout>>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const dragOffset = useRef({ x: 0, y: 0 });

  const annotationTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isLastPage = book ? currentPage >= book.totalPages : false;
  const currentPageAnnotations = book ? getPageAnnotations(book.id, currentPage) : [];

  // Theme backgrounds
  const themeBg = {
    light: '#FEFCF7',
    warm: '#F5F0E8',
    dark: '#2A1F18',
  };
  const themeText = settings.theme === 'dark' ? '#D4C8B8' : '#3D2B1F';

  // Start session on mount
  useEffect(() => {
    if (!book) return;
    startSession(book.id);
    return () => {
      if (annotationTimerRef.current) clearInterval(annotationTimerRef.current);
    };
  }, []);

  // Timer
  useEffect(() => {
    if (!isReading) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isReading]);

  // Save progress periodically
  useEffect(() => {
    if (!book) return;
    const interval = setInterval(() => {
      updateBook(book.id, {
        currentPage,
        totalReadingTime: timerSeconds,
      });
    }, 5000);
    return () => clearInterval(interval);
  }, [book, currentPage, timerSeconds]);

  // Auto-hide toolbar
  const showToolbarTemp = useCallback(() => {
    setShowToolbar(true);
    if (toolbarTimerRef.current) clearTimeout(toolbarTimerRef.current);
    toolbarTimerRef.current = setTimeout(() => setShowToolbar(false), 4000);
  }, []);

  // Page navigation
  const goToPage = useCallback((page: number) => {
    if (!book) return;
    const p = Math.max(1, Math.min(book.totalPages, page));
    setCurrentPage(p);
    setShowJump(false);
    setShowToc(false);
  }, [book]);

  const prevPage = useCallback(() => goToPage(currentPage - 1), [currentPage, goToPage]);
  const nextPage = useCallback(() => goToPage(currentPage + 1), [currentPage, goToPage]);

  // Text selection handler
  const handleTextSelect = useCallback(() => {
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    if (!text || text.length < 2) return;

    const range = selection?.getRangeAt(0);
    const rect = range?.getBoundingClientRect();
    if (!rect) return;

    setAnnotationPanel({
      visible: true,
      type: 'highlight',
      selectedText: text,
      position: {
        x: Math.min(rect.right + 20, window.innerWidth - 380),
        y: Math.max(rect.top - 50, 80),
      },
    });
    setNoteInput('');
    setAiResponse('');
    setCurrentAnnotationId(null);
    showToolbarTemp();
  }, [showToolbarTemp]);

  // Page note handler
  const openPageNote = useCallback(() => {
    setAnnotationPanel({
      visible: true,
      type: 'page_note',
      selectedText: '',
      position: {
        x: window.innerWidth - 380,
        y: 120,
      },
    });
    setNoteInput('');
    setAiResponse('');
    setCurrentAnnotationId(null);
    showToolbarTemp();
  }, [showToolbarTemp]);

  // Submit annotation
  const submitAnnotation = useCallback(async () => {
    if (!book || !noteInput.trim()) return;

    const annotation: Annotation = {
      id: Date.now().toString(36),
      bookId: book.id,
      page: currentPage,
      type: annotationPanel.type,
      text: annotationPanel.selectedText || `第${currentPage}页感想`,
      note: noteInput.trim(),
      color: selectedColor,
      createdAt: new Date().toISOString(),
    };

    addAnnotation(annotation);
    addAnnotationToSession(annotation.id);
    setCurrentAnnotationId(annotation.id);

    // AI response
    if (settings.aiApiKey) {
      setAiResponding(true);
      setAiResponse('');
      try {
        const context = book.content[currentPage - 1]?.text.slice(0, 500) || '';
        const response = await respondToAnnotation(noteInput.trim(), context, {
          apiKey: settings.aiApiKey,
          endpoint: settings.aiApiEndpoint,
        });
        if (response) {
          setAiResponse(response);
          updateAnnotation(annotation.id, { aiResponse: response });
        }
      } catch {
        // ignore
      }
      setAiResponding(false);
    }

    setNoteInput('');
  }, [book, currentPage, noteInput, annotationPanel, selectedColor, settings, addAnnotation, addAnnotationToSession, updateAnnotation]);

  // End reading
  const handleEndReading = useCallback(async () => {
    if (!book) return;
    setIsReading(false);

    updateBook(book.id, {
      currentPage,
      totalReadingTime: timerSeconds,
    });

    const session = activeSession;
    if (!session) {
      navigate('/');
      return;
    }

    // Check if book is completed
    const completed = isLastPage;

    endSession(completed);

    if (completed) {
      updateBook(book.id, { readCount: book.readCount + 1 });
    }

    // Generate daily summary
    if (settings.aiApiKey) {
      setLoadingSummary(true);
      setShowSummary(true);
      try {
        const sessionAnnotations = annotations.filter((a) =>
          session.annotationIds.includes(a.id)
        );
        const summary = await generateDailySummary(
          { ...session, duration: timerSeconds - (book.totalReadingTime || 0) },
          sessionAnnotations,
          { apiKey: settings.aiApiKey, endpoint: settings.aiApiEndpoint }
        );
        setDailySummary(summary || getDefaultDailySummary(sessionAnnotations));
      } catch {
        setDailySummary(getDefaultDailySummary(
          annotations.filter((a) => session.annotationIds.includes(a.id))
        ));
      }
      setLoadingSummary(false);

      if (completed) {
        setShowBookSummary(true);
        try {
          const allBookAnnotations = getBookAnnotations(book.id);
          const summary = await generateBookSummary(allBookAnnotations, {
            apiKey: settings.aiApiKey,
            endpoint: settings.aiApiEndpoint,
          });
          setBookSummary(summary || getDefaultBookSummary(allBookAnnotations));
        } catch {
          setBookSummary(getDefaultBookSummary(getBookAnnotations(book.id)));
        }
      }
    } else {
      navigate('/');
    }
  }, [book, currentPage, timerSeconds, activeSession, isLastPage, settings, annotations, endSession, updateBook, navigate, getBookAnnotations]);

  // Search
  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim() || !book) return;
    setSearching(true);
    try {
      const results = await fuzzySearch(searchQuery, book.content, {
        apiKey: settings.aiApiKey,
        endpoint: settings.aiApiEndpoint,
      });
      setSearchResults(results);
    } catch {
      setSearchResults([]);
    }
    setSearching(false);
  }, [searchQuery, book, settings]);

  // Generate TOC
  const handleGenerateToc = useCallback(async () => {
    if (!book) return;
    if (book.toc.length > 0) {
      setShowToc(true);
      return;
    }
    if (settings.aiApiKey && settings.aiApiKey.trim()) {
      try {
        const toc = await generateTOC(book.content, {
          apiKey: settings.aiApiKey,
          endpoint: settings.aiApiEndpoint,
        });
        if (toc.length > 0) {
          updateBook(book.id, { toc });
        }
      } catch {
        // ignore
      }
    }
    setShowToc(true);
  }, [book, settings]);

  // Panel drag
  const handlePanelDragStart = useCallback((e: React.MouseEvent) => {
    isDragging.current = true;
    const rect = panelRef.current?.getBoundingClientRect();
    if (rect) {
      dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !panelRef.current) return;
      const x = Math.max(0, Math.min(window.innerWidth - 360, e.clientX - dragOffset.current.x));
      const y = Math.max(60, Math.min(window.innerHeight - 100, e.clientY - dragOffset.current.y));
      panelRef.current.style.left = `${x}px`;
      panelRef.current.style.top = `${y}px`;
      panelRef.current.style.right = 'auto';
    };
    const handleMouseUp = () => {
      isDragging.current = false;
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  if (!book) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper-warm">
        <div className="text-center">
          <BookOpen className="w-16 h-16 text-ink-muted/30 mx-auto mb-4" />
          <p className="text-ink-muted">书籍未找到</p>
          <button onClick={() => navigate('/')} className="mt-4 text-sage hover:underline">
            返回书架
          </button>
        </div>
      </div>
    );
  }

  const currentContent = book.content[currentPage - 1];

  function getDefaultDailySummary(sessionAnnotations: Annotation[]): string {
    return `今日阅读时长：${formatTimer(timerSeconds - (book?.totalReadingTime || 0))}\n批注数量：${sessionAnnotations.length} 条\n\n你今天的阅读很充实，继续保持！`;
  }

  function getDefaultBookSummary(bookAnnotations: Annotation[]): string {
    return `全书批注总数：${bookAnnotations.length} 条\n\n恭喜你读完了这本书！你的思考和感悟是阅读中最宝贵的财富。`;
  }

  return (
    <div
      className="reader-fullscreen flex flex-col"
      style={{ background: themeBg[settings.theme], color: themeText }}
      onMouseMove={showToolbarTemp}
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (annotationPanel.visible && !target.closest?.('.annotation-panel')) {
          // keep panel open
        }
      }}
    >
      {/* Main Content Area */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* Left click zone - pagination mode */}
        {settings.readingMode === 'pagination' && (
          <div
            className="absolute left-0 top-0 bottom-0 w-[40px] z-20 cursor-pointer group flex items-center justify-center"
            onClick={prevPage}
          >
            <ChevronLeft className="w-6 h-6 text-ink/20 group-hover:text-ink/50 opacity-0 group-hover:opacity-100 transition-soft" />
          </div>
        )}

        {/* Right click zone - pagination mode */}
        {settings.readingMode === 'pagination' && (
          <div
            className="absolute right-0 top-0 bottom-0 w-[40px] z-20 cursor-pointer group flex items-center justify-center"
            onClick={nextPage}
          >
            <ChevronRight className="w-6 h-6 text-ink/20 group-hover:text-ink/50 opacity-0 group-hover:opacity-100 transition-soft" />
          </div>
        )}

        {/* Reading Content */}
        <div
          className="flex-1 overflow-y-auto px-6 md:px-12 lg:px-20 py-8"
          onMouseUp={handleTextSelect}
        >
          <div className="max-w-[720px] mx-auto">
            {settings.readingMode === 'scroll' ? (
              /* Scroll mode - show all content */
              <div className="reader-content" style={{ fontSize: `${settings.fontSize}px` }}>
                {book.content.map((page) => (
                  <div
                    key={page.page}
                    id={`page-${page.page}`}
                    className="mb-8"
                    dangerouslySetInnerHTML={{ __html: page.html }}
                  />
                ))}
              </div>
            ) : (
              /* Pagination mode */
              <div
                key={currentPage}
                className="reader-content page-flip-in min-h-[calc(100vh-160px)]"
                style={{ fontSize: `${settings.fontSize}px` }}
              >
                {currentContent && (
                  <div dangerouslySetInnerHTML={{ __html: currentContent.html }} />
                )}
                <div className="text-center text-ink-muted/50 mt-12 text-sm">
                  — {currentPage} / {book.totalPages} —
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Toolbar */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-30 transition-all duration-300 ${
          showToolbar ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
        }`}
      >
        <div
          className="glass-dark mx-auto max-w-[720px] rounded-t-2xl px-4 py-3 flex items-center justify-between"
          style={{ color: '#D4C8B8' }}
        >
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="p-2 hover:bg-white/10 rounded-lg transition-soft">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => updateSettings({ readingMode: settings.readingMode === 'scroll' ? 'pagination' : 'scroll' })}
              className="p-2 hover:bg-white/10 rounded-lg transition-soft text-xs"
              title={settings.readingMode === 'scroll' ? '切换翻页模式' : '切换滚动模式'}
            >
              {settings.readingMode === 'scroll' ? <BookOpen className="w-4 h-4" /> : <Type className="w-4 h-4" />}
            </button>
            <button
              onClick={() => {
                if (settings.theme === 'warm') updateSettings({ theme: 'light' });
                else if (settings.theme === 'light') updateSettings({ theme: 'dark' });
                else updateSettings({ theme: 'warm' });
              }}
              className="p-2 hover:bg-white/10 rounded-lg transition-soft"
            >
              {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {settings.readingMode === 'pagination' && (
              <button
                onClick={() => setShowJump(true)}
                className="px-3 py-1.5 text-sm hover:bg-white/10 rounded-lg transition-soft"
              >
                <Hash className="w-3.5 h-3.5 inline mr-1" />
                {currentPage}/{book.totalPages}
              </button>
            )}
            <span className="text-sm font-mono px-2">
              <Clock className="w-3.5 h-3.5 inline mr-1" />
              {formatTimer(timerSeconds)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={handleGenerateToc} className="p-2 hover:bg-white/10 rounded-lg transition-soft" title="目录">
              <List className="w-4 h-4" />
            </button>
            <button onClick={() => setShowSearch(true)} className="p-2 hover:bg-white/10 rounded-lg transition-soft" title="搜索">
              <Search className="w-4 h-4" />
            </button>
            <button onClick={openPageNote} className="p-2 hover:bg-white/10 rounded-lg transition-soft" title="整页批注">
              <MessageSquare className="w-4 h-4" />
            </button>
            <button
              onClick={handleEndReading}
              className="ml-2 px-4 py-1.5 bg-accent-rose/80 hover:bg-accent-rose text-white rounded-lg text-sm transition-soft"
            >
              结束阅读
            </button>
          </div>
        </div>
      </div>

      {/* Annotation Panel */}
      {annotationPanel.visible && (
        <div
          ref={panelRef}
          className="annotation-panel fixed z-40 w-[340px] glass rounded-2xl shadow-xl overflow-hidden animate-slide-left"
          style={{ right: '20px', top: `${annotationPanel.position.y}px` }}
        >
          {/* Drag handle */}
          <div
            className="flex items-center justify-between px-4 py-3 bg-ink/5 cursor-grab active:cursor-grabbing"
            onMouseDown={handlePanelDragStart}
          >
            <div className="flex items-center gap-2">
              <GripVertical className="w-4 h-4 text-ink-muted" />
              <span className="text-sm font-medium text-ink-light">
                {annotationPanel.type === 'highlight' ? '高亮批注' : '整页感想'}
              </span>
            </div>
            <button
              onClick={() => setAnnotationPanel((p) => ({ ...p, visible: false }))}
              className="p-1 hover:bg-ink/10 rounded-lg transition-soft"
            >
              <X className="w-4 h-4 text-ink-muted" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            {/* Selected text display */}
            {annotationPanel.selectedText && (
              <div className="text-sm text-ink-muted bg-ink/5 rounded-lg p-3 max-h-24 overflow-y-auto italic">
                "{annotationPanel.selectedText}"
              </div>
            )}

            {/* Color picker for highlights */}
            {annotationPanel.type === 'highlight' && (
              <div className="flex gap-2">
                {[
                  { cls: 'highlight-yellow', color: '#FFEB96', label: '黄' },
                  { cls: 'highlight-green', color: '#B4DCB4', label: '绿' },
                  { cls: 'highlight-blue', color: '#AAD2F0', label: '蓝' },
                  { cls: 'highlight-pink', color: '#F0BEBE', label: '粉' },
                ].map((c) => (
                  <button
                    key={c.cls}
                    onClick={() => setSelectedColor(c.cls)}
                    className={`w-8 h-8 rounded-full transition-soft ${
                      selectedColor === c.cls ? 'ring-2 ring-sage ring-offset-2' : ''
                    }`}
                    style={{ backgroundColor: c.color }}
                    title={c.label}
                  />
                ))}
              </div>
            )}

            {/* Note input */}
            <textarea
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="写下你的感想..."
              className="w-full h-24 px-3 py-2 rounded-lg bg-ink/5 text-ink placeholder:text-ink-muted/50 focus:outline-none focus:ring-2 focus:ring-sage/30 resize-none text-sm transition-soft"
            />

            {/* Submit */}
            <button
              onClick={submitAnnotation}
              disabled={!noteInput.trim() || aiResponding}
              className="w-full py-2 bg-sage hover:bg-sage-light text-white rounded-lg text-sm transition-soft disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {aiResponding ? 'AI正在回应...' : '提交批注'}
            </button>

            {/* AI Response */}
            {(aiResponding || aiResponse) && (
              <div className="bg-sage-pale/30 rounded-lg p-3 animate-slide-up">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-5 h-5 rounded-full bg-sage flex items-center justify-center">
                    <span className="text-white text-xs">AI</span>
                  </div>
                  <span className="text-xs text-sage font-medium">阅读伴侣</span>
                </div>
                {aiResponding ? (
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-sage rounded-full animate-pulse-subtle" />
                    <div className="w-2 h-2 bg-sage rounded-full animate-pulse-subtle" style={{ animationDelay: '0.2s' }} />
                    <div className="w-2 h-2 bg-sage rounded-full animate-pulse-subtle" style={{ animationDelay: '0.4s' }} />
                  </div>
                ) : (
                  <p className="text-sm text-ink-light leading-relaxed">{aiResponse}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOC Sidebar */}
      {showToc && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={() => setShowToc(false)} />
          <div className="relative w-72 max-w-[80vw] h-full glass animate-slide-right overflow-y-auto">
            <div className="p-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-serif font-bold text-ink">目录</h3>
              <button onClick={() => setShowToc(false)} className="p-1 hover:bg-ink/5 rounded-lg">
                <X className="w-4 h-4 text-ink-muted" />
              </button>
            </div>
            <div className="p-3">
              {book.toc.length > 0 ? (
                book.toc.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => goToPage(item.page)}
                    className="block w-full text-left px-3 py-2 rounded-lg text-sm text-ink-light hover:bg-sage-pale/30 transition-soft"
                    style={{ paddingLeft: `${12 + item.level * 16}px` }}
                  >
                    {item.title}
                    <span className="text-ink-muted text-xs ml-2">p{item.page}</span>
                  </button>
                ))
              ) : (
                <div className="text-center py-8 text-ink-muted text-sm">
                  {settings.aiApiKey ? '点击"生成目录"让AI自动提取' : '暂无目录，配置AI API后可自动生成'}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Search Modal */}
      {showSearch && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setShowSearch(false)} />
          <div className="relative w-full max-w-lg mx-4 glass rounded-2xl shadow-xl animate-slide-up overflow-hidden">
            <div className="p-4 border-b border-ink/10 flex items-center gap-3">
              <Search className="w-5 h-5 text-ink-muted" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="搜索书中内容..."
                className="flex-1 bg-transparent text-ink placeholder:text-ink-muted/50 focus:outline-none text-sm"
                autoFocus
              />
              <button
                onClick={handleSearch}
                disabled={searching}
                className="px-3 py-1.5 bg-sage text-white rounded-lg text-sm transition-soft hover:bg-sage-light disabled:opacity-50"
              >
                {searching ? '搜索中...' : '搜索'}
              </button>
              <button onClick={() => setShowSearch(false)} className="p-1 hover:bg-ink/5 rounded-lg">
                <X className="w-4 h-4 text-ink-muted" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-3">
              {searchResults.length === 0 && !searching ? (
                <p className="text-center py-8 text-ink-muted text-sm">
                  {settings.aiApiKey ? '输入关键词搜索书中内容' : '输入关键词进行本地搜索'}
                </p>
              ) : (
                searchResults.map((r, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      goToPage(r.page);
                      setShowSearch(false);
                    }}
                    className="block w-full text-left p-3 rounded-lg hover:bg-sage-pale/20 transition-soft"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-sage font-medium">第 {r.page} 页</span>
                      <span className="text-xs text-ink-muted">{Math.round(r.relevance * 100)}% 匹配</span>
                    </div>
                    <p className="text-sm text-ink-light line-clamp-2">{r.excerpt}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Page Jump Modal */}
      {showJump && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setShowJump(false)} />
          <div className="relative glass rounded-2xl p-6 w-64 animate-slide-up">
            <h3 className="text-lg font-serif font-bold text-ink mb-4">跳转到</h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={book.totalPages}
                defaultValue={currentPage}
                className="flex-1 px-3 py-2 rounded-lg bg-ink/5 text-ink text-center focus:outline-none focus:ring-2 focus:ring-sage/30 text-sm"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') goToPage(Number((e.target as HTMLInputElement).value));
                }}
                autoFocus
                id="page-jump-input"
              />
              <span className="text-ink-muted text-sm">/ {book.totalPages}</span>
            </div>
            <button
              onClick={() => {
                const input = document.getElementById('page-jump-input') as HTMLInputElement;
                goToPage(Number(input?.value));
              }}
              className="w-full mt-3 py-2 bg-sage text-white rounded-lg text-sm hover:bg-sage-light transition-soft"
            >
              跳转
            </button>
          </div>
        </div>
      )}

      {/* Daily Summary Modal */}
      {showSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative glass rounded-2xl p-8 max-w-lg w-full mx-4 animate-slide-up max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-serif font-bold text-ink">今日阅读总结</h2>
              <button
                onClick={() => { setShowSummary(false); navigate('/'); }}
                className="p-1 hover:bg-ink/5 rounded-lg"
              >
                <X className="w-5 h-5 text-ink-muted" />
              </button>
            </div>

            {loadingSummary ? (
              <div className="flex items-center justify-center py-12">
                <div className="flex gap-2">
                  <div className="w-3 h-3 bg-sage rounded-full animate-pulse-subtle" />
                  <div className="w-3 h-3 bg-sage rounded-full animate-pulse-subtle" style={{ animationDelay: '0.2s' }} />
                  <div className="w-3 h-3 bg-sage rounded-full animate-pulse-subtle" style={{ animationDelay: '0.4s' }} />
                </div>
              </div>
            ) : (
              <div className="text-ink-light leading-relaxed whitespace-pre-wrap text-sm">
                {dailySummary}
              </div>
            )}

            {showBookSummary && (
              <div className="mt-6 pt-6 border-t border-ink/10">
                <h3 className="text-lg font-serif font-bold text-ink mb-4">全书完读总结</h3>
                <div className="text-ink-light leading-relaxed whitespace-pre-wrap text-sm">
                  {bookSummary}
                </div>
              </div>
            )}

            <button
              onClick={() => { setShowSummary(false); navigate('/'); }}
              className="w-full mt-6 py-2.5 bg-sage text-white rounded-lg text-sm hover:bg-sage-light transition-soft"
            >
              返回书架
            </button>
          </div>
        </div>
      )}
    </div>
  );
}