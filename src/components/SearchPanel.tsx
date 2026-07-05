import { useState, useEffect } from 'react';
import { X, Search, Sparkles, ArrowRight } from 'lucide-react';
import { useReaderStore } from '@/store/readerStore';
import { useBookStore } from '@/store/bookStore';
import { fuzzySearch } from '@/services/aiService';

interface SearchPanelProps {
  bookId: string;
}

export default function SearchPanel({ bookId }: SearchPanelProps) {
  const { showSearch, searchQuery, setSearchQuery, setCurrentPage, toggleSearch } = useReaderStore();
  const { getBookById } = useBookStore();
  const [results, setResults] = useState<Array<{ page: number; text: string; highlight: string }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [aiSearchMode, setAiSearchMode] = useState(false);

  const book = getBookById(bookId);

  useEffect(() => {
    if (!book || !searchQuery.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(() => {
      setIsSearching(true);
      setTimeout(() => {
        const searchResults = fuzzySearch(searchQuery, book.content, book.totalPages);
        setResults(searchResults);
        setIsSearching(false);
      }, 500);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, book]);

  const handleResultClick = (page: number) => {
    setCurrentPage(page);
    toggleSearch();
  };

  const highlightText = (text: string) => {
    if (!searchQuery.trim()) return text;
    const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="bg-amber-soft text-ink-800 px-0.5 rounded">
          {part}
        </mark>
      ) : (
        <span key={i}>{part}</span>
      )
    );
  };

  if (!showSearch) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm animate-fade-in"
        onClick={toggleSearch}
      />
      <div className="fixed top-0 right-0 bottom-0 z-50 w-96 max-w-[90vw] bg-paper-50 shadow-soft-lg animate-slide-in-right flex flex-col">
        <div className="p-5 border-b border-paper-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-sage-dark/10 flex items-center justify-center">
              <Search size={20} className="text-sage-dark" />
            </div>
            <h3 className="font-serif font-semibold text-ink-800">搜索</h3>
            <button
              onClick={toggleSearch}
              className="ml-auto p-2 rounded-lg hover:bg-paper-200 text-ink-500 hover:text-ink-700 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="relative">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索内容..."
              className="w-full pl-12 pr-4 py-3 bg-white border border-paper-200 rounded-xl outline-none focus:ring-2 focus:ring-amber-accent/30 focus:border-amber-accent/50 text-ink-700 transition-all"
              autoFocus
            />
          </div>

          <button
            onClick={() => setAiSearchMode(!aiSearchMode)}
            className={`mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm transition-all ${
              aiSearchMode
                ? 'bg-sage-dark text-white'
                : 'bg-sage-dark/10 text-sage-dark hover:bg-sage-dark/20'
            }`}
          >
            <Sparkles size={16} />
            AI 智能搜索
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {isSearching ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="relative">
                <div className="w-10 h-10 rounded-full border-2 border-sage-dark/20" />
                <div className="absolute inset-0 w-10 h-10 rounded-full border-2 border-transparent border-t-sage-dark animate-spin" />
              </div>
              <p className="mt-4 text-ink-600">
                {aiSearchMode ? 'AI 正在分析内容...' : '搜索中...'}
              </p>
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-ink-500 mb-2">
                找到 {results.length} 个结果
              </p>
              {results.map((result, index) => (
                <button
                  key={index}
                  onClick={() => handleResultClick(result.page)}
                  className="w-full text-left p-4 bg-white rounded-xl hover:shadow-soft transition-all duration-200 group"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs px-2 py-0.5 bg-amber-accent/10 text-amber-accent rounded-full font-medium">
                      第 {result.page} 页
                    </span>
                    <ArrowRight size={16} className="text-ink-300 group-hover:text-amber-accent group-hover:translate-x-1 transition-all" />
                  </div>
                  <p className="text-sm text-ink-600 leading-relaxed line-clamp-3">
                    {highlightText(result.text)}
                  </p>
                </button>
              ))}
            </div>
          ) : searchQuery.trim() ? (
            <div className="text-center py-12">
              <p className="text-ink-500">未找到相关内容</p>
              {aiSearchMode && (
                <p className="text-sm text-ink-400 mt-2">
                  试试用更口语化的描述提问
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <Search size={32} className="mx-auto text-ink-300 mb-3" />
              <p className="text-ink-500">输入关键词开始搜索</p>
              {aiSearchMode && (
                <p className="text-sm text-ink-400 mt-2">
                  AI 模式支持自然语言提问
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
