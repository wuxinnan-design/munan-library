import { create } from 'zustand';
import type { Annotation } from '@/types';

const ANNOTATIONS_KEY = 'reading_app_annotations';

export const useAnnotationStore = create<{
  annotations: Annotation[];
  addAnnotation: (annotation: Annotation) => void;
  updateAnnotation: (id: string, updates: Partial<Annotation>) => void;
  removeAnnotation: (id: string) => void;
  getBookAnnotations: (bookId: string) => Annotation[];
  getPageAnnotations: (bookId: string, page: number) => Annotation[];
  loadAnnotations: () => void;
}>((set, get) => ({
  annotations: [],

  addAnnotation: (annotation) => {
    set((state) => {
      const newAnnotations = [...state.annotations, annotation];
      localStorage.setItem(ANNOTATIONS_KEY, JSON.stringify(newAnnotations));
      return { annotations: newAnnotations };
    });
  },

  updateAnnotation: (id, updates) => {
    set((state) => {
      const newAnnotations = state.annotations.map((a) =>
        a.id === id ? { ...a, ...updates } : a
      );
      localStorage.setItem(ANNOTATIONS_KEY, JSON.stringify(newAnnotations));
      return { annotations: newAnnotations };
    });
  },

  removeAnnotation: (id) => {
    set((state) => {
      const newAnnotations = state.annotations.filter((a) => a.id !== id);
      localStorage.setItem(ANNOTATIONS_KEY, JSON.stringify(newAnnotations));
      return { annotations: newAnnotations };
    });
  },

  getBookAnnotations: (bookId) => {
    return get().annotations.filter((a) => a.bookId === bookId);
  },

  getPageAnnotations: (bookId, page) => {
    return get().annotations.filter(
      (a) => a.bookId === bookId && a.page === page
    );
  },

  loadAnnotations: () => {
    try {
      const stored = localStorage.getItem(ANNOTATIONS_KEY);
      if (stored) {
        set({ annotations: JSON.parse(stored) });
      }
    } catch {
      // ignore
    }
  },
}));