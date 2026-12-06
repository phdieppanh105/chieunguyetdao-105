import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {Song} from '../types';

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (e: {target: YTPlayerInstance}) => void;
            onStateChange?: (e: {data: number; target: YTPlayerInstance}) => void;
            onError?: () => void;
          };
        },
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

interface MusicPlayerBarProps {
  songs: Song[];
  requestedSongId: string | null;
  onClearRequestedSong: () => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const MusicPlayerBar: React.FC<MusicPlayerBarProps> = ({
  songs,
  requestedSongId,
  onClearRequestedSong,
}) => {
  const activeSongs = useMemo(() => songs.filter((s) => s.isActive), [songs]);

  const [currentSongId, setCurrentSongId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(70);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [seekingValue, setSeekingValue] = useState<number | null>(null);
  const [ytReady, setYtReady] = useState(false);
  const [expandedMobile, setExpandedMobile] = useState(false);

  const playerMountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const ytPlayerReadyRef = useRef(false);
  const hasAutoSelectedInitialRef = useRef(false);
  const playbackConfirmedRef = useRef(false);
  const userStoppedRef = useRef(false);
  const currentSongIdRef = useRef<string | null>(null);
  const allSongsRef = useRef<Song[]>(songs);
  const activeSongsRef = useRef<Song[]>(activeSongs);
  const volumeRef = useRef<number>(volume);

  currentSongIdRef.current = currentSongId;
  allSongsRef.current = songs;
  activeSongsRef.current = activeSongs;
  volumeRef.current = volume;

  const currentIndex = useMemo(
    () => activeSongs.findIndex((s) => s.id === currentSongId),
    [activeSongs, currentSongId],
  );
  const currentSong =
    (currentSongId
      ? activeSongs.find((s) => s.id === currentSongId) ||
        songs.find((s) => s.id === currentSongId)
      : null) ||
    activeSongs[0] ||
    null;

  const playSongById = useCallback(
    (songId: string, opts?: {fromAutoplay?: boolean; allowInactive?: boolean}) => {
      const pool = opts?.allowInactive ? allSongsRef.current : activeSongsRef.current;
      const target = pool.find((s) => s.id === songId);
      if (!target) return;
      userStoppedRef.current = false;
      hasAutoSelectedInitialRef.current = true;
      currentSongIdRef.current = target.id;
      setCurrentSongId(target.id);
      setCurrentTime(0);
      setDuration(0);
      if (
        playerRef.current &&
        ytPlayerReadyRef.current &&
        typeof playerRef.current.loadVideoById === 'function'
      ) {
        playerRef.current.loadVideoById(target.youtubeVideoId);
        playerRef.current.playVideo?.();
        if (!opts?.fromAutoplay) {
          setIsPlaying(true);
        }
      }
    },
    [],
  );

  const handleRandomPlay = useCallback(() => {
    const list = activeSongsRef.current;
    if (list.length === 0) return;
    const pool =
      list.length > 1 && currentSongIdRef.current
        ? list.filter((s) => s.id !== currentSongIdRef.current)
        : list;
    const randomSong = pool[Math.floor(Math.random() * pool.length)];
    playSongById(randomSong.id);
  }, [playSongById]);

  const handleNext = useCallback(() => {
    const list = activeSongsRef.current;
    if (list.length === 0) return;
    const idx = list.findIndex((s) => s.id === currentSongIdRef.current);
    const nextIdx = idx >= 0 ? (idx + 1) % list.length : 0;
    playSongById(list[nextIdx].id);
  }, [playSongById]);

  const handlePrev = useCallback(() => {
    const list = activeSongsRef.current;
    if (list.length === 0) return;
    const idx = list.findIndex((s) => s.id === currentSongIdRef.current);
    const prevIdx = idx >= 0 ? (idx - 1 + list.length) % list.length : 0;
    playSongById(list[prevIdx].id);
  }, [playSongById]);

  // Load YouTube IFrame API once
  useEffect(() => {
    if (window.YT?.Player) {
      setYtReady(true);
      return;
    }

    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      setYtReady(true);
    };

    if (!document.getElementById('youtube-iframe-api')) {
      const tag = document.createElement('script');
      tag.id = 'youtube-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }
  }, []);

  // Initialize hidden YouTube player once API is ready
  useEffect(() => {
    if (!ytReady || !playerMountRef.current || playerRef.current || !window.YT?.Player) return;

    playerRef.current = new window.YT.Player(playerMountRef.current, {
      height: '1',
      width: '1',
      playerVars: {
        autoplay: 1,
        controls: 0,
        playsinline: 1,
        rel: 0,
      },
      events: {
        onReady: (event) => {
          ytPlayerReadyRef.current = true;
          event.target.setVolume?.(volumeRef.current);
          if (userStoppedRef.current) return;

          if (currentSongIdRef.current) {
            const target = allSongsRef.current.find((s) => s.id === currentSongIdRef.current);
            if (target) {
              event.target.loadVideoById(target.youtubeVideoId);
              event.target.playVideo();
              return;
            }
          }

          if (activeSongsRef.current.length > 0 && !hasAutoSelectedInitialRef.current) {
            hasAutoSelectedInitialRef.current = true;
            const list = activeSongsRef.current;
            const randomSong = list[Math.floor(Math.random() * list.length)];
            currentSongIdRef.current = randomSong.id;
            setCurrentSongId(randomSong.id);
            event.target.loadVideoById(randomSong.youtubeVideoId);
            event.target.playVideo();
          }
        },
        onStateChange: (event) => {
          const YTState = window.YT?.PlayerState;
          if (!YTState) return;
          if (event.data === YTState.PLAYING) {
            playbackConfirmedRef.current = true;
            setIsPlaying(true);
            const dur = event.target.getDuration();
            if (Number.isFinite(dur) && dur > 0) setDuration(dur);
          } else if (event.data === YTState.PAUSED) {
            setIsPlaying(false);
          } else if (event.data === YTState.ENDED) {
            handleNext();
          }
        },
        onError: () => {
          // Skip unplayable/unavailable video automatically if more tracks exist
          if (activeSongsRef.current.length > 1) {
            handleNext();
          } else {
            setIsPlaying(false);
          }
        },
      },
    });

    return () => {
      ytPlayerReadyRef.current = false;
      try {
        playerRef.current?.destroy?.();
      } catch {
        // Ignore cleanup error if YouTube iframe is already detached
      }
      playerRef.current = null;
    };
  }, [ytReady, handleNext]);

  // Sync Admin "Phát thử" requests (supports both active and hidden tracks)
  useEffect(() => {
    if (!requestedSongId) return;
    playSongById(requestedSongId, {allowInactive: true});
    onClearRequestedSong();
  }, [requestedSongId, playSongById, onClearRequestedSong]);

  // Sync if current song is deleted or deactivated
  useEffect(() => {
    if (activeSongs.length === 0) {
      if (currentSongId && songs.some((s) => s.id === currentSongId)) {
        return;
      }
      if (ytPlayerReadyRef.current && typeof playerRef.current?.stopVideo === 'function') {
        playerRef.current.stopVideo();
      }
      setCurrentSongId(null);
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      return;
    }

    if (
      currentSongId &&
      !activeSongs.some((s) => s.id === currentSongId) &&
      !songs.some((s) => s.id === currentSongId)
    ) {
      if (ytPlayerReadyRef.current && typeof playerRef.current?.stopVideo === 'function') {
        playerRef.current.stopVideo();
      }
      if (isPlaying) {
        playSongById(activeSongs[0].id);
      } else {
        setCurrentSongId(activeSongs[0].id);
        setCurrentTime(0);
        setDuration(0);
      }
    }
  }, [activeSongs, songs, currentSongId, isPlaying, playSongById]);

  // Immediately try to auto-play a random added song as soon as songs load & player is ready
  useEffect(() => {
    if (!ytReady || activeSongs.length === 0) return;
    if (hasAutoSelectedInitialRef.current || userStoppedRef.current) return;
    const randomSong = activeSongs[Math.floor(Math.random() * activeSongs.length)];
    playSongById(randomSong.id, {fromAutoplay: true});
  }, [ytReady, activeSongs, playSongById]);

  // Fallback: if browser autoplay policy paused unmuted audio before interaction, start cleanly on first tap/click/key
  useEffect(() => {
    const handleFirstUserGesture = (event: Event) => {
      if (playbackConfirmedRef.current || userStoppedRef.current) return;
      const targetEl = event.target as HTMLElement | null;
      if (targetEl?.closest?.('[aria-label="Trình phát nhạc"]')) return;
      const list = activeSongsRef.current;
      if (list.length === 0) return;

      const targetId =
        currentSongIdRef.current && list.some((s) => s.id === currentSongIdRef.current)
          ? currentSongIdRef.current
          : list[Math.floor(Math.random() * list.length)].id;

      playSongById(targetId);
    };

    document.addEventListener('pointerdown', handleFirstUserGesture, {passive: true});
    document.addEventListener('keydown', handleFirstUserGesture, {passive: true});
    return () => {
      document.removeEventListener('pointerdown', handleFirstUserGesture);
      document.removeEventListener('keydown', handleFirstUserGesture);
    };
  }, [playSongById]);

  // Progress timer while playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      if (!playerRef.current || !ytPlayerReadyRef.current) return;
      if (typeof playerRef.current.getCurrentTime !== 'function') return;
      const cur = playerRef.current.getCurrentTime();
      const dur =
        typeof playerRef.current.getDuration === 'function' ? playerRef.current.getDuration() : 0;
      if (Number.isFinite(cur)) setCurrentTime(cur);
      if (Number.isFinite(dur) && dur > 0) setDuration(dur);
    }, 500);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const handleTogglePlay = () => {
    if (!currentSong) return;
    hasAutoSelectedInitialRef.current = true;
    playbackConfirmedRef.current = true;
    userStoppedRef.current = false;

    if (!currentSongId || currentSongId !== currentSong.id) {
      playSongById(currentSong.id);
      return;
    }

    if (isPlaying) {
      if (ytPlayerReadyRef.current) {
        playerRef.current?.pauseVideo?.();
      }
      setIsPlaying(false);
    } else {
      if (ytPlayerReadyRef.current) {
        playerRef.current?.playVideo?.();
      }
      setIsPlaying(true);
    }
  };

