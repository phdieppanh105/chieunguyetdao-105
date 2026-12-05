import React, {useEffect, useState} from 'react';
import {EffectsPreferences} from '../types';

interface MoonlightAmbienceProps {
  effects: EffectsPreferences;
}

interface ClickSparkle {
  id: number;
  x: number;
  y: number;
}

const SOFT_STAR_MOTES = [
  {left: '8%', top: '18%', size: 10, delay: '0s', duration: '11s'},
  {left: '22%', top: '34%', size: 7, delay: '-3s', duration: '14s'},
  {left: '78%', top: '24%', size: 11, delay: '-1.5s', duration: '12s'},
  {left: '89%', top: '48%', size: 8, delay: '-5s', duration: '15s'},
  {left: '14%', top: '72%', size: 9, delay: '-4s', duration: '13s'},
  {left: '64%', top: '78%', size: 7, delay: '-7s', duration: '16s'},
  {left: '42%', top: '14%', size: 6, delay: '-2s', duration: '12.5s'},
];

const EXTRA_VIVID_MOTES = [
  {left: '31%', top: '58%', size: 9, delay: '-2.2s', duration: '10s'},
  {left: '53%', top: '29%', size: 11, delay: '-6s', duration: '11.5s'},
  {left: '92%', top: '74%', size: 8, delay: '-1s', duration: '13s'},
  {left: '6%', top: '48%', size: 7, delay: '-4.8s', duration: '12s'},
  {left: '70%', top: '12%', size: 10, delay: '-3.5s', duration: '10.5s'},
];

const FALLING_PETALS = [
  {left: '10%', delay: '0s', duration: '13s', size: 11},
  {left: '24%', delay: '-5s', duration: '16s', size: 9},
  {left: '39%', delay: '-9s', duration: '14.5s', size: 12},
  {left: '55%', delay: '-2.5s', duration: '15s', size: 10},
  {left: '72%', delay: '-7s', duration: '12.5s', size: 11},
  {left: '86%', delay: '-4s', duration: '17s', size: 9},
  {left: '93%', delay: '-11s', duration: '14s', size: 10},
];

export const MoonlightAmbience: React.FC<MoonlightAmbienceProps> = ({effects}) => {
  const [sparkles, setSparkles] = useState<ClickSparkle[]>([]);

  useEffect(() => {
    if (!effects.clickSparkles) {
      setSparkles([]);
      return;
    }

    const onPointerDown = (e: PointerEvent) => {
      const id = Date.now() + Math.random();
      setSparkles((prev) => [...prev.slice(-7), {id, x: e.clientX, y: e.clientY}]);
      window.setTimeout(() => {
        setSparkles((prev) => prev.filter((item) => item.id !== id));
      }, 600);
    };

    window.addEventListener('pointerdown', onPointerDown, {passive: true});
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [effects.clickSparkles]);

  const motes =
    effects.ambienceLevel === 'off'
      ? []
      : effects.ambienceLevel === 'vivid'
        ? [...SOFT_STAR_MOTES, ...EXTRA_VIVID_MOTES]
        : SOFT_STAR_MOTES;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {effects.ambienceLevel !== 'off' && (
        <>
          {/* Gentle breathing crescent moon halo */}
          <div
            className={`absolute -top-24 -right-20 w-80 h-80 sm:w-[420px] sm:h-[420px] rounded-full blur-3xl animate-float-gentle ${
              effects.ambienceLevel === 'vivid'
                ? 'bg-[#FFF1B8]/45 dark:bg-[#C1DBE8]/16'
                : 'bg-[#FFF1B8]/30 dark:bg-[#C1DBE8]/10'
            }`}
          />
          <div
            className={`absolute top-1/3 -left-24 w-72 h-72 rounded-full blur-3xl animate-float-gentle ${
              effects.ambienceLevel === 'vivid'
                ? 'bg-[#C1DBE8]/40 dark:bg-[#FFF1B8]/12'
                : 'bg-[#C1DBE8]/25 dark:bg-[#FFF1B8]/6'
            }`}
            style={{animationDelay: '-2.8s'}}
          />
        </>
      )}

      {/* Occasional delicate shooting star under moonlight */}
      {effects.shootingStars && (
        <div className="hidden sm:block absolute top-14 left-1/4 w-28 h-px bg-gradient-to-r from-transparent via-[#43302E]/35 dark:via-[#FFF1B8]/75 to-transparent animate-shooting-star" />
      )}

      {/* Drifting moonlit sparkles */}
      {motes.map((mote, i) => (
        <svg
          key={i}
          viewBox="0 0 20 20"
          style={{
            left: mote.left,
            top: mote.top,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
            animationDelay: mote.delay,
            animationDuration: mote.duration,
          }}
          className={`absolute animate-mote-drift ${
            effects.ambienceLevel === 'vivid'
              ? 'text-[#43302E]/38 dark:text-[#FFF1B8]/65'
              : 'text-[#43302E]/25 dark:text-[#FFF1B8]/45'
          }`}
          fill="currentColor"
        >
          <path d="M10 1l1.7 6.3L18 9l-6.3 1.7L10 17l-1.7-6.3L2 9l6.3-1.7L10 1z" />
        </svg>
      ))}

      {/* Optional falling moonlit flower petals */}
      {effects.fallingPetals &&
        FALLING_PETALS.map((petal, idx) => (
          <svg
            key={`petal-${idx}`}
            viewBox="0 0 16 16"
            style={{
              left: petal.left,
              width: `${petal.size}px`,
              height: `${petal.size}px`,
              animationDelay: petal.delay,
              animationDuration: petal.duration,
            }}
            className="absolute -top-6 text-[#C1DBE8] dark:text-[#FFF1B8]/70 animate-petal-fall"
            fill="currentColor"
          >
            <path d="M8 1C5.2 3.4 4 6.8 5.2 10.2C6.1 12.6 7.5 14 8 14C8.5 14 9.9 12.6 10.8 10.2C12 6.8 10.8 3.4 8 1Z" />
          </svg>
        ))}

      {/* Interactive pointer click/tap starlight sparkle */}
      {sparkles.map((sp) => (
        <svg
          key={sp.id}
          viewBox="0 0 24 24"
          style={{left: `${sp.x}px`, top: `${sp.y}px`}}
          className="fixed w-5 h-5 text-[#43302E]/65 dark:text-[#FFF1B8] animate-sparkle-pop z-50"
          fill="currentColor"
        >
          <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8L12 2z" />
        </svg>
      ))}
    </div>
  );
};
