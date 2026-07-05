import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Type,
  Highlighter,
  StickyNote,
  GripVertical,
  ChevronLeft,
  ChevronRight,
  X,
  Send,
  Sparkles,
} from 'lucide-react';
import { useReaderStore } from '@/store/readerStore';
import { useBookStore } from '@/store/bookStore';
import { generateAIResponse } from '@/services/aiService';
import type { Annotation } from '@/types';

interface FloatingAnnotationBarProps {
  bookId: string;
  onAddAnnotation?: (type: 'highlight' | 'note', text: string) => void;
}

export default function FloatingAnnotationBar({ bookId, onAddAnnotation }: FloatingAnnotationBarProps) {
  const { showAnnotationBar, currentPage, addAiMessage, toggleAnnotationBar } = useReaderStore();
  const { annotations, addAnnotation } = useBookStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [position, setPosition] = useState({ x: 20, y: 200 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [showAnnotationList, setShowAnnotationList] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  const bookAnnotations = annotations.filter((a) => a.bookId === bookId);
  const pageAnnotations = bookAnnotations.filter((a) => a.page === currentPage);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if ((e.target as HTMLElement).closest('.drag-handle')) {
        setIsDragging(true);
        setDragOffset({
          x: e.clientX - position.x,
          y: e.clientY - position.y,
        });
      }
    },
    [position]
  );

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        setPosition({
          x: Math.max(0, Math.min(window.innerWidth - 60, e.clientX - dragOffset.x)),
          y: Math.max(80, Math.min(window.innerHeight - 200, e.clientY - dragOffset.y)),
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  useEffect(() => {
    const handleAddAnnotation = (e: Event) => {
      const customEvent = e as CustomEvent;
      const { type, text, page } = customEvent.detail;
      if (type === 'highlight') {
        handleAddHighlight(text, page);
      } else if (type === 'note') {
        setShowNoteInput(true);
        setNoteContent(text);
      }
    };

    window.addEventListener('add-annotation', handleAddAnnotation);
    return () => window.removeEventListener('add-annotation', handleAddAnnotation);
  }, [currentPage]);

  const handleAddHighlight = async (text: string, page: number = currentPage) => {
    if (!text.trim()) return;

    const newAnnotation: Annotation = {
      id: `ann-${Date.now()}`,
      bookId,
      type: 'highlight',
      page,
      text,
      content: '',
      aiResponse: '',
      createdAt: new Date().toISOString(),
    };
    addAnnotation(newAnnotation);

    setTimeout(() => {
      const aiResponse = generateAIResponse(text);
      const updatedAnnotation = { ...newAnnotation, aiResponse };
      useBookStore.getState().annotations = useBookStore
        .getState()
        .annotations.map((a) => (a.id === newAnnotation.id ? updatedAnnotation : a));

      addAiMessage({
        id: `msg-${Date.now()}`,
        role: 'ai',
        content: `关于你高亮的内容：「${text.substring(0, 50)}${text.length > 50 ? '...' : ''}」\n\n${aiResponse}`,
        timestamp: new Date().toISOString(),
        type: 'annotation',
      });
    }, 800);
  };

  const handleAddNote = async () => {
    if (!noteContent.trim()) return;

    const newAnnotation: Annotation = {
      id: `ann-${Date.now()}`,
      bookId,
      type: 'note',
      page: currentPage,
      text: '',
      content: noteContent,
      aiResponse: '',
      createdAt: new Date().toISOString(),
    };
    addAnnotation(newAnnotation);
    setNoteContent('');
    setShowNoteInput(false);

    setTimeout(() => {
      const aiResponse = generateAIResponse(noteContent);
      const updatedAnnotation = { ...newAnnotation, aiResponse };
      useBookStore.getState().annotations = useBookStore
        .getState()
        .annotations.map((a) => (a.id === newAnnotation.id ? updatedAnnotation : a));

      addAiMessage({
        id: `msg-${Date.now()}`,
        role: 'ai',
        content: aiResponse,
        timestamp: new Date().toISOString(),
        type: 'annotation',
      });
    }, 1000);
  };

  if (!showAnnotationBar) return null;

  return (
    <>
      <div
        ref={barRef}
        className="fixed z-30 transition-shadow duration-200"
        style={{
          left: position.x,
          top: position.y,
          cursor: isDragging ? 'grabbing' : 'default',
        }}
        onMouseDown={handleMouseDown}
      >
        <div
          className={`bg-white/90 backdrop-blur-md rounded-2xl shadow-soft-lg border border-paper-200/60 transition-all duration-300 ${
            isDragging ? 'shadow-soft-xl scale-105' : ''
          }`}
        >
          <div
            className="drag-handle flex items-center justify-center py-2 text-ink-400 hover:text-ink-600 cursor-grab active:cursor-grabbing"
          >
            <GripVertical size={16} />
          </div>

          <div className="px-2 pb-2 space-y-1">
            <button
              onClick={() => setShowAnnotationList(!showAnnotationList)}
              className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                showAnnotationList
                  ? 'bg-amber-accent/10 text-amber-accent'
                  : 'hover:bg-paper-100 text-ink-600'
              }`}
              title="批注列表"
            >
              <Type size={18} />
              {isExpanded && <span className="text-sm font-medium">批注</span>}
            </button>

            <button
              onClick={() => {
                const selection = window.getSelection();
                if (selection && selection.toString().trim()) {
                  handleAddHighlight(selection.toString());
                  selection.removeAllRanges();
                }
              }}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl hover:bg-amber-accent/10 text-amber-accent transition-all duration-200"
              title="高亮选中文字"
            >
              <Highlighter size={18} />
              {isExpanded && <span className="text-sm font-medium">高亮</span>}
            </button>

            <button
              onClick={() => {
                setShowNoteInput(!showNoteInput);
                setIsExpanded(true);
              }}
              className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                showNoteInput
                  ? 'bg-sage-dark/10 text-sage-dark'
                  : 'hover:bg-sage-dark/10 text-sage-mid'
              }`}
              title="添加感想"
            >
              <StickyNote size={18} />
              {isExpanded && <span className="text-sm font-medium">感想</span>}
            </button>
          </div>

          <div className="border-t border-paper-200/60 px-2 py-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full flex items-center justify-center py-1.5 text-ink-400 hover:text-ink-600 transition-colors"
            >
              {isExpanded ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
          </div>
        </div>
      </div>

      {showAnnotationList && (
        <div
          className="fixed z-30 bg-white/95 backdrop-blur-md rounded-2xl shadow-soft-lg border border-paper-200/60 w-72 overflow-hidden animate-scale-in"
          style={{
            left: position.x + 60,
            top: position.y,
          }}
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-paper-200">
            <h4 className="font-medium text-ink-700 text-sm">
              本页批注 ({pageAnnotations.length})
            </h4>
            <button
              onClick={() => setShowAnnotationList(false)}
              className="p-1 rounded hover:bg-paper-100 text-ink-400 hover:text-ink-600 transition-colors"
            >
              <X size={14} />
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto p-3 space-y-2">
            {pageAnnotations.length === 0 ? (
              <p className="text-center text-sm text-ink-400 py-6">
                本页暂无批注
              </p>
            ) : (
              pageAnnotations.map((ann) => (
                <div
                  key={ann.id}
                  className={`p-3 rounded-xl text-sm ${
                    ann.type === 'highlight'
                      ? 'bg-amber-50 border-l-2 border-amber-accent'
                      : 'bg-sage-50/50 border-l-2 border-sage-mid'
                  }`}
                >
                  {ann.type === 'highlight' ? (
                    <p className="text-ink-700 line-clamp-2">{ann.text}</p>
                  ) : (
                    <p className="text-ink-700 line-clamp-3">{ann.content}</p>
                  )}
                  {ann.aiResponse && (
                    <div className="mt-2 pt-2 border-t border-paper-200/50 flex items-start gap-1.5">
                      <Sparkles size={12} className="text-sage-mid mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-ink-500 line-clamp-2">
                        {ann.aiResponse.substring(0, 60)}...
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {showNoteInput && (
        <div
          className="fixed z-30 bg-white rounded-2xl shadow-soft-lg border border-paper-200/60 w-80 overflow-hidden animate-scale-in"
          style={{
            left: position.x + 60,
            top: position.y + 80,
          }}
        >
          <div className="px-4 py-3 border-b border-paper-200">
            <h4 className="font-medium text-ink-700 text-sm flex items-center gap-2">
              <Sparkles size={14} className="text-sage-mid" />
              写下你的感想
            </h4>
          </div>
          <div className="p-3">
            <textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="此刻你在想什么..."
              rows={4}
              className="w-full px-3 py-2 bg-paper-50 rounded-xl outline-none focus:ring-2 focus:ring-sage-dark/20 text-ink-700 resize-none text-sm"
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-3">
              <button
                onClick={() => {
                  setShowNoteInput(false);
                  setNoteContent('');
                }}
                className="px-3 py-1.5 text-sm text-ink-500 hover:text-ink-700 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleAddNote}
                disabled={!noteContent.trim()}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-sage-dark text-white text-sm rounded-xl hover:bg-sage-mid disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Send size={14} />
                发送
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
