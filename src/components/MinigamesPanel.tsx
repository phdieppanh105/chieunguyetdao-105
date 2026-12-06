import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Heart, RotateCcw, Sparkles, Trophy, Volume2, VolumeX} from 'lucide-react';

type MiniGameTab = 'whack' | 'memory' | 'catcher';

// Subtle Web Audio API chimes (no external files, zero network calls)
function playTone(freq: number, durationMs = 90, type: OscillatorType = 'sine', enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, durationMs + 60);
  } catch {
    // Ignore audio context restriction
  }
}

// --- Game 1: Moon Bunny Reflex (3x3 Burrow Tapper) ---
type BurrowKind = 'cream' | 'star' | 'carrot' | 'cloud';

interface BurrowSlot {
  id: number;
  kind: BurrowKind | null;
  hitText: string | null;
}

const MoonBunnyReflex: React.FC<{soundEnabled: boolean}> = ({soundEnabled}) => {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(25);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('moon-game-whack-best') || 0);
    } catch {
      return 0;
    }
  });
  const [slots, setSlots] = useState<BurrowSlot[]>(() =>
    Array.from({length: 9}, (_, id) => ({id, kind: null, hitText: null})),
  );

  const scoreRef = useRef(0);
  scoreRef.current = score;

  const startGame = () => {
    setScore(0);
    setCombo(0);
    setTimeLeft(25);
    setSlots(Array.from({length: 9}, (_, id) => ({id, kind: null, hitText: null})));
    setPhase('playing');
    playTone(523, 100, 'triangle', soundEnabled);
  };

  useEffect(() => {
    if (phase !== 'playing') return;

    const timerId = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('over');
          setBestScore((b) => {
            const nextBest = Math.max(b, scoreRef.current);
            try {
              localStorage.setItem('moon-game-whack-best', String(nextBest));
            } catch {
              // ignore
            }
            return nextBest;
          });
          playTone(660, 160, 'triangle', soundEnabled);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const spawnerId = window.setInterval(() => {
      setSlots((prev) => {
        const next = prev.map((s) => ({...s, kind: null as BurrowKind | null, hitText: null}));
        const count = Math.random() < 0.45 ? 2 : 1;
        const used = new Set<number>();
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * 9);
          if (used.has(idx)) continue;
          used.add(idx);
          const roll = Math.random();
          const kind: BurrowKind =
            roll < 0.5 ? 'cream' : roll < 0.72 ? 'carrot' : roll < 0.88 ? 'star' : 'cloud';
          next[idx] = {id: idx, kind, hitText: null};
        }
        return next;
      });
    }, 680);

    return () => {
      window.clearInterval(timerId);
      window.clearInterval(spawnerId);
    };
  }, [phase, soundEnabled]);

  const handleTapSlot = (idx: number) => {
    if (phase !== 'playing') return;
    const slot = slots[idx];
    if (!slot?.kind) return;

    let delta = 0;
    let label = '';
    if (slot.kind === 'cream') {
      delta = 10 + Math.min(combo * 2, 10);
      label = `+${delta}`;
      setCombo((c) => c + 1);
      playTone(587, 80, 'sine', soundEnabled);
    } else if (slot.kind === 'carrot') {
      delta = 15;
      label = '+15';
      setCombo((c) => c + 1);
      playTone(659, 85, 'sine', soundEnabled);
    } else if (slot.kind === 'star') {
      delta = 25;
      label = '+25';
      setCombo((c) => c + 2);
      playTone(880, 110, 'triangle', soundEnabled);
    } else {
      delta = -5;
      label = '-5';
      setCombo(0);
      playTone(220, 120, 'sawtooth', soundEnabled);
    }

    setScore((s) => Math.max(0, s + delta));
    setSlots((prev) =>
      prev.map((item, i) => (i === idx ? {...item, kind: null, hitText: label} : item)),
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-3">
          <span>
            Điểm: <strong className="tabular-nums">{score}</strong>
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span>
            Combo: <strong className="tabular-nums">x{combo}</strong>
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span>
            Kỷ lục: <strong className="tabular-nums">{bestScore}</strong>
          </span>
        </div>
        <span className="tabular-nums font-semibold px-2.5 py-1 rounded-lg bg-[#C1DBE8]/40 dark:bg-[#C1DBE8]/15">
          {timeLeft}s
        </span>
      </div>

      {phase === 'idle' ? (
        <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#C1DBE8]/15 dark:bg-[#1E1413]/70 p-5 text-center space-y-3">
          <p className="text-sm leading-relaxed text-[#43302E]/85 dark:text-[#FFFDF7]/85">
            Chạm nhanh vào thỏ kem (+10), cà rốt (+15) hoặc thỏ sao (+25) trong 25 giây. Tránh chạm phải mây buồn ngủ (-5)!
          </p>
          <button
            type="button"
            onClick={startGame}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Bắt đầu chơi
          </button>
        </div>
      ) : phase === 'over' ? (
        <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFF1B8]/35 dark:bg-[#1E1413]/80 p-5 text-center space-y-3">
          <Trophy className="w-7 h-7 mx-auto text-[#43302E] dark:text-[#FFF1B8]" />
          <p className="font-display text-2xl font-semibold">
            Tổng điểm: <span className="tabular-nums">{score}</span>
          </p>
          <p className="text-xs text-[#43302E]/70 dark:text-[#C1DBE8]/85">
            Kỷ lục cá nhân: <span className="tabular-nums font-semibold">{bestScore}</span> điểm
          </p>
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Chơi lại</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 max-w-xs mx-auto">
          {slots.map((slot, idx) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => handleTapSlot(idx)}
              className={`aspect-square rounded-2xl border transition-transform active:scale-95 flex flex-col items-center justify-center text-2xl sm:text-3xl select-none ${
                slot.kind
                  ? 'border-[#43302E]/25 dark:border-[#FFF1B8]/40 bg-[#FFF1B8]/55 dark:bg-[#271B1A] shadow-xs hover:scale-[1.03]'
                  : 'border-[#43302E]/10 dark:border-[#C1DBE8]/15 bg-[#C1DBE8]/20 dark:bg-[#1E1413]/80'
              }`}
            >
              {slot.kind === 'cream' && <span aria-label="Thỏ kem">🐰</span>}
              {slot.kind === 'carrot' && <span aria-label="Cà rốt">🥕</span>}
              {slot.kind === 'star' && <span aria-label="Thỏ sao">🌟</span>}
              {slot.kind === 'cloud' && <span aria-label="Mây buồn ngủ">☁️</span>}
              {!slot.kind && slot.hitText && (
                <span className="text-xs font-bold tabular-nums text-[#43302E] dark:text-[#FFF1B8] animate-moon-fade-up">
                  {slot.hitText}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// --- Game 2: Moonlight Memory Match (4x3 Card Flip) ---
interface MemoryCard {
  uid: number;
  pairId: string;
  symbol: string;
  label: string;
  flipped: boolean;
  matched: boolean;
}

const MEMORY_SYMBOLS = [
  {pairId: 'bunny', symbol: '🐰', label: 'Thỏ trăng'},
  {pairId: 'moon', symbol: '🌙', label: 'Trăng khuyết'},
  {pairId: 'carrot', symbol: '🥕', label: 'Cà rốt'},
  {pairId: 'star', symbol: '⭐', label: 'Ngôi sao'},
  {pairId: 'lantern', symbol: '🏮', label: 'Đèn lồng'},
  {pairId: 'tea', symbol: '🍵', label: 'Trà chiều'},
];

function createShuffledDeck(): MemoryCard[] {
  const doubled = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS].map((item, idx) => ({
    uid: idx,
    pairId: item.pairId,
    symbol: item.symbol,
    label: item.label,
    flipped: false,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

const MoonlightMemoryMatch: React.FC<{soundEnabled: boolean}> = ({soundEnabled}) => {
  const [deck, setDeck] = useState<MemoryCard[]>(createShuffledDeck);
  const [selected, setSelected] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [bestMoves, setBestMoves] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('moon-game-memory-best') || 0);
    } catch {
      return 0;
    }
  });

  const flipTimerRef = useRef<number | null>(null);

  const clearFlipTimer = useCallback(() => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearFlipTimer();
  }, [clearFlipTimer]);

  const matchedPairs = deck.filter((c) => c.matched).length / 2;
  const isWon = matchedPairs === MEMORY_SYMBOLS.length;

  const restart = () => {
    clearFlipTimer();
    setDeck(createShuffledDeck());
    setSelected([]);
    setMoves(0);
    setLocked(false);
    playTone(523, 90, 'triangle', soundEnabled);
  };

  const handleFlip = (index: number) => {
    if (locked || isWon) return;
    const card = deck[index];
    if (!card || card.flipped || card.matched) return;

    playTone(440, 60, 'sine', soundEnabled);
    const nextDeck = deck.map((c, i) => (i === index ? {...c, flipped: true} : c));
    const nextSelected = [...selected, index];
    setDeck(nextDeck);
    setSelected(nextSelected);

    if (nextSelected.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [firstIdx, secondIdx] = nextSelected;
      const first = nextDeck[firstIdx];
      const second = nextDeck[secondIdx];

      if (first.pairId === second.pairId) {
        playTone(698, 120, 'triangle', soundEnabled);
        const solvedDeck = nextDeck.map((c, i) =>
          i === firstIdx || i === secondIdx ? {...c, matched: true} : c,
        );
        setDeck(solvedDeck);
        setSelected([]);

        if (solvedDeck.every((c) => c.matched)) {
          setBestMoves((prev) => {
            const nextBest = prev === 0 ? nextMoves : Math.min(prev, nextMoves);
            try {
              localStorage.setItem('moon-game-memory-best', String(nextBest));
            } catch {
              // ignore
            }
            return nextBest;
          });
        }
      } else {
        setLocked(true);
        clearFlipTimer();
        flipTimerRef.current = window.setTimeout(() => {
          flipTimerRef.current = null;
          setDeck((curr) =>
            curr.map((c, i) =>
              i === firstIdx || i === secondIdx ? {...c, flipped: false} : c,
            ),
          );
          setSelected([]);
          setLocked(false);
        }, 650);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-3">
          <span>
            Cặp: <strong className="tabular-nums">{matchedPairs}/6</strong>
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span>
            Lượt lật: <strong className="tabular-nums">{moves}</strong>
          </span>
          {bestMoves > 0 && (
            <>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span>
                Tốt nhất: <strong className="tabular-nums">{bestMoves}</strong>
              </span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={restart}
          className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-lg border border-[#43302E]/15 dark:border-[#C1DBE8]/25 text-xs font-medium hover:bg-[#C1DBE8]/30 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Xếp lại</span>
        </button>
      </div>

      {isWon ? (
        <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFF1B8]/40 dark:bg-[#1E1413]/80 p-5 text-center space-y-3">
          <Sparkles className="w-7 h-7 mx-auto text-[#43302E] dark:text-[#FFF1B8]" />
          <p className="font-display text-2xl font-semibold">Hoàn thành ghép cặp!</p>
          <p className="text-xs text-[#43302E]/75 dark:text-[#C1DBE8]/85">
            Bạn đã ghép xong 6 cặp chỉ với <span className="tabular-nums font-semibold">{moves}</span> lượt.
          </p>
          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Chơi ván mới</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2 sm:gap-2.5 max-w-xs mx-auto">
          {deck.map((card, idx) => {
            const open = card.flipped || card.matched;
            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleFlip(idx)}
                disabled={open || locked}
                aria-label={open ? card.label : 'Thẻ úp'}
                className={`aspect-square rounded-xl border text-2xl flex items-center justify-center transition-all duration-200 select-none ${
                  card.matched
                    ? 'border-[#43302E]/25 dark:border-[#FFF1B8]/45 bg-[#FFF1B8]/60 dark:bg-[#271B1A] scale-[0.96]'
                    : open
                      ? 'border-[#43302E]/30 dark:border-[#C1DBE8]/50 bg-[#FFFDF7] dark:bg-[#2E201F] shadow-xs'
                      : 'border-[#43302E]/15 dark:border-[#C1DBE8]/20 bg-[#C1DBE8]/35 dark:bg-[#1E1413] hover:bg-[#C1DBE8]/55 dark:hover:bg-[#C1DBE8]/15'
                }`}
              >
                {open ? (
                  <span>{card.symbol}</span>
                ) : (
                  <span className="text-sm text-[#43302E]/45 dark:text-[#C1DBE8]/50">☾</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// --- Game 3: Carrot Catcher (2D Real-Time Arena) ---
interface FallingItem {
  id: number;
  x: number; // percentage 8..92
  y: number; // percentage 0..100
  speed: number;
  kind: 'carrot' | 'star' | 'stone';
}

const CarrotCatcher: React.FC<{soundEnabled: boolean}> = ({soundEnabled}) => {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [playerX, setPlayerX] = useState(50);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [items, setItems] = useState<FallingItem[]>([]);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('moon-game-catcher-best') || 0);
    } catch {
      return 0;
    }
  });

  const arenaRef = useRef<HTMLDivElement>(null);
  const playerXRef = useRef(50);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const itemsRef = useRef<FallingItem[]>([]);
  const nextItemIdRef = useRef(1);

  playerXRef.current = playerX;

  const startGame = () => {
    scoreRef.current = 0;
    livesRef.current = 3;
    itemsRef.current = [];
    setScore(0);
    setLives(3);
    setItems([]);
    setPlayerX(50);
    setPhase('playing');
    playTone(523, 100, 'triangle', soundEnabled);
  };

  const moveBy = useCallback((delta: number) => {
    setPlayerX((prev) => Math.max(10, Math.min(90, prev + delta)));
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') moveBy(-8);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') moveBy(8);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, moveBy]);

  useEffect(() => {
    if (phase !== 'playing') return;

    let rafId = 0;
    let lastTime = performance.now();
    let spawnAccumulator = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      spawnAccumulator += dt;

      const spawnInterval = Math.max(0.45, 0.9 - scoreRef.current * 0.002);
      if (spawnAccumulator >= spawnInterval) {
        spawnAccumulator = 0;
        const roll = Math.random();
        const kind: FallingItem['kind'] =
          roll < 0.62 ? 'carrot' : roll < 0.8 ? 'star' : 'stone';
        itemsRef.current.push({
          id: nextItemIdRef.current++,
          x: 10 + Math.random() * 80,
          y: -6,
          speed: 36 + Math.min(scoreRef.current * 0.14, 34) + Math.random() * 14,
          kind,
        });
      }

      const surviving: FallingItem[] = [];
      let scoreChanged = false;
      let livesChanged = false;

      for (const item of itemsRef.current) {
        const nextY = item.y + item.speed * dt;
        const hitBasket = nextY >= 78 && nextY <= 92 && Math.abs(item.x - playerXRef.current) <= 13;

        if (hitBasket) {
          if (item.kind === 'carrot') {
            scoreRef.current += 10;
            scoreChanged = true;
            playTone(587, 75, 'sine', soundEnabled);
          } else if (item.kind === 'star') {
            scoreRef.current += 25;
            scoreChanged = true;
            playTone(880, 100, 'triangle', soundEnabled);
          } else {
            livesRef.current -= 1;
            livesChanged = true;
            playTone(210, 130, 'sawtooth', soundEnabled);
          }
          continue;
        }

        if (nextY < 104) {
          surviving.push({...item, y: nextY});
        }
      }

      itemsRef.current = surviving;
      setItems(surviving);
      if (scoreChanged) setScore(scoreRef.current);
      if (livesChanged) {
        setLives(livesRef.current);
        if (livesRef.current <= 0) {
          setPhase('over');
          setBestScore((b) => {
            const nextBest = Math.max(b, scoreRef.current);
            try {
              localStorage.setItem('moon-game-catcher-best', String(nextBest));
            } catch {
              // ignore
            }
            return nextBest;
          });
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, soundEnabled]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (phase !== 'playing' || !arenaRef.current) return;
    const rect = arenaRef.current.getBoundingClientRect();
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setPlayerX(Math.max(10, Math.min(90, pct)));
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-3">
          <span>
            Điểm: <strong className="tabular-nums">{score}</strong>
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span>
            Kỷ lục: <strong className="tabular-nums">{bestScore}</strong>
          </span>
        </div>
        <div className="inline-flex items-center gap-1" aria-label={`Còn ${lives} tim`}>
          {[0, 1, 2].map((i) => (
            <Heart
              key={i}
              className={`w-4 h-4 ${
                i < lives
                  ? 'fill-[#D94F68] text-[#D94F68]'
                  : 'text-[#43302E]/25 dark:text-[#C1DBE8]/25'
              }`}
            />
          ))}
        </div>
      </div>

      {phase === 'idle' ? (
        <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#C1DBE8]/15 dark:bg-[#1E1413]/70 p-5 text-center space-y-3">
          <p className="text-sm leading-relaxed text-[#43302E]/85 dark:text-[#FFFDF7]/85">
            Di chuyển thỏ bằng chuột, chạm kéo hoặc phím mũi tên để hứng cà rốt (+10) và sao trăng (+25). Né đá ngủ (🪨)!
          </p>
          <button
            type="button"
            onClick={startGame}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium"
          >
            Bắt đầu chơi
          </button>
        </div>
      ) : phase === 'over' ? (
        <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFF1B8]/35 dark:bg-[#1E1413]/80 p-5 text-center space-y-3">
          <Trophy className="w-7 h-7 mx-auto text-[#43302E] dark:text-[#FFF1B8]" />
          <p className="font-display text-2xl font-semibold">
            Điểm của bạn: <span className="tabular-nums">{score}</span>
          </p>
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Chơi lại</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div
            ref={arenaRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerMove}
            className="relative h-56 w-full rounded-2xl border border-[#43302E]/15 dark:border-[#C1DBE8]/22 bg-gradient-to-b from-[#C1DBE8]/25 via-[#FFFDF7]/85 to-[#FFF1B8]/35 dark:from-[#1B222C] dark:via-[#1E1413] dark:to-[#271B1A] overflow-hidden touch-none select-none cursor-ew-resize"
          >
            {items.map((item) => (
              <div
                key={item.id}
                style={{left: `${item.x}%`, top: `${item.y}%`}}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-xl pointer-events-none"
              >
                {item.kind === 'carrot' && '🥕'}
                {item.kind === 'star' && '🌟'}
                {item.kind === 'stone' && '🪨'}
              </div>
            ))}

            {/* Bunny Catcher */}
            <div
              style={{left: `${playerX}%`}}
              className="absolute bottom-3 -translate-x-1/2 text-2xl sm:text-3xl pointer-events-none"
            >
              🐰
            </div>
          </div>

          <div className="flex sm:hidden items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => moveBy(-12)}
              className="flex-1 min-h-[42px] rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#271B1A] text-sm font-semibold"
            >
              ← Trái
            </button>
            <button
              type="button"
              onClick={() => moveBy(12)}
              className="flex-1 min-h-[42px] rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#271B1A] text-sm font-semibold"
            >
              Phải →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const MinigamesPanel: React.FC = () => {
  const [activeGame, setActiveGame] = useState<MiniGameTab>('whack');
  const [soundEnabled, setSoundEnabled] = useState(true);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#C1DBE8]/30 dark:bg-[#1E1413]">
          <button
            type="button"
            onClick={() => setActiveGame('whack')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              activeGame === 'whack'
                ? 'bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFF1B8] shadow-2xs'
                : 'text-[#43302E]/70 dark:text-[#FFFDF7]/70 hover:text-[#43302E]'
            }`}
          >
            🌙 Bắt Thỏ
          </button>
          <button
            type="button"
            onClick={() => setActiveGame('memory')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              activeGame === 'memory'
                ? 'bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFF1B8] shadow-2xs'
                : 'text-[#43302E]/70 dark:text-[#FFFDF7]/70 hover:text-[#43302E]'
            }`}
          >
            🃏 Lật Thẻ
          </button>
          <button
            type="button"
            onClick={() => setActiveGame('catcher')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              activeGame === 'catcher'
                ? 'bg-[#FFFDF7] dark:bg-[#271B1A] text-[#43302E] dark:text-[#FFF1B8] shadow-2xs'
                : 'text-[#43302E]/70 dark:text-[#FFFDF7]/70 hover:text-[#43302E]'
            }`}
          >
            🥕 Hứng Cà Rốt
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSoundEnabled((s) => !s)}
          aria-label={soundEnabled ? 'Tắt âm thanh minigame' : 'Bật âm thanh minigame'}
          title={soundEnabled ? 'Âm thanh đang bật' : 'Âm thanh đang tắt'}
          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/20 hover:bg-[#C1DBE8]/25 transition-colors"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-60" />}
        </button>
      </div>

      {activeGame === 'whack' && <MoonBunnyReflex soundEnabled={soundEnabled} />}
      {activeGame === 'memory' && <MoonlightMemoryMatch soundEnabled={soundEnabled} />}
      {activeGame === 'catcher' && <CarrotCatcher soundEnabled={soundEnabled} />}
    </div>
  );
};
