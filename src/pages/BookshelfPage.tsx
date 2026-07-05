import { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBookStore } from '@/stores/bookStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAnnotationStore } from '@/stores/annotationStore';
import { parseDocument, getFileType } from '@/services/parser';
import type { Book } from '@/types';
import { BookOpen, Upload, Settings, Clock, Hash, BookMarked, User, Image, X } from 'lucide-react';

export default function BookshelfPage() {
  const navigate = useNavigate();
  const { books, addBook, removeBook } = useBookStore();
  const settings = useSettingsStore();
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const annotations = useAnnotationStore((s) => s.annotations);
  const [showSettings, setShowSettings] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stats = {
    totalReadingTime: books.reduce((s, b) => s + b.totalReadingTime, 0),
    totalReadCount: books.reduce((s, b) => s + b.readCount, 0),
    totalBooks: books.length,
    totalAnnotations: annotations.length,
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}小时${m}分钟`;
    if (m > 0) return `${m}分钟`;
    return '不到1分钟';
  };

  const handleUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileType = getFileType(file.name);
    if (!fileType) {
      alert('不支持的文件格式，请上传 PDF、Word 或 EPUB 文件');
      return;
    }

    setUploading(true);
    try {
      const buffer = await file.arrayBuffer();
      const content = await parseDocument(buffer, fileType);

      const book: Book = {
        id: Date.now().toString(36),
        title: file.name.replace(/\.[^.]+$/, ''),
        author: '未知作者',
        coverUrl: '',
        fileType,
        totalPages: content.length,
        currentPage: 1,
        readCount: 0,
        totalReadingTime: 0,
        createdAt: new Date().toISOString(),
        toc: [],
        content,
        fileName: file.name,
      };

      addBook(book);
    } catch (err) {
      alert('文件解析失败，请重试');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [addBook]);

  const handleAvatarChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateSettings({ avatarUrl: reader.result as string });
    reader.readAsDataURL(file);
  }, [updateSettings]);

  const handleBgChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateSettings({ backgroundUrl: reader.result as string });
    reader.readAsDataURL(file);
  }, [updateSettings]);

  const progressPercent = (book: Book) => {
    if (book.totalPages <= 0) return 0;
    return Math.round((book.currentPage / book.totalPages) * 100);
  };

  return (
    <div
      className="min-h-screen relative"
      style={{
        backgroundImage: settings.backgroundUrl ? `url(${settings.backgroundUrl})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="absolute inset-0 bg-paper-warm/80 backdrop-blur-sm" />

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <header className="flex items-center justify-between mb-12 animate-fade-in">
          <div className="flex items-center gap-4">
            <label className="relative cursor-pointer group">
              <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-ink/20 shadow-lg transition-soft group-hover:shadow-xl">
                {settings.avatarUrl ? (
                  <img src={settings.avatarUrl} alt="avatar" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-sage-pale flex items-center justify-center">
                    <User className="w-8 h-8 text-sage" />
                  </div>
                )}
              </div>
              <div className="absolute inset-0 rounded-full bg-ink/0 group-hover:bg-ink/10 transition-soft flex items-center justify-center">
                <Image className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-soft" />
              </div>
              <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
            </label>
            <div>
              <h1 className="text-2xl font-serif font-bold text-ink">我的书架</h1>
              <p className="text-ink-muted text-sm">沉浸在阅读的世界里</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="cursor-pointer p-2 rounded-lg hover:bg-ink/5 transition-soft" title="更换背景">
              <Image className="w-5 h-5 text-ink-light" />
              <input type="file" accept="image/*" onChange={handleBgChange} className="hidden" />
            </label>
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-lg hover:bg-ink/5 transition-soft"
              title="设置"
            >
              <Settings className="w-5 h-5 text-ink-light" />
            </button>
          </div>
        </header>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mb-10 animate-slide-up">
          {[
            { icon: Clock, label: '累计阅读', value: formatTime(stats.totalReadingTime) },
            { icon: BookOpen, label: '阅读次数', value: `${stats.totalReadCount} 次` },
            { icon: BookMarked, label: '藏书数量', value: `${stats.totalBooks} 本` },
            { icon: Hash, label: '批注总数', value: `${stats.totalAnnotations} 条` },
          ].map((item, i) => (
            <div
              key={i}
              className="glass rounded-2xl p-5 text-center transition-soft hover:shadow-lg"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <item.icon className="w-6 h-6 text-sage mx-auto mb-2" />
              <div className="text-2xl font-serif font-bold text-ink">{item.value}</div>
              <div className="text-sm text-ink-muted mt-1">{item.label}</div>
            </div>
          ))}
        </div>

        {/* Upload Zone */}
        <div className="mb-10 animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <label
            className={`block border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-soft
              ${uploading ? 'border-sage bg-sage-pale/30' : 'border-ink/15 hover:border-sage/50 hover:bg-sage-pale/10'}`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.doc,.epub"
              onChange={handleUpload}
              className="hidden"
              disabled={uploading}
            />
            {uploading ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-sage border-t-transparent rounded-full animate-spin" />
                <span className="text-ink-light">正在解析文件...</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <Upload className="w-10 h-10 text-ink-muted" />
                <span className="text-ink-light font-medium">点击或拖拽上传书籍</span>
                <span className="text-ink-muted text-sm">支持 PDF、Word、EPUB 格式</span>
              </div>
            )}
          </label>
        </div>

        {/* Book Grid */}
        {books.length === 0 ? (
          <div className="text-center py-20 animate-fade-in">
            <BookOpen className="w-16 h-16 text-ink-muted/30 mx-auto mb-4" />
            <p className="text-ink-muted">书架空空如也，上传第一本书开始阅读吧</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {books.map((book, i) => (
              <div
                key={book.id}
                className="group relative animate-slide-up"
                style={{ animationDelay: `${0.4 + i * 0.05}s` }}
              >
                <div
                  className="glass rounded-2xl overflow-hidden cursor-pointer transition-soft hover:shadow-xl hover:-translate-y-1"
                  onClick={() => navigate(`/reader/${book.id}`)}
                >
                  {/* Cover */}
                  <div className="aspect-[3/4] bg-gradient-to-br from-sage-pale to-paper-dark flex items-center justify-center relative overflow-hidden">
                    {book.coverUrl ? (
                      <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center p-4">
                        <BookOpen className="w-12 h-12 text-sage/50 mx-auto mb-3" />
                        <span className="text-xs text-ink-muted uppercase tracking-wider">{book.fileType}</span>
                      </div>
                    )}
                    {/* Progress bar */}
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-ink/10">
                      <div
                        className="h-full bg-sage transition-all duration-500"
                        style={{ width: `${progressPercent(book)}%` }}
                      />
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4">
                    <h3 className="font-serif font-semibold text-ink truncate">{book.title}</h3>
                    <p className="text-sm text-ink-muted mt-1">{book.author}</p>
                    <div className="flex items-center justify-between mt-3 text-xs text-ink-muted">
                      <span>{progressPercent(book)}% 已读</span>
                      <span>已读 {book.readCount} 次</span>
                    </div>
                  </div>
                </div>

                {/* Delete button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeBook(book.id);
                  }}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/80 hover:bg-red-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-soft"
                >
                  <X className="w-3.5 h-3.5 text-ink-muted hover:text-red-500" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm animate-fade-in">
          <div className="glass rounded-2xl p-8 w-full max-w-md mx-4 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-serif font-bold text-ink">设置</h2>
              <button onClick={() => setShowSettings(false)} className="p-1 hover:bg-ink/5 rounded-lg transition-soft">
                <X className="w-5 h-5 text-ink-light" />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-ink-light mb-2">阅读模式</label>
                <div className="flex gap-2">
                  {(['scroll', 'pagination'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => updateSettings({ readingMode: mode })}
                      className={`flex-1 py-2 rounded-lg text-sm transition-soft ${
                        settings.readingMode === mode
                          ? 'bg-sage text-white'
                          : 'bg-ink/5 text-ink-light hover:bg-ink/10'
                      }`}
                    >
                      {mode === 'scroll' ? '上下滚动' : '左右翻页'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-ink-light mb-2">主题</label>
                <div className="flex gap-2">
                  {([
                    { key: 'light', label: '亮白', bg: '#FEFCF7' },
                    { key: 'warm', label: '暖黄', bg: '#F5F0E8' },
                    { key: 'dark', label: '暗色', bg: '#3D2B1F' },
                  ] as const).map((t) => (
                    <button
                      key={t.key}
                      onClick={() => updateSettings({ theme: t.key })}
                      className={`flex-1 py-2 rounded-lg text-sm transition-soft ${
                        settings.theme === t.key
                          ? 'ring-2 ring-sage ring-offset-2'
                          : 'hover:ring-1 hover:ring-ink/20'
                      }`}
                      style={{ backgroundColor: t.bg, color: t.key === 'dark' ? '#E8E0D0' : '#3D2B1F' }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-ink-light mb-2">AI API 配置</label>
                <input
                  type="password"
                  placeholder="API Key（可选）"
                  value={settings.aiApiKey}
                  onChange={(e) => updateSettings({ aiApiKey: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg bg-ink/5 text-ink placeholder:text-ink-muted/50 focus:outline-none focus:ring-2 focus:ring-sage/30 transition-soft text-sm"
                />
                <input
                  type="text"
                  placeholder="API Endpoint"
                  value={settings.aiApiEndpoint}
                  onChange={(e) => updateSettings({ aiApiEndpoint: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg bg-ink/5 text-ink placeholder:text-ink-muted/50 focus:outline-none focus:ring-2 focus:ring-sage/30 transition-soft text-sm mt-2"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}