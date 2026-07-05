import { create } from 'zustand';
import type { Book } from '@/types';

interface BookStore {
  books: Book[];
  addBook: (book: Book) => void;
  removeBook: (id: string) => void;
  updateBook: (id: string, updates: Partial<Book>) => void;
  getBook: (id: string) => Book | undefined;
  loadBooks: () => void;
  saveBooks: () => void;
}

const BOOKS_KEY = 'reading_app_books';

export const useBookStore = create<BookStore>((set, get) => ({
  books: [],

  addBook: (book) => {
    set((state) => {
      const newBooks = [...state.books, book];
      localStorage.setItem(BOOKS_KEY, JSON.stringify(newBooks));
      return { books: newBooks };
    });
  },

  removeBook: (id) => {
    set((state) => {
      const newBooks = state.books.filter((b) => b.id !== id);
      localStorage.setItem(BOOKS_KEY, JSON.stringify(newBooks));
      return { books: newBooks };
    });
  },

  updateBook: (id, updates) => {
    set((state) => {
      const newBooks = state.books.map((b) =>
        b.id === id ? { ...b, ...updates } : b
      );
      localStorage.setItem(BOOKS_KEY, JSON.stringify(newBooks));
      return { books: newBooks };
    });
  },

  getBook: (id) => {
    return get().books.find((b) => b.id === id);
  },

  loadBooks: () => {
    try {
      const stored = localStorage.getItem(BOOKS_KEY);
      if (stored) {
        set({ books: JSON.parse(stored) });
      }
    } catch {
      // ignore
    }
  },

  saveBooks: () => {
    localStorage.setItem(BOOKS_KEY, JSON.stringify(get().books));
  },
}));