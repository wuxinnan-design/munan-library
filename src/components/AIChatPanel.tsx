import { useState, useRef, useEffect } from 'react';
import { X, Send, Sparkles, MessageCircle } from 'lucide-react';
import { useReaderStore } from '@/store/readerStore';
import { useBookStore } from '@/store/bookStore';
import { generateAIResponse } from '@/services/aiService';
import type { AiMessage } from '@/types';

interface AIChatPanelProps {
  bookId: string;
}

export default function AIChatPanel({ bookId }: AIChatPanelProps) {
  const { showAIChat, toggleAIChat, aiMessages, addAiMessage, currentPage } = useReaderStore();
  const { annotations, getBookById } = useBookStore();
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const book = getBookById(bookId);

  const bookAnnotations = annotations.filter((a) => a.bookId === bookId);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [aiMessages, isTyping]);

  const handleSend = async () => {
    if (!inputValue.trim()) return;

    const userMessage: AiMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: inputValue,
      timestamp: new Date().toISOString(),
      type: 'chat',
    };
    addAiMessage(userMessage);
    setInputValue('');
    setIsTyping(true);

    setTimeout(() => {
      const aiResponse = generateAIResponse(inputValue);
      const aiMessage: AiMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'ai',
        content: aiResponse,
        timestamp: new Date().toISOString(),
        type: 'chat',
      };
      addAiMessage(aiMessage);
      setIsTyping(false);
    }, 1000 + Math.random() * 1500);
  };

  const handleQuickPrompt = (prompt: string) => {
    setInputValue(prompt);
  };

  if (!showAIChat) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm animate-fade-in"
        onClick={toggleAIChat}
      />
      <div className="fixed right-0 top-0 bottom-0 z-50 w-[420px] max-w-[90vw] bg-paper-50 shadow-soft-lg animate-slide-in-right flex flex-col">
        <div className="p-5 border-b border-paper-200 bg-gradient-to-br from-sage-dark/5 to-amber-accent/5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sage-dark to-sage-mid flex items-center justify-center shadow-soft">
              <Sparkles size={22} className="text-amber-soft" />
            </div>
            <div>
              <h3 className="font-serif font-semibold text-ink-800">阅读伙伴 AI</h3>
              <p className="text-xs text-sage-mid flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                随时倾听你的想法
              </p>
            </div>
            <button
              onClick={toggleAIChat}
              className="ml-auto p-2 rounded-lg hover:bg-white/60 text-ink-500 hover:text-ink-700 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {aiMessages.length === 0 && (
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-sage-dark/10 flex items-center justify-center">
                <MessageCircle size={28} className="text-sage-mid" />
              </div>
              <p className="text-ink-700 font-medium">你好，我是你的阅读伙伴</p>
              <p className="text-sm text-ink-500 mt-2 max-w-xs mx-auto">
                阅读时想到什么都可以跟我说。我会认真倾听，引导你更深入地思考。
              </p>
              <div className="mt-6 space-y-2">
                {[
                  '这段内容让我想到了...',
                  '我不太理解这个观点',
                  '作者为什么这么说呢？',
                ].map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleQuickPrompt(prompt)}
                    className="block w-full px-4 py-2.5 text-sm text-left bg-white rounded-xl hover:bg-sage-dark/5 text-ink-600 hover:text-sage-dark transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {aiMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
            >
              <div
                className={`max-w-[85%] px-4 py-3 rounded-2xl ${
                  msg.role === 'user'
                    ? 'bg-amber-accent text-white rounded-br-md'
                    : 'bg-white text-ink-700 rounded-bl-md shadow-soft'
                }`}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {msg.content}
                </p>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex justify-start animate-fade-in">
              <div className="px-4 py-3 bg-white rounded-2xl rounded-bl-md shadow-soft">
                <div className="flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-ink-300 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-ink-300 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-ink-300 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {bookAnnotations.length > 0 && (
          <div className="px-4 py-2 border-t border-paper-200 bg-paper-100/50">
            <p className="text-xs text-ink-500 text-center">
              本书共 {bookAnnotations.length} 条批注 · 当前第 {currentPage} 页
            </p>
          </div>
        )}

        <div className="p-4 border-t border-paper-200 bg-white">
          <div className="flex items-end gap-2">
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="说说你的想法..."
              rows={1}
              className="flex-1 px-4 py-3 bg-paper-100 rounded-xl outline-none focus:ring-2 focus:ring-sage-dark/20 focus:bg-white text-ink-700 resize-none text-sm transition-all"
              style={{ minHeight: '48px', maxHeight: '120px' }}
            />
            <button
              onClick={handleSend}
              disabled={!inputValue.trim()}
              className="p-3 rounded-xl bg-sage-dark text-white hover:bg-sage-mid disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex-shrink-0"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
