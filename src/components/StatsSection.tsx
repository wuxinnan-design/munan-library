import { Clock, BookOpen, Award, TrendingUp } from 'lucide-react';
import { useUserStore } from '@/store/userStore';
import { useBookStore } from '@/store/bookStore';

export default function StatsSection() {
  const { user } = useUserStore();
  const { books } = useBookStore();

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}小时${minutes}分`;
    }
    return `${minutes}分钟`;
  };

  const stats = [
    {
      icon: Clock,
      label: '累计阅读',
      value: formatTime(user.totalReadTime),
      color: 'text-amber-accent',
      bgColor: 'bg-amber-accent/10',
    },
    {
      icon: BookOpen,
      label: '在读图书',
      value: `${books.length}本`,
      color: 'text-sage-dark',
      bgColor: 'bg-sage-dark/10',
    },
    {
      icon: Award,
      label: '读完图书',
      value: `${user.booksReadCount}本`,
      color: 'text-ink-700',
      bgColor: 'bg-ink-700/10',
    },
    {
      icon: TrendingUp,
      label: '今日阅读',
      value: formatTime(user.todayReadTime),
      color: 'text-amber-accent',
      bgColor: 'bg-amber-accent/10',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6">
      {stats.map((stat, index) => (
        <div
          key={index}
          className="bg-white/60 backdrop-blur-sm rounded-2xl p-4 shadow-soft hover:shadow-soft-lg transition-all duration-300 hover:-translate-y-0.5"
        >
          <div className={`w-10 h-10 rounded-xl ${stat.bgColor} flex items-center justify-center mb-3`}>
            <stat.icon size={20} className={stat.color} />
          </div>
          <div className="text-2xl font-serif font-semibold text-ink-800">
            {stat.value}
          </div>
          <div className="text-sm text-ink-500 mt-1">
            {stat.label}
          </div>
        </div>
      ))}
    </div>
  );
}
