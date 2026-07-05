import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useBookStore } from '@/stores/bookStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useAnnotationStore } from '@/stores/annotationStore';
import { useSessionStore } from '@/stores/sessionStore';
import BookshelfPage from '@/pages/BookshelfPage';
import ReaderPage from '@/pages/ReaderPage';

export default function App() {
  const loadBooks = useBookStore((s) => s.loadBooks);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const loadAnnotations = useAnnotationStore((s) => s.loadAnnotations);
  const loadSessions = useSessionStore((s) => s.loadSessions);

  useEffect(() => {
    loadBooks();
    loadSettings();
    loadAnnotations();
    loadSessions();
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<BookshelfPage />} />
        <Route path="/reader/:bookId" element={<ReaderPage />} />
      </Routes>
    </Router>
  );
}