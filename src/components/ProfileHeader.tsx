import { useRef, useState } from 'react';
import { Camera, Image, X, User } from 'lucide-react';
import { useUserStore } from '@/store/userStore';

interface ProfileHeaderProps {
  onUploadClick: () => void;
}

export default function ProfileHeader({ onUploadClick }: ProfileHeaderProps) {
  const { user, updateAvatar, updateBackground, updateName } = useUserStore();
  const [showAvatarMenu, setShowAvatarMenu] = useState(false);
  const [showBgMenu, setShowBgMenu] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(user.name);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        updateAvatar(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
    setShowAvatarMenu(false);
  };

  const handleBgChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        updateBackground(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
    setShowBgMenu(false);
  };

  const handleNameSubmit = () => {
    if (tempName.trim()) {
      updateName(tempName.trim());
    } else {
      setTempName(user.name);
    }
    setIsEditingName(false);
  };

  const defaultBg = 'linear-gradient(135deg, #3D2C1E 0%, #5A4632 50%, #B8860B 100%)';

  return (
    <div className="relative w-full h-64 md:h-72 overflow-hidden rounded-b-3xl shadow-soft-lg">
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-500"
        style={{
          background: user.background
            ? `url(${user.background}) center/cover`
            : defaultBg,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30" />
      </div>

      <div
        className="absolute top-4 right-4 p-2 rounded-full bg-white/20 backdrop-blur-sm text-white/80 hover:bg-white/30 hover:text-white cursor-pointer transition-all duration-300"
        onClick={() => setShowBgMenu(!showBgMenu)}
      >
        <Image size={18} />
      </div>

      {showBgMenu && (
        <>
          <div
            className="absolute inset-0 z-10"
            onClick={() => setShowBgMenu(false)}
          />
          <div className="absolute top-14 right-4 z-20 bg-white rounded-xl shadow-soft-lg p-2 animate-scale-in">
            <button
              className="flex items-center gap-2 px-4 py-2 text-sm text-ink-700 hover:bg-paper-100 rounded-lg w-full transition-colors"
              onClick={() => bgInputRef.current?.click()}
            >
              <Camera size={16} />
              上传背景图
            </button>
            {user.background && (
              <button
                className="flex items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg w-full transition-colors"
                onClick={() => {
                  updateBackground('');
                  setShowBgMenu(false);
                }}
              >
                <X size={16} />
                恢复默认
              </button>
            )}
          </div>
        </>
      )}

      <input
        ref={bgInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleBgChange}
      />

      <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
        <div className="flex items-end gap-4 md:gap-6">
          <div
            className="relative group cursor-pointer"
            onClick={() => setShowAvatarMenu(!showAvatarMenu)}
          >
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-full border-4 border-white shadow-soft-lg overflow-hidden bg-paper-100 flex items-center justify-center">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt="头像"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User size={40} className="text-ink-500" />
              )}
            </div>
            <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Camera size={24} className="text-white" />
            </div>

            {showAvatarMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowAvatarMenu(false)}
                />
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-20 bg-white rounded-xl shadow-soft-lg p-2 animate-scale-in whitespace-nowrap">
                  <button
                    className="flex items-center gap-2 px-4 py-2 text-sm text-ink-700 hover:bg-paper-100 rounded-lg w-full transition-colors"
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    <Camera size={16} />
                    上传头像
                  </button>
                  {user.avatar && (
                    <button
                      className="flex items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg w-full transition-colors"
                      onClick={() => {
                        updateAvatar('');
                        setShowAvatarMenu(false);
                      }}
                    >
                      <X size={16} />
                      移除头像
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarChange}
          />

          <div className="pb-2">
            {isEditingName ? (
              <input
                type="text"
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                onBlur={handleNameSubmit}
                onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()}
                className="text-2xl md:text-3xl font-serif font-semibold text-white bg-white/20 backdrop-blur-sm px-3 py-1 rounded-lg outline-none focus:ring-2 focus:ring-amber-accent/50"
                autoFocus
              />
            ) : (
              <h1
                className="text-2xl md:text-3xl font-serif font-semibold text-white text-shadow-soft cursor-pointer hover:text-amber-soft transition-colors"
                onClick={() => {
                  setTempName(user.name);
                  setIsEditingName(true);
                }}
              >
                {user.name}
              </h1>
            )}
            <p className="text-white/70 text-sm mt-1">
              静心阅读，与书为友
            </p>
          </div>
        </div>
      </div>

      <button
        onClick={onUploadClick}
        className="absolute bottom-6 right-6 px-5 py-2.5 bg-amber-accent hover:bg-amber-light text-white rounded-full font-medium shadow-soft-lg hover:shadow-glow-amber transition-all duration-300 flex items-center gap-2 text-sm"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="17 8 12 3 7 8"/>
          <line x1="12" y1="3" x2="12" y2="15"/>
        </svg>
        上传图书
      </button>
    </div>
  );
}
