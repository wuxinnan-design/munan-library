import { useState, useEffect } from 'react';
import { X, Clock, BookOpen, MessageSquare, Sparkles, Award } from 'lucide-react';
import { generateDailySummary, generateBookSummary, evaluateAnnotations } from '@/services/aiService';

interface SummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'daily' | 'bookComplete';
  stats: {
    totalTime: number;
    pagesRead: number;
    annotations: number;
    readCount?: number;
  };
  annotationTexts?: Array<{ content: string; type: string }>;
}

export default function SummaryModal({
  isOpen,
  onClose,
  type,
  stats,
  annotationTexts = [],
}: SummaryModalProps) {
  const [summary, setSummary] = useState('');
  const [evaluation, setEvaluation] = useState('');
  const [isGenerating, setIsGenerating] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setIsGenerating(true);
      setSummary('');
      setEvaluation('');

      const summaryText =
        type === 'daily'
          ? generateDailySummary(stats)
          : generateBookSummary({
              totalTime: stats.totalTime,
              annotations: stats.annotations,
              readCount: stats.readCount || 1,
            });

      const evalText = evaluateAnnotations(
        annotationTexts.map((a, i) => ({
          id: `ann-${i}`,
          bookId: '',
          type: a.type as any,
          page: 0,
          text: '',
          content: a.content,
          aiResponse: '',
          createdAt: '',
        }))
      );

      let i = 0;
      const typeInterval = setInterval(() => {
        if (i <= summaryText.length) {
          setSummary(summaryText.substring(0, i));
          i += 3;
        } else {
          clearInterval(typeInterval);
          let j = 0;
          const evalInterval = setInterval(() => {
            if (j <= evalText.length) {
              setEvaluation(evalText.substring(0, j));
              j += 3;
            } else {
              clearInterval(evalInterval);
              setIsGenerating(false);
            }
          }, 20);
        }
      }, 20);

      return () => clearInterval(typeInterval);
    }
  }, [isOpen, type, stats, annotationTexts]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}小时${minutes}分钟`;
    return `${minutes}分钟`;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div className="relative w-full max-w-lg bg-paper-50 rounded-3xl shadow-soft-lg overflow-hidden animate-scale-in">
        <div className="bg-gradient-to-br from-sage-dark via-sage-mid to-amber-accent p-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={20} />
                <h3 className="text-xl font-serif font-semibold">
                  {type === 'daily' ? '今日阅读总结' : '恭喜读完本书！'}
                </h3>
              </div>
              <p className="text-white/70 text-sm">
                {type === 'daily' ? '来看看今天的阅读成果吧' : '你的思考轨迹已被记录'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/20 text-white/80 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-6">
            <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3 text-center">
              <Clock size={20} className="mx-auto mb-1 text-amber-soft" />
              <div className="text-lg font-semibold">{formatTime(stats.totalTime)}</div>
              <div className="text-xs text-white/70">阅读时长</div>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3 text-center">
              <BookOpen size={20} className="mx-auto mb-1 text-amber-soft" />
              <div className="text-lg font-semibold">{stats.pagesRead}页</div>
              <div className="text-xs text-white/70">阅读页数</div>
            </div>
            <div className="bg-white/15 backdrop-blur-sm rounded-xl p-3 text-center">
              <MessageSquare size={20} className="mx-auto mb-1 text-amber-soft" />
              <div className="text-lg font-semibold">{stats.annotations}条</div>
              <div className="text-xs text-white/70">批注感想</div>
            </div>
          </div>
        </div>

        <div className="p-6 max-h-80 overflow-y-auto">
          <div className="mb-6">
            <h4 className="text-sm font-medium text-ink-700 mb-3 flex items-center gap-2">
              <Award size={16} className="text-amber-accent" />
              AI 总结
            </h4>
            <div className="bg-white rounded-xl p-4 shadow-soft">
              <p className="text-ink-600 leading-relaxed whitespace-pre-wrap text-sm">
                {summary}
                {isGenerating && summary.length > 0 && (
                  <span className="typing-cursor" />
                )}
              </p>
            </div>
          </div>

          {annotationTexts.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-ink-700 mb-3 flex items-center gap-2">
                <Sparkles size={16} className="text-sage-mid" />
                批注评价
              </h4>
              <div className="bg-sage-dark/5 rounded-xl p-4">
                <p className="text-ink-600 leading-relaxed text-sm">
                  {evaluation}
                  {isGenerating && evaluation.length > 0 && summary.length > 0 && (
                    <span className="typing-cursor" />
                  )}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 pb-6">
          <button
            onClick={onClose}
            className="w-full py-3 bg-sage-dark text-white rounded-xl font-medium hover:bg-sage-mid transition-colors"
          >
            {type === 'daily' ? '返回书架' : '好的，知道了'}
          </button>
        </div>
      </div>
    </div>
  );
}
