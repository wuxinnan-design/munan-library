import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Book, Chapter, Annotation, ReadingSession } from '@/types';

interface BookState {
  books: Book[];
  currentBookId: string | null;
  chapters: Chapter[];
  annotations: Annotation[];
  readingSessions: ReadingSession[];
  addBook: (book: Book) => void;
  removeBook: (bookId: string) => void;
  updateBook: (bookId: string, updates: Partial<Book>) => void;
  setCurrentBook: (bookId: string | null) => void;
  getBookById: (bookId: string) => Book | undefined;
  addChapters: (chapters: Chapter[]) => void;
  addAnnotation: (annotation: Annotation) => void;
  removeAnnotation: (annotationId: string) => void;
  getBookAnnotations: (bookId: string) => Annotation[];
  addReadingSession: (session: ReadingSession) => void;
  incrementReadCount: (bookId: string) => void;
}

export const useBookStore = create<BookState>()(
  persist(
    (set, get) => ({
      books: [],
      currentBookId: null,
      chapters: [],
      annotations: [],
      readingSessions: [],
      addBook: (book) =>
        set((state) => ({ books: [...state.books, book] })),
      removeBook: (bookId) =>
        set((state) => ({
          books: state.books.filter((b) => b.id !== bookId),
          annotations: state.annotations.filter((a) => a.bookId !== bookId),
          chapters: state.chapters.filter((c) => c.bookId !== bookId),
        })),
      updateBook: (bookId, updates) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId ? { ...b, ...updates } : b
          ),
        })),
      setCurrentBook: (bookId) => set({ currentBookId: bookId }),
      getBookById: (bookId) => get().books.find((b) => b.id === bookId),
      addChapters: (newChapters) =>
        set((state) => {
          const bookId = newChapters[0]?.bookId;
          const filtered = state.chapters.filter((c) => c.bookId !== bookId);
          return { chapters: [...filtered, ...newChapters] };
        }),
      addAnnotation: (annotation) =>
        set((state) => ({
          annotations: [...state.annotations, annotation],
        })),
      removeAnnotation: (annotationId) =>
        set((state) => ({
          annotations: state.annotations.filter((a) => a.id !== annotationId),
        })),
      getBookAnnotations: (bookId) =>
        get().annotations.filter((a) => a.bookId === bookId),
      addReadingSession: (session) =>
        set((state) => ({
          readingSessions: [...state.readingSessions, session],
        })),
      incrementReadCount: (bookId) =>
        set((state) => ({
          books: state.books.map((b) =>
            b.id === bookId ? { ...b, readCount: b.readCount + 1 } : b
          ),
        })),
    }),
    {
      name: 'reader-book-storage',
    }
  )
);
