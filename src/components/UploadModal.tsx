import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Upload, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { parseFile, generateBookCover } from '@/services/documentService';
import { useBookStore } from '@/store/bookStore';
import type { Book } from '@/types';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function UploadModal({ isOpen, onClose }: UploadModalProps) {
  const navigate = useNavigate();
  const { addBook } = useBookStore();
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleFile = useCallback(async (file: File) => {
    setIsUploading(true);
    setUploadStatus('idle');
    setErrorMessage('');

    try {
      const parsed = await parseFile(file);
      const cover = generateBookCover(parsed.title, parsed.format);
      
      const newBook: Book = {
        id: `book-${Date.now()}`,
        title: parsed.title,
        author: parsed.author,
        format: parsed.format,
        fileData: file.name,
        totalPages: parsed.totalPages,
        currentPage: 1,
        readCount: 0,
        totalReadTime: 0,
        coverImage: cover,
        hasGeneratedToc: false,
        lastReadAt: '',
        content: parsed.content,
      };

      addBook(newBook);
      setUploadStatus('success');

      setTimeout(() => {
        onClose();
        setUploadStatus('idle');
        setIsUploading(false);
        navigate(`/reader/${newBook.id}`);
      }, 1000);
    } catch (error) {
      setUploadStatus('error');
      setErrorMessage(error instanceof Error ? error.message : '上传失败，请重试');
      setIsUploading(false);
    }
  }, [addBook, navigate, onClose]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-soft-lg overflow-hidden animate-scale-in">
        <div className="flex items-center justify-between p-6 border-b border-paper-200">
          <h3 className="text-xl font-serif font-semibold text-ink-800">上传图书</h3>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-paper-100 text-ink-500 hover:text-ink-700 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <div
            className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 ${
              isDragging
                ? 'border-amber-accent bg-amber-accent/5'
                : uploadStatus === 'success'
                ? 'border-green-400 bg-green-50'
                : uploadStatus === 'error'
                ? 'border-red-300 bg-red-50'
                : 'border-paper-300 hover:border-amber-accent/50 hover:bg-paper-50'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {isUploading && uploadStatus === 'idle' && (
              <div className="py-4">
                <div className="w-12 h-12 mx-auto mb-4 rounded-full border-3 border-amber-accent border-t-transparent animate-spin" />
                <p className="text-ink-600 font-medium">正在解析文件...</p>
                <p className="text-sm text-ink-500 mt-1">请稍候</p>
              </div>
            )}

            {uploadStatus === 'success' && (
              <div className="py-4 animate-fade-in">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                  <CheckCircle size={32} className="text-green-500" />
                </div>
                <p className="text-ink-700 font-medium">上传成功！</p>
                <p className="text-sm text-ink-500 mt-1">即将进入阅读</p>
              </div>
            )}

            {uploadStatus === 'error' && (
              <div className="py-4 animate-fade-in">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
                  <AlertCircle size={32} className="text-red-500" />
                </div>
                <p className="text-red-600 font-medium">上传失败</p>
                <p className="text-sm text-red-500 mt-1">{errorMessage}</p>
              </div>
            )}

            {!isUploading && uploadStatus === 'idle' && (
              <>
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-paper-100 flex items-center justify-center">
                  <Upload size={28} className="text-ink-500" />
                </div>
                <p className="text-ink-700 font-medium">拖拽文件到这里</p>
                <p className="text-sm text-ink-500 mt-1">或点击选择文件</p>
                <input
                  type="file"
                  accept=".pdf,.docx,.doc,.epub,.txt"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handleInputChange}
                />
              </>
            )}
          </div>

          <div className="mt-5">
            <p className="text-sm text-ink-500 mb-3">支持的格式：</p>
            <div className="flex flex-wrap gap-2">
              {[
                { name: 'PDF', icon: FileText },
                { name: 'Word', icon: FileText },
                { name: 'EPUB', icon: FileText },
                { name: 'TXT', icon: FileText },
              ].map((format) => (
                <div
                  key={format.name}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-paper-100 rounded-full text-sm text-ink-600"
                >
                  <format.icon size={14} />
                  {format.name}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
