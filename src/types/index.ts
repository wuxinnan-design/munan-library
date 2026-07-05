export interface User {
  id: string;
  name: string;
  avatar: string;
  background: string;
  totalReadTime: number;
  booksReadCount: number;
  todayReadTime: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  format: 'pdf' | 'word' | 'epub' | 'txt';
  fileData: string;
  totalPages: number;
  currentPage: number;
  readCount: number;
  totalReadTime: number;
  coverImage: string;
  hasGeneratedToc: boolean;
  lastReadAt: string;
  content: string;
}

export interface Annotation {
  id: string;
  bookId: string;
  type: 'highlight' | 'note';
  page: number;
  text: string;
  content: string;
  aiResponse: string;
  createdAt: string;
  startOffset?: number;
  endOffset?: number;
}

export interface Chapter {
  id: string;
  bookId: string;
  title: string;
  startPage: number;
  level: number;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  startTime: number;
  endTime: number;
  duration: number;
  date: string;
}

export interface AiMessage {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: string;
  type?: 'annotation' | 'chat' | 'summary';
}

export type ReadingMode = 'scroll' | 'paged';

export interface ReaderState {
  isFullscreen: boolean;
  readingMode: ReadingMode;
  showToc: boolean;
  showSearch: boolean;
  showAIChat: boolean;
  showAnnotationBar: boolean;
  fontSize: number;
  theme: 'light' | 'sepia' | 'dark';
}
