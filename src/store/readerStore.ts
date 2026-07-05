import { create } from 'zustand';
import type { ReadingMode, AiMessage } from '@/types';

interface ReaderState {
  currentPage: number;
  totalPages: number;
  isReading: boolean;
  isFullscreen: boolean;
  readingMode: ReadingMode;
  showToc: boolean;
  showSearch: boolean;
  showAIChat: boolean;
  showAnnotationBar: boolean;
  fontSize: number;
  theme: 'light' | 'sepia' | 'dark';
  currentTime: number;
  aiMessages: AiMessage[];
  searchQuery: string;
  searchResults: Array<{ page: number; text: string; highlight: string }>;
  setCurrentPage: (page: number) => void;
  setTotalPages: (total: number) => void;
  setIsReading: (reading: boolean) => void;
  toggleFullscreen: () => void;
  setReadingMode: (mode: ReadingMode) => void;
  toggleToc: () => void;
  toggleSearch: () => void;
  toggleAIChat: () => void;
  toggleAnnotationBar: () => void;
  setFontSize: (size: number) => void;
  setTheme: (theme: 'light' | 'sepia' | 'dark') => void;
  setCurrentTime: (time: number) => void;
  addAiMessage: (message: AiMessage) => void;
  clearAiMessages: () => void;
  setSearchQuery: (query: string) => void;
  setSearchResults: (results: Array<{ page: number; text: string; highlight: string }>) => void;
  resetReader: () => void;
}

const initialState = {
  currentPage: 1,
  totalPages: 0,
  isReading: false,
  isFullscreen: false,
  readingMode: 'paged' as ReadingMode,
  showToc: false,
  showSearch: false,
  showAIChat: false,
  showAnnotationBar: true,
  fontSize: 18,
  theme: 'light' as const,
  currentTime: 0,
  aiMessages: [] as AiMessage[],
  searchQuery: '',
  searchResults: [] as Array<{ page: number; text: string; highlight: string }>,
};

export const useReaderStore = create<ReaderState>((set) => ({
  ...initialState,
  setCurrentPage: (page) => set({ currentPage: page }),
  setTotalPages: (total) => set({ totalPages: total }),
  setIsReading: (reading) => set({ isReading: reading }),
  toggleFullscreen: () => set((state) => ({ isFullscreen: !state.isFullscreen })),
  setReadingMode: (mode) => set({ readingMode: mode }),
  toggleToc: () => set((state) => ({ showToc: !state.showToc })),
  toggleSearch: () => set((state) => ({ showSearch: !state.showSearch, searchQuery: '', searchResults: [] })),
  toggleAIChat: () => set((state) => ({ showAIChat: !state.showAIChat })),
  toggleAnnotationBar: () => set((state) => ({ showAnnotationBar: !state.showAnnotationBar })),
  setFontSize: (size) => set({ fontSize: size }),
  setTheme: (theme) => set({ theme }),
  setCurrentTime: (time) => set({ currentTime: time }),
  addAiMessage: (message) =>
    set((state) => ({ aiMessages: [...state.aiMessages, message] })),
  clearAiMessages: () => set({ aiMessages: [] }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSearchResults: (results) => set({ searchResults: results }),
  resetReader: () => set(initialState),
}));
