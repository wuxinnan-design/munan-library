import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '@/types';

interface UserState {
  user: User;
  setUser: (user: Partial<User>) => void;
  updateAvatar: (avatar: string) => void;
  updateBackground: (background: string) => void;
  updateName: (name: string) => void;
  addReadTime: (seconds: number) => void;
  incrementBooksRead: () => void;
}

const defaultUser: User = {
  id: 'user-001',
  name: '阅读者',
  avatar: '',
  background: '',
  totalReadTime: 0,
  booksReadCount: 0,
  todayReadTime: 0,
};

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      user: defaultUser,
      setUser: (partial) =>
        set((state) => ({ user: { ...state.user, ...partial } })),
      updateAvatar: (avatar) =>
        set((state) => ({ user: { ...state.user, avatar } })),
      updateBackground: (background) =>
        set((state) => ({ user: { ...state.user, background } })),
      updateName: (name) =>
        set((state) => ({ user: { ...state.user, name } })),
      addReadTime: (seconds) =>
        set((state) => ({
          user: {
            ...state.user,
            totalReadTime: state.user.totalReadTime + seconds,
            todayReadTime: state.user.todayReadTime + seconds,
          },
        })),
      incrementBooksRead: () =>
        set((state) => ({
          user: {
            ...state.user,
            booksReadCount: state.user.booksReadCount + 1,
          },
        })),
    }),
    {
      name: 'reader-user-storage',
    }
  )
);
