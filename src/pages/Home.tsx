import { useState } from 'react';
import ProfileHeader from '@/components/ProfileHeader';
import StatsSection from '@/components/StatsSection';
import BookShelf from '@/components/BookShelf';
import UploadModal from '@/components/UploadModal';

export default function Home() {
  const [showUpload, setShowUpload] = useState(false);

  return (
    <div className="min-h-screen bg-paper-100 paper-texture">
      <ProfileHeader onUploadClick={() => setShowUpload(true)} />
      <StatsSection />
      <BookShelf onUploadClick={() => setShowUpload(true)} />
      <UploadModal isOpen={showUpload} onClose={() => setShowUpload(false)} />
    </div>
  );
}
