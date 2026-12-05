import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Dices,
  Eye,
  Gamepad2,
  Heart,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {DEFAULT_EFFECTS_PREFS} from '../lib/effectsPrefs';
import {Character, CharacterStats, EffectsPreferences} from '../types';
import {LazyMediaImage} from './LazyMediaImage';
import {MinigamesPanel} from './MinigamesPanel';

type ToolTab = 'random' | 'leaderboard' | 'minigames' | 'effects';
type RankSortKey = 'composite' | 'chat' | 'like' | 'view';

interface LeftUtilityDockProps {
  characters: Character[];
  statsMap: Record<string, CharacterStats>;
  effects: EffectsPreferences;
  onUpdateEffects: (next: EffectsPreferences) => void;
  onNavigateToCharacter: (characterId: string) => void;
}

export const LeftUtilityDock: React.FC<LeftUtilityDockProps> = ({
  characters,
  statsMap,
  effects,
  onUpdateEffects,
  onNavigateToCharacter,
}) => {
  const [openTab, setOpenTab] = useState<ToolTab | null>(null);
  const [pickedCharacter, setPickedCharacter] = useState<Character | null>(null);
  const [rolling, setRolling] = useState(false);
  const [rankSort, setRankSort] = useState<RankSortKey>('composite');

  const rollTimerRef = useRef<number | null>(null);
  const lastPickedIdRef = useRef<string | null>(null);

  const clearRollTimer = () => {
    if (rollTimerRef.current !== null) {
      window.clearInterval(rollTimerRef.current);
      rollTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearRollTimer();
  }, []);

  // Close drawer on Escape
  useEffect(() => {
    if (!openTab) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenTab(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openTab]);

  const rollRandomCharacter = useCallback(() => {
    clearRollTimer();
    if (characters.length === 0) {
      setPickedCharacter(null);
      setRolling(false);
      return;
    }

    if (characters.length === 1) {
      lastPickedIdRef.current = characters[0].id;
      setPickedCharacter(characters[0]);
      setRolling(false);
      return;
    }

    setRolling(true);
    let step = 0;
    const totalSteps = 7;

    rollTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step < totalSteps) {
        const preview = characters[Math.floor(Math.random() * characters.length)];
        setPickedCharacter(preview);
      } else {
        clearRollTimer();
        const pool = characters.filter((c) => c.id !== lastPickedIdRef.current);
        const candidates = pool.length > 0 ? pool : characters;
        const winner = candidates[Math.floor(Math.random() * candidates.length)];
        lastPickedIdRef.current = winner.id;
        setPickedCharacter(winner);
        setRolling(false);
      }
    }, 65);
  }, [characters]);

  const handleOpenTool = (tab: ToolTab) => {
    if (openTab === tab) {
      if (tab === 'random') {
        rollRandomCharacter();
        return;
      }
      setOpenTab(null);
      return;
    }
    setOpenTab(tab);
    if (tab === 'random') {
      rollRandomCharacter();
    }
  };

  // Live strictly accurate leaderboard from Firestore characters + statsMap
  const rankedCharacters = useMemo(() => {
    const rows = characters.map((char) => {
      const st = statsMap[char.id];
      const viewCount = st?.viewCount ?? 0;
      const chatCount = st?.chatCount ?? 0;
      const likeCount = st?.likeCount ?? 0;
      const compositeScore = chatCount * 3 + likeCount * 2 + viewCount;
      return {
        character: char,
        viewCount,
        chatCount,
        likeCount,
        compositeScore,
      };
    });

    rows.sort((a, b) => {
      if (rankSort === 'chat') {
        if (b.chatCount !== a.chatCount) return b.chatCount - a.chatCount;
      } else if (rankSort === 'like') {
        if (b.likeCount !== a.likeCount) return b.likeCount - a.likeCount;
      } else if (rankSort === 'view') {
        if (b.viewCount !== a.viewCount) return b.viewCount - a.viewCount;
      } else {
        if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
      }

      // Deterministic multi-tier tie-breaker: chat -> like -> view -> name
      if (b.chatCount !== a.chatCount) return b.chatCount - a.chatCount;
      if (b.likeCount !== a.likeCount) return b.likeCount - a.likeCount;
      if (b.viewCount !== a.viewCount) return b.viewCount - a.viewCount;
      return a.character.name.localeCompare(b.character.name, 'vi');
    });

    return rows;
  }, [characters, statsMap, rankSort]);

  const pickedStats = pickedCharacter ? statsMap[pickedCharacter.id] : undefined;

  return (
    <>
      {/* Fixed Floating Vertical Top-Left Toolbar */}
      <nav
        aria-label="Thanh công cụ nổi góc trên bên trái"
        className="fixed left-2.5 sm:left-4 top-[4.25rem] sm:top-20 z-30 flex flex-col gap-1 sm:gap-1.5 p-1 sm:p-1.5 rounded-2xl border border-[#43302E]/18 dark:border-[#C1DBE8]/28 bg-[#FFFDF7]/95 dark:bg-[#271B1A]/95 backdrop-blur-md shadow-lg"
      >
        <button
          type="button"
          onClick={() => handleOpenTool('random')}
          aria-label="Random thỏ?"
          title="Random thỏ?"
          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            openTab === 'random'
              ? 'bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] shadow-xs'
              : 'text-[#43302E] dark:text-[#FFF1B8] hover:bg-[#C1DBE8]/40 dark:hover:bg-[#C1DBE8]/15'
          }`}
        >
          <Dices className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => handleOpenTool('leaderboard')}
          aria-label="Bảng xếp hạng"
          title="Bảng xếp hạng"
          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            openTab === 'leaderboard'
              ? 'bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] shadow-xs'
              : 'text-[#43302E] dark:text-[#FFF1B8] hover:bg-[#C1DBE8]/40 dark:hover:bg-[#C1DBE8]/15'
          }`}
        >
          <Trophy className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => handleOpenTool('minigames')}
          aria-label="Minigame"
          title="Minigame"
          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            openTab === 'minigames'
              ? 'bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] shadow-xs'
              : 'text-[#43302E] dark:text-[#FFF1B8] hover:bg-[#C1DBE8]/40 dark:hover:bg-[#C1DBE8]/15'
          }`}
        >
          <Gamepad2 className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => handleOpenTool('effects')}
          aria-label="Tùy chỉnh hiệu ứng"
          title="Tùy chỉnh hiệu ứng"
          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
            openTab === 'effects'
              ? 'bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] shadow-xs'
              : 'text-[#43302E] dark:text-[#FFF1B8] hover:bg-[#C1DBE8]/40 dark:hover:bg-[#C1DBE8]/15'
          }`}
        >
          <Sparkles className="w-5 h-5" />
        </button>
      </nav>

      {/* Interactive Panel Overlay */}
      {openTab && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tiện ích Chiêu Nguyệt Dao"
          className="fixed inset-0 z-50 bg-[#43302E]/45 dark:bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpenTab(null);
          }}
        >
          <div className="w-full max-w-lg max-h-[86vh] flex flex-col rounded-2xl border border-[#43302E]/15 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFFDF7] shadow-2xl overflow-hidden animate-moon-fade-up">
            {/* Panel Header + Tabs */}
            <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-[#43302E]/10 dark:border-[#C1DBE8]/15 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-semibold">
                  {openTab === 'random' && '🎲 Random thỏ?'}
                  {openTab === 'leaderboard' && '🏆 Bảng xếp hạng'}
                  {openTab === 'minigames' && '🎮 Góc Minigame'}
                  {openTab === 'effects' && '✨ Tùy chỉnh hiệu ứng'}
                </h2>
                <button
                  type="button"
                  onClick={() => setOpenTab(null)}
                  aria-label="Đóng"
                  className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl hover:bg-[#43302E]/10 dark:hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Clean Segmented Switcher */}
              <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#C1DBE8]/25 dark:bg-[#1E1413]">
                <button
                  type="button"
                  onClick={() => {
                    setOpenTab('random');
                    if (!pickedCharacter && characters.length > 0) rollRandomCharacter();
                  }}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors truncate ${
                    openTab === 'random'
                      ? 'bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFF1B8] shadow-2xs'
                      : 'text-[#43302E]/70 dark:text-[#FFFDF7]/70'
                  }`}
                >
                  🎲 Random
                </button>
                <button
                  type="button"
                  onClick={() => setOpenTab('leaderboard')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors truncate ${
                    openTab === 'leaderboard'
                      ? 'bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFF1B8] shadow-2xs'
                      : 'text-[#43302E]/70 dark:text-[#FFFDF7]/70'
                  }`}
                >
                  🏆 Xếp hạng
                </button>
                <button
                  type="button"
                  onClick={() => setOpenTab('minigames')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors truncate ${
                    openTab === 'minigames'
                      ? 'bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFF1B8] shadow-2xs'
                      : 'text-[#43302E]/70 dark:text-[#FFFDF7]/70'
                  }`}
                >
                  🎮 Minigame
                </button>
                <button
                  type="button"
                  onClick={() => setOpenTab('effects')}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors truncate ${
                    openTab === 'effects'
                      ? 'bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFF1B8] shadow-2xs'
                      : 'text-[#43302E]/70 dark:text-[#FFFDF7]/70'
                  }`}
                >
                  ✨ Hiệu ứng
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="p-4 sm:p-5 overflow-y-auto moon-scroll flex-1">
              {/* TAB 1: RANDOM THỎ */}
              {openTab === 'random' && (
                <div className="space-y-4">
                  {characters.length === 0 ? (
                    <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/18 bg-[#C1DBE8]/15 dark:bg-[#1E1413]/70 p-6 text-center text-sm text-[#43302E]/75 dark:text-[#FFFDF7]/75">
                      Hiện chưa có nhân vật nào trong Chuồng Thỏ để chọn ngẫu nhiên.
                    </div>
                  ) : pickedCharacter ? (
                    <div className="rounded-2xl border border-[#43302E]/14 dark:border-[#C1DBE8]/22 bg-gradient-to-b from-[#C1DBE8]/18 via-[#FFFDF7] to-[#FFF1B8]/25 dark:from-[#1E1413] dark:to-[#271B1A] p-4 sm:p-5 text-center space-y-4">
                      <div className="w-36 h-44 mx-auto rounded-2xl overflow-hidden border border-[#43302E]/15 dark:border-[#C1DBE8]/25 shadow-sm">
                        <LazyMediaImage
                          mediaId={pickedCharacter.images?.[0] || pickedCharacter.image}
                          alt={pickedCharacter.name}
                          eager
                          className={`w-full h-full transition-transform duration-150 ${
                            rolling ? 'scale-95 opacity-80' : 'scale-100 opacity-100'
                          }`}
                        />
                      </div>

                      <div>
                        <h3 className="font-display text-2xl font-semibold text-[#43302E] dark:text-[#FFFDF7]">
                          {pickedCharacter.name}
                        </h3>
                        {pickedCharacter.slogan && (
                          <p className="mt-1 text-sm not-italic text-[#43302E]/80 dark:text-[#FFF1B8]/90 line-clamp-2">
                            “{pickedCharacter.slogan}”
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-center gap-4 text-xs text-[#43302E]/75 dark:text-[#C1DBE8]/90">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{pickedStats?.viewCount ?? 0}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{pickedStats?.chatCount ?? 0}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{pickedStats?.likeCount ?? 0}</span>
                        </span>
                      </div>

                      <div className="flex items-center justify-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={rollRandomCharacter}
                          disabled={rolling}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#43302E]/18 dark:border-[#C1DBE8]/25 text-xs font-medium hover:bg-[#C1DBE8]/30 dark:hover:bg-[#C1DBE8]/15 transition-colors"
                        >
                          <Dices className="w-3.5 h-3.5" />
                          <span>{rolling ? 'Đang chọn...' : 'Quay lại'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={rolling}
                          onClick={() => {
                            const targetId = pickedCharacter.id;
                            setOpenTab(null);
                            onNavigateToCharacter(targetId);
                          }}
                          className="inline-flex items-center justify-center min-h-[38px] px-4 py-1.5 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
                        >
                          Di chuyển
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {/* TAB 2: BẢNG XẾP HẠNG TRỰC TIẾP */}
              {openTab === 'leaderboard' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#C1DBE8]/25 dark:bg-[#1E1413]">
                    {(
                      [
                        {key: 'composite', label: 'Tổng hợp'},
                        {key: 'chat', label: 'Lượt chat'},
                        {key: 'like', label: 'Yêu thích'},
                        {key: 'view', label: 'Lượt xem'},
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setRankSort(item.key)}
                        className={`flex-1 min-w-[70px] py-1.5 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                          rankSort === item.key
                            ? 'bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFF1B8] shadow-2xs'
                            : 'text-[#43302E]/70 dark:text-[#FFFDF7]/70'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  {rankedCharacters.length === 0 ? (
                    <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/18 bg-[#C1DBE8]/15 dark:bg-[#1E1413]/70 p-6 text-center text-sm text-[#43302E]/75 dark:text-[#FFFDF7]/75">
                      Chưa có nhân vật nào để xếp hạng.
                    </div>
                  ) : (
                    <ol className="space-y-2.5">
                      {rankedCharacters.map((row, idx) => {
                        const rank = idx + 1;
                        return (
                          <li key={row.character.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenTab(null);
                                onNavigateToCharacter(row.character.id);
                              }}
                              className="w-full text-left rounded-xl border border-[#43302E]/12 dark:border-[#C1DBE8]/18 bg-[#FFFDF7]/85 dark:bg-[#1E1413]/75 hover:bg-[#C1DBE8]/25 dark:hover:bg-[#C1DBE8]/10 p-3 flex items-center gap-3 transition-colors"
                            >
                              <span
                                className={`w-7 text-center font-display text-lg font-bold tabular-nums shrink-0 ${
                                  rank === 1
                                    ? 'text-[#B57B14] dark:text-[#FFF1B8]'
                                    : rank === 2
                                      ? 'text-[#4E6E81] dark:text-[#C1DBE8]'
                                      : rank === 3
                                        ? 'text-[#9A5B4B] dark:text-[#E5A99B]'
                                        : 'text-[#43302E]/55 dark:text-[#FFFDF7]/55'
                                }`}
                              >
                                #{rank}
                              </span>

                              <div className="w-11 h-12 rounded-lg overflow-hidden border border-[#43302E]/12 dark:border-[#C1DBE8]/20 shrink-0">
                                <LazyMediaImage
                                  mediaId={row.character.images?.[0] || row.character.image}
                                  alt={row.character.name}
                                  eager
                                  className="w-full h-full"
                                />
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="font-display text-lg font-semibold leading-snug truncate">
                                  {row.character.name}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#43302E]/75 dark:text-[#C1DBE8]/85">
                                  <span className="inline-flex items-center gap-1" title="Lượt chat">
                                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span className="tabular-nums font-medium">{row.chatCount}</span>
                                  </span>
                                  <span className="inline-flex items-center gap-1" title="Yêu thích">
                                    <Heart className="w-3.5 h-3.5 text-[#D94F68] dark:text-[#F4728A]" aria-hidden="true" />
                                    <span className="tabular-nums font-medium">{row.likeCount}</span>
                                  </span>
                                  <span className="inline-flex items-center gap-1" title="Lượt xem">
                                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span className="tabular-nums font-medium">{row.viewCount}</span>
                                  </span>
                                </div>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              )}

              {/* TAB 3: MINIGAME */}
              {openTab === 'minigames' && <MinigamesPanel />}

              {/* TAB 4: TÙY CHỈNH HIỆU ỨNG */}
              {openTab === 'effects' && (
                <div className="space-y-4">
                  {/* Ambience Intensity */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#43302E]/75 dark:text-[#C1DBE8]/90">
                      Ánh trăng & đốm sáng nền
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#C1DBE8]/25 dark:bg-[#1E1413]">
                      {(
                        [
                          {val: 'off', label: 'Tắt'},
                          {val: 'soft', label: 'Nhẹ nhàng'},
                          {val: 'vivid', label: 'Rực rỡ'},
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => onUpdateEffects({...effects, ambienceLevel: opt.val})}
                          className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors ${
                            effects.ambienceLevel === opt.val
                              ? 'bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFF1B8] shadow-2xs'
                              : 'text-[#43302E]/70 dark:text-[#FFFDF7]/70'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bunny Parade Speed */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#43302E]/75 dark:text-[#C1DBE8]/90">
                        Hoạt ảnh vườn hoa
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateEffects({...effects, showBunnyParade: !effects.showBunnyParade})
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                          effects.showBunnyParade
                            ? 'bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E]'
                            : 'border border-[#43302E]/20 dark:border-[#C1DBE8]/25'
                        }`}
                      >
                        {effects.showBunnyParade ? 'Đang bật' : 'Đã ẩn'}
                      </button>
                    </div>
                    {effects.showBunnyParade && (
                      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#C1DBE8]/25 dark:bg-[#1E1413]">
                        {(
                          [
                            {val: 'calm', label: 'Chậm êm'},
                            {val: 'normal', label: 'Vừa phải'},
                            {val: 'lively', label: 'Năng động'},
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => onUpdateEffects({...effects, bunnyParadeSpeed: opt.val})}
                            className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors ${
                              effects.bunnyParadeSpeed === opt.val
                                ? 'bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFF1B8] shadow-2xs'
                                : 'text-[#43302E]/70 dark:text-[#FFFDF7]/70'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Individual Effect Toggles */}
                  <div className="space-y-2 pt-1">
                    {(
                      [
                        {
                          key: 'shootingStars',
                          label: 'Sao băng bầu trời đêm',
                          desc: 'Lướt nhẹ qua nền trời trên màn hình rộng',
                        },
                        {
                          key: 'fallingPetals',
                          label: 'Cánh hoa ánh trăng rơi',
                          desc: 'Những cánh hoa mỏng nhẹ rơi chậm trên nền',
                        },
                        {
                          key: 'clickSparkles',
                          label: 'Tia sao khi nhấp chạm',
                          desc: 'Lóe nhẹ ngôi sao tại vị trí bạn vừa chạm hoặc bấm',
                        },
                        {
                          key: 'cardHoverGlow',
                          label: 'Hiệu ứng thẻ nhân vật',
                          desc: 'Tai thỏ nhúc nhích và ánh trăng lướt qua ảnh khi rê chuột',
                        },
                      ] as const
                    ).map((item) => {
                      const active = effects[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => onUpdateEffects({...effects, [item.key]: !active})}
                          className="w-full text-left rounded-xl border border-[#43302E]/12 dark:border-[#C1DBE8]/18 px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#C1DBE8]/18 dark:hover:bg-[#C1DBE8]/8 transition-colors"
                        >
                          <div>
                            <p className="text-sm font-medium">{item.label}</p>
                            <p className="text-xs text-[#43302E]/65 dark:text-[#C1DBE8]/75">
                              {item.desc}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                              active
                                ? 'bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E]'
                                : 'bg-[#43302E]/10 dark:bg-white/10 text-[#43302E]/65 dark:text-[#FFFDF7]/65'
                            }`}
                          >
                            {active ? 'Bật' : 'Tắt'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => onUpdateEffects(DEFAULT_EFFECTS_PREFS)}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/22 text-xs font-medium hover:bg-[#C1DBE8]/25 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Khôi phục mặc định</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
