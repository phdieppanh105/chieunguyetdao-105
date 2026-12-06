import React, {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Play,
  Trash2,
} from 'lucide-react';
import {
  addSong,
  deleteSongPermanently,
  swapSongsOrder,
  toggleSongActive,
} from '../lib/firestoreService';
import {
  extractYouTubeVideoId,
  fetchYouTubeMetadata,
  normalizeYouTubeUrl,
} from '../lib/youtube';
import {Song} from '../types';

interface MusicManagerProps {
  songs: Song[];
  adminUid: string;
  onPreviewPlaySong: (songId: string) => void;
}

interface PendingPreview {
  youtubeUrl: string;
  youtubeVideoId: string;
  title: string;
  artist: string;
}

export const MusicManager: React.FC<MusicManagerProps> = ({
  songs,
  adminUid,
  onPreviewPlaySong,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [preview, setPreview] = useState<PendingPreview | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [songToDelete, setSongToDelete] = useState<Song | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleAnalyzeUrl = async (raw: string) => {
    setUrlInput(raw);
    setError('');
    setPreview(null);

    const videoId = extractYouTubeVideoId(raw);
    if (!videoId) return;

    setLoadingPreview(true);
    try {
      const meta = await fetchYouTubeMetadata(videoId);
      setPreview({
        youtubeUrl: normalizeYouTubeUrl(videoId),
        youtubeVideoId: videoId,
        title: meta.title,
        artist: meta.artist,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Không thể đọc thông tin bài nhạc từ YouTube.',
      );
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleConfirmAdd = async () => {
    if (!preview) return;
    setSaving(true);
    setError('');
    try {
      const maxOrder = songs.reduce((max, s) => Math.max(max, s.order), 0);
      await addSong({
        title: preview.title,
        artist: preview.artist,
        youtubeUrl: preview.youtubeUrl,
        youtubeVideoId: preview.youtubeVideoId,
        createdBy: adminUid,
        order: maxOrder + 1,
      });
      setUrlInput('');
      setPreview(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bài nhạc.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!songToDelete) return;
    setDeleting(true);
    try {
      await deleteSongPermanently(songToDelete.id);
      setSongToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa bài nhạc.');
    } finally {
      setDeleting(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= songs.length) return;
    setError('');
    try {
      await swapSongsOrder(songs[index], songs[targetIdx]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đổi thứ tự bài hát.');
    }
  };

  const handleToggleActive = async (song: Song) => {
    setError('');
    try {
      await toggleSongActive(song);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái bài hát.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFFDF7]/90 dark:bg-[#271B1A]/90 p-5 sm:p-6">
        <h3 className="font-display text-2xl font-semibold mb-1">🎵 QUẢN LÝ NHẠC</h3>
        <p className="text-xs sm:text-sm text-[#43302E]/70 dark:text-[#FFFDF7]/70 mb-4">
          Dán đường dẫn YouTube (watch, youtu.be, embed...) để thêm vào danh sách phát đồng bộ cho mọi người dùng.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Link2 className="w-4 h-4 text-[#43302E]/50 dark:text-[#C1DBE8]/65 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => handleAnalyzeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=... hoặc https://youtu.be/..."
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm focus:outline-none focus:ring-2 focus:ring-[#C1DBE8]"
            />
          </div>
          {urlInput && !preview && !loadingPreview && (
            <button
              type="button"
              onClick={() => handleAnalyzeUrl(urlInput)}
              className="min-h-[44px] px-4 rounded-xl bg-[#C1DBE8] text-[#43302E] text-sm font-medium shrink-0"
            >
              Kiểm tra link
            </button>
          )}
        </div>

        {loadingPreview && (
          <p className="mt-3 text-xs text-[#43302E]/65 dark:text-[#C1DBE8]/80">
            Đang nhận diện YouTube Video ID và tên bài nhạc gốc...
          </p>
        )}

        {error && (
          <p className="mt-3 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 px-3.5 py-2 rounded-xl">
            {error}
          </p>
        )}

        {/* Preview Before Confirm */}
        {preview && (
          <div className="mt-4 rounded-2xl border border-[#43302E]/15 dark:border-[#C1DBE8]/25 bg-[#C1DBE8]/22 dark:bg-[#C1DBE8]/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                aria-hidden="true"
                className="w-12 h-12 rounded-xl bg-[#FFF1B8] text-[#43302E] dark:bg-[#43302E] dark:text-[#FFF1B8] border border-[#43302E]/15 dark:border-[#C1DBE8]/25 flex items-center justify-center text-xl shrink-0 shadow-xs"
              >
                🎵
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm text-[#43302E] dark:text-[#FFFDF7] truncate">
                  {preview.title}
                </p>
                <p className="text-xs text-[#43302E]/70 dark:text-[#C1DBE8]/85 truncate">
                  {preview.artist} · ID: {preview.youtubeVideoId}
                </p>
                <p className="text-[11px] text-[#43302E]/55 dark:text-[#FFFDF7]/55 truncate">
                  {preview.youtubeUrl}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmAdd}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium hover:opacity-90 disabled:opacity-50 shrink-0"
            >
              <Check className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : 'Xác nhận thêm nhạc'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Song List */}
      <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFFDF7]/90 dark:bg-[#271B1A]/90 p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <h4 className="font-display text-xl font-semibold">Danh sách bài hát</h4>
          <span className="text-xs text-[#43302E]/65 dark:text-[#C1DBE8]/80 tabular-nums">
            {songs.length} bài hát
          </span>
        </div>

        {songs.length === 0 ? (
          <p className="text-sm text-[#43302E]/60 dark:text-[#FFFDF7]/60 py-6 text-center">
            Chưa có bài hát nào trong hệ thống.
          </p>
        ) : (
          <div className="space-y-3">
            {songs.map((song, idx) => (
              <div
                key={song.id}
                className="rounded-xl border border-[#43302E]/10 dark:border-[#C1DBE8]/15 bg-[#FFFDF7] dark:bg-[#1E1413] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-semibold tabular-nums text-[#43302E]/55 dark:text-[#C1DBE8]/70 w-6 text-center shrink-0">
                    #{idx + 1}
                  </span>

                  <div
                    aria-hidden="true"
                    className="w-10 h-10 rounded-xl bg-[#FFF1B8] text-[#43302E] dark:bg-[#43302E] dark:text-[#FFF1B8] border border-[#43302E]/15 dark:border-[#C1DBE8]/25 flex items-center justify-center text-base shrink-0"
                  >
                    🎵
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#43302E] dark:text-[#FFFDF7] truncate">
                      {song.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#43302E]/65 dark:text-[#C1DBE8]/80">
                      <span>{song.isActive ? 'Đang bật' : 'Đã ẩn'}</span>
                      <span aria-hidden="true">·</span>
                      <a
                        href={song.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        <span>YouTube</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      {song.createdAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {song.createdAt.toDate().toLocaleDateString('vi-VN')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onPreviewPlaySong(song.id)}
                    title="Phát thử"
                    className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-lg bg-[#C1DBE8]/45 dark:bg-[#C1DBE8]/20 text-xs font-medium hover:bg-[#C1DBE8]/75 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Phát thử</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Tăng thứ tự phát"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[#43302E]/15 dark:border-[#C1DBE8]/20 disabled:opacity-35 hover:bg-[#43302E]/10"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === songs.length - 1}
                    aria-label="Giảm thứ tự phát"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[#43302E]/15 dark:border-[#C1DBE8]/20 disabled:opacity-35 hover:bg-[#43302E]/10"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleActive(song)}
                    title={song.isActive ? 'Ẩn bài hát' : 'Hiện bài hát'}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-[#43302E]/15 dark:border-[#C1DBE8]/20 hover:bg-[#43302E]/10"
                  >
                    {song.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSongToDelete(song)}
                    aria-label="Xóa nhạc"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg border border-red-300 dark:border-red-900/60 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Song Confirmation Modal */}
      {songToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#43302E]/15 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#271B1A] p-6 shadow-xl">
            <h3 className="font-display text-2xl font-semibold mb-2">Xác nhận xóa nhạc</h3>
            <p className="text-sm text-[#43302E]/85 dark:text-[#FFFDF7]/85 leading-relaxed">
              Bạn có chắc chắn muốn xóa bài hát này khỏi danh sách nhạc?
            </p>
            <p className="mt-2 text-xs text-[#43302E]/65 dark:text-[#C1DBE8]/80 truncate">
              Bài hát: {songToDelete.title}
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSongToDelete(null)}
                disabled={deleting}
                className="min-h-[40px] px-4 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 text-sm font-medium"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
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