  const handleStop = () => {
    userStoppedRef.current = true;
    hasAutoSelectedInitialRef.current = true;
    playbackConfirmedRef.current = true;
    if (ytPlayerReadyRef.current) {
      playerRef.current?.stopVideo?.();
    }
    setIsPlaying(false);
    setCurrentTime(0);
  };

  const handleToggleMute = () => {
    if (!playerRef.current || !ytPlayerReadyRef.current) return;
    if (isMuted || volume === 0) {
      const nextVol = volume === 0 ? 50 : volume;
      if (volume === 0) setVolume(nextVol);
      playerRef.current.unMute?.();
      playerRef.current.setVolume?.(nextVol);
      setIsMuted(false);
    } else {
      playerRef.current.mute?.();
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    if (playerRef.current && ytPlayerReadyRef.current) {
      playerRef.current.setVolume?.(val);
      if (val > 0 && isMuted) {
        playerRef.current.unMute?.();
        setIsMuted(false);
      } else if (val === 0 && !isMuted) {
        playerRef.current.mute?.();
        setIsMuted(true);
      }
    }
  };

  const handleSeekCommit = (seconds: number) => {
    setSeekingValue(null);
    setCurrentTime(seconds);
    if (ytPlayerReadyRef.current) {
      playerRef.current?.seekTo?.(seconds, true);
    }
  };

  const displayTime = seekingValue !== null ? seekingValue : currentTime;

  return (
    <>
      {/* Hidden YouTube Player Container */}
      <div
        aria-hidden="true"
        className="fixed -left-[9999px] -top-[9999px] w-px h-px overflow-hidden pointer-events-none"
      >
        <div ref={playerMountRef} />
      </div>

      {/* Fixed Bottom Music Bar (keeps mobile height <= 15% of viewport when collapsed) */}
      <aside
        aria-label="Trình phát nhạc"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#43302E]/12 dark:border-[#C1DBE8]/18 bg-[#FFFDF7]/92 dark:bg-[#1E1413]/94 backdrop-blur-md shadow-lg"
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2">
          {activeSongs.length === 0 ? (
            <div className="flex items-center justify-between gap-3 py-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-lg bg-[#FFF1B8] text-[#43302E] dark:bg-[#43302E] dark:text-[#FFF1B8] border border-[#43302E]/15 dark:border-[#C1DBE8]/25 flex items-center justify-center text-sm shrink-0"
                >
                  🎵
                </div>
                <span className="text-xs text-[#43302E]/65 dark:text-[#C1DBE8]/75 truncate">
                  Trình phát nhạc — Chưa có bài hát nào trong danh sách
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {/* Main Row */}
              <div className="flex items-center justify-between gap-3">
                {/* Song Thumbnail & Info */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div
                    aria-hidden="true"
                    className={`w-9 h-9 rounded-xl bg-[#FFF1B8] text-[#43302E] dark:bg-[#43302E] dark:text-[#FFF1B8] border border-[#43302E]/15 dark:border-[#C1DBE8]/25 flex items-center justify-center text-base shrink-0 transition-transform duration-300 ${
                      isPlaying ? 'shadow-xs' : ''
                    }`}
                  >
                    <span className={isPlaying ? 'inline-block animate-note-bob' : 'inline-block'}>
                      🎵
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#43302E] dark:text-[#FFFDF7] truncate">
                        {currentSong?.title}
                      </p>
                      {isPlaying && (
                        <span
                          aria-hidden="true"
                          className="inline-flex items-end gap-[2px] h-3 shrink-0"
                        >
                          <span className="w-[2px] h-full rounded-full bg-[#43302E]/70 dark:bg-[#FFF1B8] animate-eq-bar" />
                          <span
                            className="w-[2px] h-full rounded-full bg-[#43302E]/70 dark:bg-[#FFF1B8] animate-eq-bar"
                            style={{animationDelay: '0.22s'}}
                          />
                          <span
                            className="w-[2px] h-full rounded-full bg-[#43302E]/70 dark:bg-[#FFF1B8] animate-eq-bar"
                            style={{animationDelay: '0.45s'}}
                          />
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#43302E]/65 dark:text-[#C1DBE8]/80 truncate">
                      {currentSong?.artist || 'YouTube'}
                    </p>
                  </div>
                </div>

                {/* Transport Controls */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleRandomPlay}
                    aria-label="Phát ngẫu nhiên"
                    title="Phát ngẫu nhiên"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#43302E]/80 dark:text-[#FFF1B8]/90 hover:bg-[#C1DBE8]/35 dark:hover:bg-[#C1DBE8]/15 transition-colors"
                  >
                    <Shuffle className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Bài trước"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#C1DBE8]/35 dark:hover:bg-[#C1DBE8]/15"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Tạm dừng' : 'Phát nhạc'}
                    className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] hover:opacity-90 transition-opacity"
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>

                  <button
                    type="button"
                    onClick={handleStop}
                    aria-label="Dừng nhạc"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#C1DBE8]/35 dark:hover:bg-[#C1DBE8]/15"
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Bài tiếp theo"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#C1DBE8]/35 dark:hover:bg-[#C1DBE8]/15"
                  >
                    <SkipForward className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedMobile((v) => !v)}
                    aria-label="Mở rộng thanh tiến trình và âm lượng"
                    className="sm:hidden min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-[#C1DBE8]/35"
                  >
                    {expandedMobile ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronUp className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Desktop Volume */}
                <div className="hidden sm:flex items-center gap-2 shrink-0 w-32">
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                    className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg hover:bg-[#C1DBE8]/35 dark:hover:bg-[#C1DBE8]/15"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    aria-label="Âm lượng"
                    className="w-full accent-[#43302E] dark:accent-[#FFF1B8] cursor-pointer"
                  />
                </div>
              </div>

              {/* Progress Bar & Mobile Volume (always visible on sm+, toggleable on mobile) */}
              <div
                className={`${
                  expandedMobile ? 'flex' : 'hidden sm:flex'
                } flex-col sm:flex-row sm:items-center gap-2 pb-0.5`}
              >
                <div className="flex items-center gap-2.5 flex-1">
                  <span className="text-[11px] tabular-nums text-[#43302E]/65 dark:text-[#C1DBE8]/80 w-9 text-right">
                    {formatTime(displayTime)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={duration > 0 ? duration : 100}
                    step={0.5}
                    value={Math.min(displayTime, duration > 0 ? duration : 100)}
                    onChange={(e) => setSeekingValue(Number(e.target.value))}
                    onMouseUp={(e) => handleSeekCommit(Number((e.target as HTMLInputElement).value))}
                    onTouchEnd={(e) => handleSeekCommit(Number((e.target as HTMLInputElement).value))}
                    onKeyUp={(e) => handleSeekCommit(Number((e.target as HTMLInputElement).value))}
                    aria-label="Thanh tiến trình bài hát"
                    className="flex-1 h-1.5 accent-[#43302E] dark:accent-[#FFF1B8] cursor-pointer"
                  />
                  <span className="text-[11px] tabular-nums text-[#43302E]/65 dark:text-[#C1DBE8]/80 w-9">
                    {formatTime(duration)}
                  </span>
                </div>

                {/* Mobile Volume Control */}
                <div className="flex sm:hidden items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'Bật tiếng' : 'Tắt tiếng'}
                    className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => handleVolumeChange(Number(e.target.value))}
                    aria-label="Âm lượng"
                    className="flex-1 accent-[#43302E] dark:accent-[#FFF1B8]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
