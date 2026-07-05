import { useNavigate } from 'react-router-dom';
import { BookOpen, Clock, Trash2 } from 'lucide-react';
import { useBookStore } from '@/store/bookStore';
import type { Book } from '@/types';

interface BookCardProps {
  book: Book;
  onDelete: (id: string) => void;
}

function BookCard({ book, onDelete }: BookCardProps) {
  const navigate = useNavigate();
  const progress = Math.min(100, (book.currentPage / book.totalPages) * 100);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h${minutes}m`;
    return `${minutes}分钟`;
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return `${days}天前`;
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  return (
    <div
      className="group relative bg-white/70 backdrop-blur-sm rounded-2xl overflow-hidden shadow-soft hover:shadow-soft-lg transition-all duration-300 hover:-translate-y-1 cursor-pointer"
      onClick={() => navigate(`/reader/${book.id}`)}
    >
      <div className="relative p-4 pb-3">
        <div className="flex gap-4">
          <div className="relative flex-shrink-0 w-20 h-28 rounded-lg overflow-hidden shadow-md group-hover:shadow-lg transition-shadow">
            {book.coverImage ? (
              <img
                src={book.coverImage}
                alt={book.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-ink-700 to-ink-900 flex items-center justify-center">
                <BookOpen size={24} className="text-amber-accent/60" />
              </div>
            )}
            <div className="absolute top-0 left-0 w-1.5 h-full bg-black/20" />
          </div>

          <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
            <div>
              <h3 className="font-serif font-semibold text-ink-800 text-base leading-tight truncate">
                {book.title}
              </h3>
              <p className="text-xs text-ink-500 mt-1 truncate">
                {book.author}
              </p>
              <span className="inline-block mt-2 px-2 py-0.5 text-xs bg-paper-200/60 text-ink-600 rounded-full">
                {book.format.toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-ink-500">
              <Clock size={12} />
              <span>{formatTime(book.totalReadTime)}</span>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-xs text-ink-500 mb-1.5">
            <span>第 {book.currentPage} / {book.totalPages} 页</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 bg-paper-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-accent to-amber-light rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {book.lastReadAt && (
          <p className="text-xs text-ink-400 mt-3 text-right">
            上次阅读：{formatDate(book.lastReadAt)}
          </p>
        )}
      </div>

      {book.readCount > 0 && (
        <div className="absolute top-3 right-3 px-2 py-0.5 bg-sage-dark/90 text-white text-xs rounded-full">
          已读 {book.readCount} 遍
        </div>
      )}

      <button
        className="absolute top-3 right-3 p-1.5 rounded-full bg-white/90 text-ink-500 opacity-0 group-hover:opacity-100 hover:text-red-500 hover:bg-red-50 transition-all duration-200"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(book.id);
        }}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

interface BookShelfProps {
  onUploadClick: () => void;
}

export default function BookShelf({ onUploadClick }: BookShelfProps) {
  const { books, removeBook } = useBookStore();

  const handleDelete = (id: string) => {
    if (confirm('确定要删除这本书吗？所有批注和阅读进度也会被删除。')) {
      removeBook(id);
    }
  };

  if (books.length === 0) {
    return (
      <div className="px-6 pb-8">
        <h2 className="text-lg font-serif font-semibold text-ink-800 mb-4">我的书架</h2>
        <div
          className="border-2 border-dashed border-paper-300 rounded-2xl p-12 text-center cursor-pointer hover:border-amber-accent/50 hover:bg-amber-accent/5 transition-all duration-300"
          onClick={onUploadClick}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-paper-200/50 flex items-center justify-center">
            <BookOpen size={32} className="text-ink-500" />
          </div>
          <p className="text-ink-600 font-medium">书架空空如也</p>
          <p className="text-sm text-ink-500 mt-2">
            点击上传你的第一本电子书，开始阅读之旅
          </p>
          <button className="mt-6 px-6 py-2 bg-amber-accent hover:bg-amber-light text-white rounded-full text-sm font-medium transition-colors">
            上传图书
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-6 pb-8">
      <h2 className="text-lg font-serif font-semibold text-ink-800 mb-4">
        我的书架 <span className="text-sm font-normal text-ink-500">（{books.length}本）</span>
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {books.map((book) => (
          <BookCard key={book.id} book={book} onDelete={handleDelete} />
        ))}
      </div>
    </div>
  );
}
