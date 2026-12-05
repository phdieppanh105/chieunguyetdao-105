import React, {useEffect, useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {Camera, LogOut, Save, X} from 'lucide-react';
import {updateUserProfile} from '../lib/firestoreService';
import {UserPublicProfile} from '../types';
import {LazyMediaImage} from './LazyMediaImage';

interface ProfileModalProps {
  open: boolean;
  user: User;
  profile: UserPublicProfile | null;
  onClose: () => void;
  onUpdated: (profile: UserPublicProfile) => void;
  onSignOut: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  user,
  profile,
  onClose,
  onUpdated,
  onSignOut,
}) => {
  const [nickname, setNickname] = useState(profile?.nickname || '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setNickname(profile?.nickname || '');
      setSelectedFile(null);
      setPreviewUrl(null);
      setError('');
      setSavedNotice('');
    }
  }, [open, profile]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  if (!open) return null;

  const googleName = user.displayName || profile?.googleDisplayName || 'Độc giả';
  const currentMediaId = profile?.avatarMediaId || '';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedNotice('');
    try {
      const updated = await updateUserProfile(
        user.uid,
        nickname,
        googleName,
        selectedFile,
        currentMediaId,
      );
      onUpdated(updated);
      setSelectedFile(null);
      setSavedNotice('Đã lưu hồ sơ của bạn trên hệ thống.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật hồ sơ.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl border border-[#43302E]/15 dark:border-[#C1DBE8]/20 bg-[#FFFDF7] dark:bg-[#271B1A] p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-2xl font-semibold text-[#43302E] dark:text-[#FFFDF7]">
            Hồ Sơ Cá Nhân
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hồ sơ"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-[#43302E]/10 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Avatar Upload */}
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 rounded-2xl overflow-hidden border border-[#43302E]/15 dark:border-[#C1DBE8]/25 shrink-0">
              {previewUrl ? (
                <img src={previewUrl} alt="Xem trước ảnh đại diện" className="w-full h-full object-cover" />
              ) : currentMediaId ? (
                <LazyMediaImage
                  mediaId={currentMediaId}
                  alt={nickname || googleName}
                  eager
                  className="w-full h-full"
                />
              ) : (
                <div className="w-full h-full bg-[#C1DBE8]/55 dark:bg-[#C1DBE8]/20 flex items-center justify-center font-display text-2xl font-bold text-[#43302E] dark:text-[#FFFDF7]">
                  {(nickname || googleName).charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 text-xs font-medium text-[#43302E] dark:text-[#FFFDF7] hover:bg-[#C1DBE8]/30 dark:hover:bg-[#C1DBE8]/15 transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>{currentMediaId || previewUrl ? 'Thay đổi ảnh đại diện' : 'Tải ảnh từ thiết bị'}</span>
              </button>
              <p className="mt-1.5 text-xs text-[#43302E]/60 dark:text-[#FFFDF7]/60">
                Ảnh được lưu đồng bộ trên mọi thiết bị.
              </p>
            </div>
          </div>

          {/* Nickname */}
          <div>
            <label
              htmlFor="profile-nickname"
              className="block text-sm font-medium text-[#43302E] dark:text-[#FFFDF7] mb-1.5"
            >
              Biệt Danh hiển thị khi bình luận
            </label>
            <input
              id="profile-nickname"
              type="text"
              maxLength={60}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={`Mặc định theo Google: ${googleName}`}
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm text-[#43302E] dark:text-[#FFFDF7] focus:outline-none focus:ring-2 focus:ring-[#C1DBE8]"
            />
            <p className="mt-1.5 text-xs text-[#43302E]/60 dark:text-[#FFFDF7]/60">
              Nếu để trống, hệ thống sẽ hiển thị tên tài khoản Google của bạn ({googleName}).
            </p>
          </div>

          {error && (
            <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}
          {savedNotice && (
            <p className="text-xs text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 rounded-lg">
              {savedNotice}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onSignOut();
              }}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/20 text-xs font-medium text-[#43302E]/75 dark:text-[#FFFDF7]/75 hover:bg-[#43302E]/10 dark:hover:bg-white/10"
            >
              <LogOut className="w-4 h-4" />
              <span>Đăng xuất</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : 'Lưu hồ sơ'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
