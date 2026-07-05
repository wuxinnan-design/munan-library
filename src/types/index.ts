export type FileType = 'pdf' | 'docx' | 'epub';
export type ReadingMode = 'scroll' | 'pagination';
export type ThemeMode = 'light' | 'warm' | 'dark';
export type AnnotationType = 'highlight' | 'page_note';

export interface PageContent {
  page: number;
  text: string;
  html: string;
}

export interface TocItem {
  id: string;
  title: string;
  page: number;
  level: number;
  children?: TocItem[];
}

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  fileType: FileType;
  totalPages: number;
  currentPage: number;
  readCount: number;
  totalReadingTime: number;
  createdAt: string;
  toc: TocItem[];
  content: PageContent[];
  fileName: string;
}

export interface Annotation {
  id: string;
  bookId: string;
  page: number;
  type: AnnotationType;
  text: string;
  note: string;
  color: string;
  aiResponse?: string;
  createdAt: string;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  startTime: string;
  endTime?: string;
  duration: number;
  annotationIds: string[];
  isCompleted: boolean;
}

export interface UserSettings {
  avatarUrl: string;
  backgroundUrl: string;
  readingMode: ReadingMode;
  theme: ThemeMode;
  fontSize: number;
  aiApiKey: string;
  aiApiEndpoint: string;
}

export interface SearchResult {
  page: number;
  excerpt: string;
  relevance: number;
}

export interface ReadingStats {
  totalReadingTime: number;
  totalReadCount: number;
  totalBooks: number;
  totalAnnotations: number;
}