import { useState } from 'react';
import {
  BookOpen,
  Search,
  List,
  Settings,
  Play,
  Pause,
  Layout,
  AlignLeft,
  Minus,
  Plus,
  Sun,
  Moon,
  Coffee,
  LogOut,
  Type,
  ChevronsLeftRight,
} from 'lucide-react';
import { useReaderStore } from '@/store/readerStore';
import type { ReadingMode } from '@/types';

interface BottomToolbarProps {
  formatTime: (seconds: number) => string;
  currentTime: number;
  isReading: boolean;
  onToggleReading: () => void;
  onEndReading: () => void;
}

export default function BottomToolbar({
  formatTime,
  currentTime,
  isReading,
  onToggleReading,
  onEndReading,
}: BottomToolbarProps) {
  const {
    currentPage,
    totalPages,
    readingMode,
    fontSize,
    theme,
    toggleToc,
    toggleSearch,
    toggleAIChat,
    toggleAnnotationBar,
    showAnnotationBar,
    setReadingMode,
    setFontSize,
    setTheme,
  } = useReaderStore();

  const [showSettings, setShowSettings] = useState(false);
  const [showJumpInput, setShowJumpInput] = useState(false);
  const [jumpPage, setJumpPage] = useState('');

  const handleJumpSubmit = () => {
    const page = parseInt(jumpPage);
    if (page >= 1 && page <= totalPages) {
      useReaderStore.getState().setCurrentPage(page);
      setShowJumpInput(false);
      setJumpPage('');
    }
  };

  const themes = [
    { id: 'light', label: '明亮', icon: Sun },
    { id: 'sepia', label: '护眼', icon: Coffee },
    { id: 'dark', label: '夜间', icon: Moon },
  ];

  return (
    <>
      <div className="glass-effect border-t border-paper-200/60 px-4 py-3">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              onClick={toggleToc}
              className="p-2.5 rounded-xl hover:bg-paper-200/60 text-ink-600 hover:text-ink-800 transition-all duration-200"
              title="目录"
            >
              <List size={20} />
            </button>
            <button
              onClick={toggleSearch}
              className="p-2.5 rounded-xl hover:bg-paper-200/60 text-ink-600 hover:text-ink-800 transition-all duration-200"
              title="搜索"
            >
              <Search size={20} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-paper-100/80 rounded-xl">
              <span className="text-sm font-mono text-ink-700 min-w-[70px] text-center">
                {formatTime(currentTime)}
              </span>
              <button
                onClick={onToggleReading}
                className={`p-2 rounded-lg transition-all duration-200 ${
                  isReading
                    ? 'bg-amber-accent text-white hover:bg-amber-light'
                    : 'bg-paper-200 text-ink-600 hover:bg-paper-300'
                }`}
                title={isReading ? '暂停计时' : '开始计时'}
              >
                {isReading ? <Pause size={16} /> : <Play size={16} />}
              </button>
            </div>

            <div
              className="flex items-center gap-2 px-3 py-2 bg-paper-100/60 rounded-xl cursor-pointer hover:bg-paper-200/60 transition-colors"
              onClick={() => setShowJumpInput(true)}
            >
              <span className="text-sm text-ink-600">
                {currentPage} / {totalPages}
              </span>
              <ChevronsLeftRight size={14} className="text-ink-400" />
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={toggleAIChat}
              className="p-2.5 rounded-xl hover:bg-sage-dark/10 text-sage-mid hover:text-sage-dark transition-all duration-200"
              title="AI 助手"
            >
              <BookOpen size={20} />
            </button>

            <button
              onClick={toggleAnnotationBar}
              className={`p-2.5 rounded-xl transition-all duration-200 ${
                showAnnotationBar
                  ? 'bg-amber-accent/10 text-amber-accent'
                  : 'hover:bg-paper-200/60 text-ink-600 hover:text-ink-800'
              }`}
              title="批注栏"
            >
              <Type size={20} />
            </button>

            <div className="relative">
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="p-2.5 rounded-xl hover:bg-paper-200/60 text-ink-600 hover:text-ink-800 transition-all duration-200"
                title="设置"
              >
                <Settings size={20} />
              </button>

              {showSettings && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowSettings(false)}
                  />
                  <div className="absolute bottom-full right-0 mb-3 w-72 bg-white rounded-2xl shadow-soft-lg overflow-hidden animate-scale-in z-50">
                    <div className="p-4 border-b border-paper-200">
                      <p className="text-sm font-medium text-ink-700 mb-3">阅读模式</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setReadingMode('paged' as ReadingMode)}
                          className={`flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl transition-all ${
                            readingMode === 'paged'
                              ? 'bg-amber-accent/10 text-amber-accent'
                              : 'bg-paper-100 text-ink-500 hover:bg-paper-200'
                          }`}
                        >
                          <Layout size={20} />
                          <span className="text-xs">翻页</span>
                        </button>
                        <button
                          onClick={() => setReadingMode('scroll' as ReadingMode)}
                          className={`flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl transition-all ${
                            readingMode === 'scroll'
                              ? 'bg-amber-accent/10 text-amber-accent'
                              : 'bg-paper-100 text-ink-500 hover:bg-paper-200'
                          }`}
                        >
                          <AlignLeft size={20} />
                          <span className="text-xs">滚动</span>
                        </button>
                      </div>
                    </div>

                    <div className="p-4 border-b border-paper-200">
                      <p className="text-sm font-medium text-ink-700 mb-3">字号</p>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setFontSize(Math.max(14, fontSize - 2))}
                          className="p-2 rounded-lg bg-paper-100 hover:bg-paper-200 text-ink-600 transition-colors"
                        >
                          <Minus size={18} />
                        </button>
                        <div className="flex-1 text-center">
                          <span className="text-lg font-serif text-ink-700">{fontSize}px</span>
                        </div>
                        <button
                          onClick={() => setFontSize(Math.min(28, fontSize + 2))}
                          className="p-2 rounded-lg bg-paper-100 hover:bg-paper-200 text-ink-600 transition-colors"
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    </div>

                    <div className="p-4">
                      <p className="text-sm font-medium text-ink-700 mb-3">主题</p>
                      <div className="flex gap-2">
                        {themes.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => setTheme(t.id as any)}
                            className={`flex-1 flex flex-col items-center gap-1.5 py-3 rounded-xl transition-all ${
                              theme === t.id
                                ? 'bg-amber-accent/10 text-amber-accent'
                                : 'bg-paper-100 text-ink-500 hover:bg-paper-200'
                            }`}
                          >
                            <t.icon size={20} />
                            <span className="text-xs">{t.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              onClick={onEndReading}
              className="flex items-center gap-1.5 px-4 py-2.5 ml-2 rounded-xl bg-sage-dark text-white hover:bg-sage-mid transition-all duration-200"
              title="结束阅读"
            >
              <LogOut size={18} />
              <span className="text-sm font-medium">结束</span>
            </button>
          </div>
        </div>
      </div>

      {showJumpInput && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 w-80 shadow-soft-lg animate-scale-in">
            <h3 className="text-lg font-serif font-semibold text-ink-800 mb-4">跳转到页码</h3>
            <div className="flex gap-3">
              <input
                type="number"
                min={1}
                max={totalPages}
                value={jumpPage}
                onChange={(e) => setJumpPage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleJumpSubmit()}
                placeholder={`1 - ${totalPages}`}
                className="flex-1 px-4 py-2.5 bg-paper-100 rounded-xl outline-none focus:ring-2 focus:ring-amber-accent/50 text-ink-700"
                autoFocus
              />
              <button
                onClick={handleJumpSubmit}
                className="px-5 py-2.5 bg-amber-accent text-white rounded-xl hover:bg-amber-light transition-colors font-medium"
              >
                跳转
              </button>
            </div>
            <button
              onClick={() => {
                setShowJumpInput(false);
                setJumpPage('');
              }}
              className="mt-4 w-full py-2 text-sm text-ink-500 hover:text-ink-700 transition-colors"
            >
              取消
            </button>
          </div>
        </div>
      )}
    </>
  );
}
