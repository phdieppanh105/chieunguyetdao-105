import React, {useState} from 'react';
import {
  Bell,
  CheckCheck,
  Edit3,
  ExternalLink,
  Music,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  deleteCharacterPermanently,
  deleteNotification,
  markNotificationRead,
} from '../lib/firestoreService';
import {AdminNotification, Character, Song} from '../types';
import {CharacterFormModal} from './CharacterFormModal';
import {LazyMediaImage} from './LazyMediaImage';
import {MusicManager} from './MusicManager';

interface AdminDashboardProps {
  adminUid: string;
  characters: Character[];
  songs: Song[];
  notifications: AdminNotification[];
  onSelectCharacter: (id: string) => void;
  onPreviewPlaySong: (songId: string) => void;
}

type AdminTab = 'characters' | 'music' | 'notifications';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  adminUid,
  characters,
  songs,
  notifications,
  onSelectCharacter,
  onPreviewPlaySong,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('characters');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [characterToDelete, setCharacterToDelete] = useState<Character | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleConfirmDeleteCharacter = async () => {
    if (!characterToDelete) return;
    setDeleting(true);
    setError('');
    try {
      await deleteCharacterPermanently(characterToDelete);
      setCharacterToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa nhân vật.');
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenNotification = async (notif: AdminNotification) => {
    if (!notif.isRead) {
      try {
        await markNotificationRead(notif.id);
      } catch (err) {
        console.warn('Mark notification read skipped:', err);
      }
    }
    onSelectCharacter(notif.characterId);
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await markNotificationRead(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật thông báo.');
    }
  };

  const handleDeleteNotification = async (id: string) => {
    try {
      await deleteNotification(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa thông báo.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-32">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#43302E] dark:text-[#FFF1B8]">
            Quản trị viên
          </h1>
          <p className="mt-1 text-sm text-[#43302E]/70 dark:text-[#C1DBE8]/85">
            Quản lý nhân vật, danh sách nhạc YouTube và thông báo bình luận từ độc giả.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingCharacter(null);
            setFormOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-semibold hover:opacity-90 transition-opacity shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>＋ THÊM NHÂN VẬT</span>
        </button>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#C1DBE8]/30 dark:bg-[#271B1A] border border-[#43302E]/10 dark:border-[#C1DBE8]/15 mb-6">
        <button
          type="button"
          onClick={() => setActiveTab('characters')}
          className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'characters'
              ? 'bg-[#FFFDF7] dark:bg-[#43302E] text-[#43302E] dark:text-[#FFF1B8] shadow-xs'
              : 'text-[#43302E]/75 dark:text-[#FFFDF7]/75 hover:text-[#43302E] dark:hover:text-[#FFFDF7]'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Nhân vật ({characters.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('music')}
          className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'music'
              ? 'bg-[#FFFDF7] dark:bg-[#43302E] text-[#43302E] dark:text-[#FFF1B8] shadow-xs'
              : 'text-[#43302E]/75 dark:text-[#FFFDF7]/75 hover:text-[#43302E] dark:hover:text-[#FFFDF7]'
          }`}
        >
          <Music className="w-4 h-4" />
          <span>Thêm/Xoá Nhạc ({songs.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('notifications')}
          className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'notifications'
              ? 'bg-[#FFFDF7] dark:bg-[#43302E] text-[#43302E] dark:text-[#FFF1B8] shadow-xs'
              : 'text-[#43302E]/75 dark:text-[#FFFDF7]/75 hover:text-[#43302E] dark:hover:text-[#FFFDF7]'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>Thông Báo ({unreadCount})</span>
        </button>
      </div>

      {error && (
        <p className="mb-4 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 rounded-xl">
          {error}
        </p>
      )}

      {/* Characters Management Tab */}
      {activeTab === 'characters' && (
        <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFFDF7]/90 dark:bg-[#271B1A]/90 p-5 sm:p-6">
          {characters.length === 0 ? (
            <div className="text-center py-12">
              <p className="font-display text-2xl font-semibold text-[#43302E] dark:text-[#FFFDF7]">
                Danh sách nhân vật đang trống
              </p>
              <p className="mt-2 text-sm text-[#43302E]/65 dark:text-[#FFFDF7]/65">
                Nhấn “＋ THÊM NHÂN VẬT” để tạo nhân vật đầu tiên trên hệ thống.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {characters.map((char) => (
                <div
                  key={char.id}
                  className="rounded-xl border border-[#43302E]/10 dark:border-[#C1DBE8]/15 bg-[#FFFDF7] dark:bg-[#1E1413] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <LazyMediaImage
                      mediaId={char.images?.[0] || char.image}
                      alt={char.name}
                      className="w-14 h-14 rounded-xl shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-xl font-semibold text-[#43302E] dark:text-[#FFFDF7] truncate">
                        {char.name}
                      </p>
                      <p className="text-xs text-[#43302E]/65 dark:text-[#C1DBE8]/80 truncate">
                        {char.slogan || 'Không có slogan'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => onSelectCharacter(char.id)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-[#43302E]/15 dark:border-[#C1DBE8]/20 text-xs font-medium hover:bg-[#C1DBE8]/30 dark:hover:bg-[#C1DBE8]/15"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Xem</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingCharacter(char);
                        setFormOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#C1DBE8]/50 dark:bg-[#C1DBE8]/20 text-xs font-medium hover:bg-[#C1DBE8]/80"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>✎ Chỉnh Sửa</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCharacterToDelete(char)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-red-300 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>🗑 Xóa Nhân Vật</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Music Management Tab */}
      {activeTab === 'music' && (
        <MusicManager
          songs={songs}
          adminUid={adminUid}
          onPreviewPlaySong={onPreviewPlaySong}
        />
      )}

      {/* Notifications Tab */}
      {activeTab === 'notifications' && (
        <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFFDF7]/90 dark:bg-[#271B1A]/90 p-5 sm:p-6">
          {notifications.length === 0 ? (
            <p className="text-center py-10 text-sm text-[#43302E]/60 dark:text-[#FFFDF7]/60">
              Chưa có thông báo bình luận nào.
            </p>
          ) : (
            <div className="space-y-3">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    notif.isRead
                      ? 'border-[#43302E]/10 dark:border-[#C1DBE8]/15 bg-[#FFFDF7] dark:bg-[#1E1413]'
                      : 'border-[#43302E]/25 dark:border-[#FFF1B8]/40 bg-[#FFF1B8]/35 dark:bg-[#FFF1B8]/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleOpenNotification(notif)}
                    className="text-left flex-1 min-w-0"
                  >
                    <p className="text-sm font-medium text-[#43302E] dark:text-[#FFFDF7]">
                      <strong>{notif.authorName}</strong>{' '}
                      {notif.type === 'reply' ? 'đã trả lời bình luận tại' : 'đã bình luận tại'}{' '}
                      <span className="underline">{notif.characterName}</span>
                    </p>
                    <p className="mt-1 text-xs text-[#43302E]/75 dark:text-[#FFFDF7]/75 line-clamp-2">
                      “{notif.preview}”
                    </p>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {!notif.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkNotificationRead(notif.id)}
                        title="Đánh dấu đã đọc"
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[#43302E]/15 dark:border-[#C1DBE8]/20 hover:bg-[#C1DBE8]/35"
                      >
                        <CheckCheck className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteNotification(notif.id)}
                      aria-label="Xóa thông báo"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[#43302E]/15 dark:border-[#C1DBE8]/20 hover:text-red-700 dark:hover:text-red-300"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Character Modal */}
      <CharacterFormModal
        open={formOpen}
        editingCharacter={editingCharacter}
        adminUid={adminUid}
        onClose={() => {
          setFormOpen(false);
          setEditingCharacter(null);
        }}
        onSaved={() => {}}
      />

      {/* Delete Character Confirmation Modal */}
      {characterToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#43302E]/15 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#271B1A] p-6 shadow-xl">
            <h3 className="font-display text-2xl font-semibold mb-2">Xác nhận xóa nhân vật</h3>
            <p className="text-sm text-[#43302E]/85 dark:text-[#FFFDF7]/85 leading-relaxed">
              Bạn có chắc chắn muốn xóa nhân vật này không? Hành động này không thể hoàn tác.
            </p>
            <p className="mt-2 text-xs text-[#43302E]/65 dark:text-[#C1DBE8]/80">
              Nhân vật: <strong>{characterToDelete.name}</strong>
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setCharacterToDelete(null)}
                disabled={deleting}
                className="min-h-[40px] px-4 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 text-sm font-medium"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCharacter}
                disabled={deleting}
                className="min-h-[40px] px-4 rounded-xl bg-red-700 text-white text-sm font-medium hover:bg-red-800 disabled:opacity-50"
              >
                {deleting ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
