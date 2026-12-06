import React, {useEffect, useRef, useState} from 'react';
import {ImagePlus, Save, Trash2, X} from 'lucide-react';
import {
  ImageSlotInput,
  createCharacter,
  updateCharacter,
} from '../lib/firestoreService';
import {Character} from '../types';
import {LazyMediaImage} from './LazyMediaImage';

interface CharacterFormModalProps {
  open: boolean;
  editingCharacter: Character | null;
  adminUid: string;
  onClose: () => void;
  onSaved: () => void;
}

type LocalSlot =
  | {key: string; type: 'existing'; mediaId: string}
  | {key: string; type: 'file'; file: File; previewUrl: string};

function isValidHttpUrl(val: string): boolean {
  if (!val.trim()) return true;
  try {
    const parsed = new URL(val.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const CharacterFormModal: React.FC<CharacterFormModalProps> = ({
  open,
  editingCharacter,
  adminUid,
  onClose,
  onSaved,
}) => {
  const [name, setName] = useState('');
  const [slogan, setSlogan] = useState('');
  const [hashtagsText, setHashtagsText] = useState('');
  const [characterInfo, setCharacterInfo] = useState('');
  const [story, setStory] = useState('');
  const [firstMessage, setFirstMessage] = useState('');
  const [moonNote, setMoonNote] = useState('');
  const [googleAIStudioLink, setGoogleAIStudioLink] = useState('');
  const [nglLink, setNglLink] = useState('');
  const [imageSlots, setImageSlots] = useState<LocalSlot[]>([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingCharacter) {
      setName(editingCharacter.name || '');
      setSlogan(editingCharacter.slogan || '');
      setHashtagsText((editingCharacter.hashtags || []).join(', '));
      setCharacterInfo(editingCharacter.characterInfo || '');
      setStory(editingCharacter.story || '');
      setFirstMessage(editingCharacter.firstMessage || '');
      setMoonNote(editingCharacter.moonNote || '');
      setGoogleAIStudioLink(editingCharacter.googleAIStudioLink || '');
      setNglLink(editingCharacter.nglLink || '');
      const existingIds = editingCharacter.images?.length
        ? editingCharacter.images
        : editingCharacter.image
          ? [editingCharacter.image]
          : [];
      setImageSlots(
        existingIds.slice(0, 3).map((mediaId, i) => ({
          key: `existing_${mediaId}_${i}`,
          type: 'existing',
          mediaId,
        })),
      );
    } else {
      setName('');
      setSlogan('');
      setHashtagsText('');
      setCharacterInfo('');
      setStory('');
      setFirstMessage('');
      setMoonNote('');
      setGoogleAIStudioLink('');
      setNglLink('');
      setImageSlots([]);
    }
    setError('');
  }, [open, editingCharacter]);

  const imageSlotsRef = useRef<LocalSlot[]>([]);
  imageSlotsRef.current = imageSlots;

  useEffect(() => {
    return () => {
      imageSlotsRef.current.forEach((slot) => {
        if (slot.type === 'file') URL.revokeObjectURL(slot.previewUrl);
      });
    };
  }, []);

  if (!open) return null;

  const handlePickImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const remaining = 3 - imageSlots.length;
    if (remaining <= 0) {
      setError('Tối đa 3 ảnh cho mỗi nhân vật.');
      return;
    }

    const chosen = files.slice(0, remaining).map((file, idx) => ({
      key: `file_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'file' as const,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setImageSlots((prev) => [...prev, ...chosen]);
    setError('');
    e.target.value = '';
  };

  const handleRemoveImage = (key: string) => {
    setImageSlots((prev) => {
      const target = prev.find((s) => s.key === key);
      if (target?.type === 'file') URL.revokeObjectURL(target.previewUrl);
      return prev.filter((s) => s.key !== key);
    });
  };

  const parseHashtags = (raw: string): string[] => {
    return raw
      .split(/[\n,]+/)
      .map((part) => part.trim().replace(/^#+/, '').trim())
      .filter(Boolean)
      .slice(0, 15);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Vui lòng nhập Tên nhân vật.');
      return;
    }
    if (imageSlots.length < 1 || imageSlots.length > 3) {
      setError('Vui lòng tải lên từ 1 đến 3 ảnh nhân vật.');
      return;
    }
    if (!isValidHttpUrl(googleAIStudioLink)) {
      setError('Link Google AI Studio phải bắt đầu bằng http:// hoặc https:// (hoặc để trống).');
      return;
    }
    if (!isValidHttpUrl(nglLink)) {
      setError('Link NGL phải bắt đầu bằng http:// hoặc https:// (hoặc để trống).');
      return;
    }

    const normalizeUrlScheme = (val: string) =>
      val.trim().replace(/^https?:\/\//i, (match) => match.toLowerCase());

    const input = {
      name: name.trim(),
      slogan: slogan.trim(),
      hashtags: parseHashtags(hashtagsText),
      characterInfo,
      story,
      firstMessage,
      moonNote,
      googleAIStudioLink: normalizeUrlScheme(googleAIStudioLink),
      nglLink: normalizeUrlScheme(nglLink),
    };

    setSaving(true);
    try {
      if (editingCharacter) {
        const mappedSlots: ImageSlotInput[] = imageSlots.map((s) =>
          s.type === 'existing'
            ? {type: 'existing', mediaId: s.mediaId}
            : {type: 'file', file: s.file},
        );
        await updateCharacter(editingCharacter, input, mappedSlots, adminUid);
      } else {
        const files = imageSlots
          .filter((s): s is Extract<LocalSlot, {type: 'file'}> => s.type === 'file')
          .map((s) => s.file);
        await createCharacter(input, files, adminUid);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu nhân vật.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl border border-[#43302E]/15 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#271B1A] shadow-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-[#43302E]/10 dark:border-[#C1DBE8]/15 flex items-center justify-between shrink-0">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#43302E] dark:text-[#FFFDF7]">
            {editingCharacter ? '✎ Chỉnh Sửa Nhân Vật' : '＋ Thêm Nhân Vật Mới'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng biểu mẫu"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-[#43302E]/10 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto moon-scroll p-5 sm:p-6 space-y-6">
          {/* Thông Tin Cơ Bản */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#43302E]/65 dark:text-[#C1DBE8]/85">
              Thông tin cơ bản
            </h3>

            <div>
              <label htmlFor="char-name" className="block text-sm font-medium mb-1.5">
                Tên nhân vật *
              </label>
              <input
                id="char-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên nhân vật..."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm focus:outline-none focus:ring-2 focus:ring-[#C1DBE8]"
              />
            </div>

            {/* 1 to 3 Character Images from Device */}
            <div>
              <span className="block text-sm font-medium mb-1.5">
                Ảnh nhân vật * (1 đến 3 ảnh từ thiết bị)
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePickImages}
                className="sr-only"
              />
              <div className="grid grid-cols-3 gap-3">
                {imageSlots.map((slot, idx) => (
                  <div
                    key={slot.key}
                    className="relative aspect-[3/4] rounded-xl overflow-hidden border border-[#43302E]/15 dark:border-[#C1DBE8]/20 group"
                  >
                    {slot.type === 'existing' ? (
                      <LazyMediaImage
                        mediaId={slot.mediaId}
                        alt={`Ảnh ${idx + 1}`}
                        eager
                        className="w-full h-full"
                      />
                    ) : (
                      <img
                        src={slot.previewUrl}
                        alt={`Ảnh ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(slot.key)}
                      aria-label="Xóa ảnh"
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-[#43302E]/85 text-[#FFFDF7] flex items-center justify-center hover:bg-red-700 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {imageSlots.length < 3 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-[3/4] rounded-xl border-2 border-dashed border-[#43302E]/25 dark:border-[#C1DBE8]/30 flex flex-col items-center justify-center gap-2 text-xs font-medium text-[#43302E]/70 dark:text-[#C1DBE8]/85 hover:bg-[#C1DBE8]/20 dark:hover:bg-[#C1DBE8]/10 transition-colors p-2 text-center"
                  >
                    <ImagePlus className="w-5 h-5" />
                    <span>Chọn ảnh ({imageSlots.length}/3)</span>
                  </button>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="char-slogan" className="block text-sm font-medium mb-1.5">
                Slogan nhân vật
              </label>
              <input
                id="char-slogan"
                type="text"
                maxLength={240}
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
                placeholder="Câu nói hoặc khẩu hiệu đặc trưng..."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm focus:outline-none focus:ring-2 focus:ring-[#C1DBE8]"
              />
            </div>

            <div>
              <label htmlFor="char-hashtags" className="block text-sm font-medium mb-1.5">
                Hashtag (cho phép dấu cách bên trong, phân tách bằng dấu phẩy)
              </label>
              <input
                id="char-hashtags"
                type="text"
                value={hashtagsText}
                onChange={(e) => setHashtagsText(e.target.value)}
                placeholder="Ví dụ: #Ánh Trăng, #Cổ Trang, #Huyền Bí"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm focus:outline-none focus:ring-2 focus:ring-[#C1DBE8]"
              />
            </div>
          </div>

          <div className="h-px bg-[#43302E]/10 dark:bg-[#C1DBE8]/15" />

          {/* Nội Dung */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#43302E]/65 dark:text-[#C1DBE8]/85">
              Nội dung
            </h3>

            <div>
              <label htmlFor="char-info" className="block text-sm font-medium mb-1.5">
                Thông Tin Nhân Vật
              </label>
              <textarea
                id="char-info"
                rows={4}
                maxLength={20000}
                value={characterInfo}
                onChange={(e) => setCharacterInfo(e.target.value)}
                placeholder="Tuổi tác, ngoại hình, tính cách, thân thế..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm focus:outline-none focus:ring-2 focus:ring-[#C1DBE8] resize-y"
              />
            </div>

            <div>
              <label htmlFor="char-story" className="block text-sm font-medium mb-1.5">
                Cốt Truyện
              </label>
              <textarea
                id="char-story"
                rows={6}
                maxLength={80000}
                value={story}
                onChange={(e) => setStory(e.target.value)}
                placeholder="Nhập toàn bộ cốt truyện..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm focus:outline-none focus:ring-2 focus:ring-[#C1DBE8] resize-y"
              />
            </div>

            <div>
              <label htmlFor="char-first-msg" className="block text-sm font-medium mb-1.5">
                Tin Nhắn Đầu
              </label>
              <textarea
                id="char-first-msg"
                rows={5}
                maxLength={30000}
                value={firstMessage}
                onChange={(e) => setFirstMessage(e.target.value)}
                placeholder="Lời mở đầu / tin nhắn đầu tiên của nhân vật..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm focus:outline-none focus:ring-2 focus:ring-[#C1DBE8] resize-y"
              />
            </div>

            <div>
              <label htmlFor="char-moon-note" className="block text-sm font-medium mb-1.5">
                Note
              </label>
              <textarea
                id="char-moon-note"
                rows={3}
                maxLength={15000}
                value={moonNote}
                onChange={(e) => setMoonNote(e.target.value)}
                placeholder="Ghi chú từ Chiêu Nguyệt Dao..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm focus:outline-none focus:ring-2 focus:ring-[#C1DBE8] resize-y"
              />
            </div>
          </div>

          <div className="h-px bg-[#43302E]/10 dark:bg-[#C1DBE8]/15" />

          {/* Liên Kết */}
          <div className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#43302E]/65 dark:text-[#C1DBE8]/85">
              Liên kết
            </h3>

            <div>
              <label htmlFor="char-ggai" className="block text-sm font-medium mb-1.5">
                Link Google AI Studio
              </label>
              <input
                id="char-ggai"
                type="url"
                maxLength={1000}
                value={googleAIStudioLink}
                onChange={(e) => setGoogleAIStudioLink(e.target.value)}
                placeholder="Để trống nếu chưa có (sẽ hiển thị 🔒 Loading...)"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm focus:outline-none focus:ring-2 focus:ring-[#C1DBE8]"
              />
            </div>

            <div>
              <label htmlFor="char-ngl" className="block text-sm font-medium mb-1.5">
                Link NGL / Giải Đáp Thắc Mắc
              </label>
              <input
                id="char-ngl"
                type="url"
                maxLength={1000}
                value={nglLink}
                onChange={(e) => setNglLink(e.target.value)}
                placeholder="https://ngl.link/..."
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm focus:outline-none focus:ring-2 focus:ring-[#C1DBE8]"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 rounded-xl">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 text-sm font-medium hover:bg-[#43302E]/10 dark:hover:bg-white/10"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 min-h-[44px] px-6 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : 'LƯU NHÂN VẬT'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
