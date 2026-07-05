import { create } from 'zustand';
import type { ReadingSession } from '@/types';

const SESSIONS_KEY = 'reading_app_sessions';

export const useSessionStore = create<{
  sessions: ReadingSession[];
  activeSession: ReadingSession | null;
  startSession: (bookId: string) => ReadingSession;
  endSession: (isCompleted?: boolean) => void;
  addAnnotationToSession: (annotationId: string) => void;
  getBookSessions: (bookId: string) => ReadingSession[];
  loadSessions: () => void;
}>((set, get) => ({
  sessions: [],
  activeSession: null,

  startSession: (bookId) => {
    const session: ReadingSession = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      bookId,
      startTime: new Date().toISOString(),
      duration: 0,
      annotationIds: [],
      isCompleted: false,
    };
    set({ activeSession: session });
    return session;
  },

  endSession: (isCompleted = false) => {
    const { activeSession } = get();
    if (!activeSession) return;

    const endedSession: ReadingSession = {
      ...activeSession,
      endTime: new Date().toISOString(),
      isCompleted,
    };

    set((state) => {
      const newSessions = [...state.sessions, endedSession];
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(newSessions));
      return { sessions: newSessions, activeSession: null };
    });
  },

  addAnnotationToSession: (annotationId) => {
    set((state) => {
      if (!state.activeSession) return state;
      return {
        activeSession: {
          ...state.activeSession,
          annotationIds: [...state.activeSession.annotationIds, annotationId],
        },
      };
    });
  },

  getBookSessions: (bookId) => {
    return get().sessions.filter((s) => s.bookId === bookId);
  },

  loadSessions: () => {
    try {
      const stored = localStorage.getItem(SESSIONS_KEY);
      if (stored) {
        set({ sessions: JSON.parse(stored) });
      }
    } catch {
      // ignore
    }
  },
}));