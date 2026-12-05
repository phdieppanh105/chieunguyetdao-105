import React, {useState} from 'react';
import dreamyGardenBg from '../assets/images/dreamy_flower_garden_bg_1796505275055.jpg';
import {EffectsPreferences} from '../types';

interface AnimeBunnyParadeProps {
  effects: EffectsPreferences;
}

const PETALS = [
  {left: '12%', top: '8%', delay: '0s', duration: '6.8s', tone: 'bg-[#FFFDF7]/85'},
  {left: '28%', top: '14%', delay: '1.4s', duration: '7.6s', tone: 'bg-[#F8D0DC]/85'},
  {left: '44%', top: '6%', delay: '2.6s', duration: '6.4s', tone: 'bg-[#B9DCF2]/90'},
  {left: '61%', top: '16%', delay: '0.8s', duration: '8.1s', tone: 'bg-[#FFFDF7]/85'},
  {left: '76%', top: '10%', delay: '3.1s', duration: '7.1s', tone: 'bg-[#F8D0DC]/80'},
  {left: '89%', top: '18%', delay: '1.9s', duration: '6.9s', tone: 'bg-[#FFF1B8]/85'},
];

const FIREFLIES = [
  {left: '15%', top: '64%', delay: '0s', size: 'w-2 h-2', color: 'bg-[#FFF1B8]'},
  {left: '27%', top: '38%', delay: '1.1s', size: 'w-1.5 h-1.5', color: 'bg-[#9ED8FF]'},
  {left: '40%', top: '70%', delay: '2.2s', size: 'w-2 h-2', color: 'bg-[#FFF1B8]'},
  {left: '54%', top: '32%', delay: '0.6s', size: 'w-1.5 h-1.5', color: 'bg-[#FFFDF7]'},
  {left: '66%', top: '66%', delay: '1.7s', size: 'w-2.5 h-2.5', color: 'bg-[#FFF1B8]'},
  {left: '79%', top: '42%', delay: '2.9s', size: 'w-1.5 h-1.5', color: 'bg-[#9ED8FF]'},
  {left: '90%', top: '58%', delay: '0.9s', size: 'w-2 h-2', color: 'bg-[#FFF1B8]'},
];

export const AnimeBunnyParade: React.FC<AnimeBunnyParadeProps> = ({effects}) => {
  const [bgFailed, setBgFailed] = useState(false);
  const [tilt, setTilt] = useState({x: 0, y: 0});

  if (!effects.showBunnyParade) return null;

  const journeyDuration =
    effects.bunnyParadeSpeed === 'calm'
      ? '23s'
      : effects.bunnyParadeSpeed === 'lively'
        ? '10.5s'
        : '16s';

  const particleScale =
    effects.bunnyParadeSpeed === 'calm'
      ? 1.35
      : effects.bunnyParadeSpeed === 'lively'
        ? 0.72
        : 1;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      x: Math.round(nx * -8 * 10) / 10,
      y: Math.round(ny * -6 * 10) / 10,
    });
  };

  return (
    <div
      aria-label="Hoạt ảnh mộng mơ về vườn hoa dưới ánh trăng"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setTilt({x: 0, y: 0})}
      className="mt-5 max-w-2xl mx-auto relative aspect-[16/7.2] sm:aspect-[16/6.2] rounded-2xl border border-[#43302E]/14 dark:border-[#C1DBE8]/25 bg-gradient-to-b from-[#1A2438] via-[#27324A] to-[#1D2B28] overflow-hidden shadow-sm select-none"
    >
      {/* Layer 1: Photorealistic Moonlit Flower Garden Backdrop with Gentle Breathing Pan */}
      <div
        className="absolute inset-0 transition-transform duration-300 ease-out will-change-transform"
        style={{transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0)`}}
      >
        {!bgFailed ? (
          <img
            src={dreamyGardenBg}
            alt="Vườn hoa nở rộ dưới ánh trăng mộng mơ"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="w-full h-full object-cover object-center animate-garden-bg-breathe will-change-transform"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-full h-full bg-gradient-to-b from-[#1D283E] via-[#3A4D6B] to-[#233329]"
          />
        )}
      </div>

      {/* Layer 2: Soft Twilight Moonlight Rim & Atmospheric Haze */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#121922]/45 via-transparent to-[#B7D5EA]/15"
      />

      {/* Layer 3: Drifting Ethereal Mist Across the Garden Path */}
      <div
        aria-hidden="true"
        className="absolute bottom-2 -left-1/4 w-[150%] h-14 pointer-events-none bg-gradient-to-r from-transparent via-[#E5F2FF]/30 to-transparent blur-lg animate-mist-glide will-change-transform"
      />

      {/* Layer 4: Dreamy Blue-Gold Butterfly Gliding Over the Flower Garden */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute bottom-8 sm:bottom-10 left-0 w-full animate-garden-bunny-journey will-change-transform"
          style={{animationDuration: journeyDuration}}
        >
          <div className="w-7 h-7 animate-butterfly-flutter will-change-transform">
            <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible" aria-hidden="true">
              <defs>
                <radialGradient id="dreamButterflyWing" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="#FFFDF7" stopOpacity="0.95" />
                  <stop offset="55%" stopColor="#93C5FD" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.55" />
                </radialGradient>
              </defs>
              <g className="animate-butterfly-wings">
                <path
                  d="M18 18 C11 7, 3 9, 6 18 C4 24, 12 26, 18 20 Z"
                  fill="url(#dreamButterflyWing)"
                />
                <path
                  d="M18 18 C25 7, 33 9, 30 18 C32 24, 24 26, 18 20 Z"
                  fill="url(#dreamButterflyWing)"
                />
              </g>
              <ellipse cx="18" cy="19" rx="1.1" ry="4" fill="#FFF1B8" />
            </svg>
          </div>
        </div>
      </div>

      {/* Layer 5: Floating Dreamy Petals */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {PETALS.map((petal, idx) => (
          <span
            key={idx}
            className={`absolute w-2.5 h-1.5 rounded-[70%_30%_65%_35%] ${petal.tone} shadow-[0_0_6px_rgba(255,253,247,0.7)] animate-garden-petal-drift will-change-transform`}
            style={{
              left: petal.left,
              top: petal.top,
              animationDelay: petal.delay,
              animationDuration: `${(parseFloat(petal.duration) * particleScale).toFixed(1)}s`,
            }}
          />
        ))}
      </div>

      {/* Layer 6: Luminous Golden & Sapphire Firefly Motes */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {FIREFLIES.map((mote, idx) => (
          <span
            key={idx}
            className={`absolute rounded-full ${mote.size} ${mote.color} blur-[0.5px] shadow-[0_0_10px_rgba(255,241,184,0.9)] animate-firefly-orbit will-change-transform`}
            style={{
              left: mote.left,
              top: mote.top,
              animationDelay: mote.delay,
              animationDuration: `${(6.5 * particleScale).toFixed(1)}s`,
            }}
          />
        ))}
      </div>

      {/* Layer 7: Foreground Swaying Forget-Me-Nots & Meadow Silhouettes */}
      <div aria-hidden="true" className="absolute bottom-0 inset-x-0 h-10 pointer-events-none overflow-hidden">
        <svg viewBox="0 0 700 48" className="w-full h-full overflow-visible" preserveAspectRatio="none">
          {/* Left swaying forget-me-not cluster */}
          <g className="animate-flower-sway" style={{transformOrigin: '42px 48px'}}>
            <path d="M36 48 Q38 30 34 20 M44 48 Q46 28 50 18" stroke="#36533B" strokeWidth="1.8" fill="none" />
            <circle cx="34" cy="19" r="3.4" fill="#93C5FD" />
            <circle cx="34" cy="19" r="1.2" fill="#FFF1B8" />
            <circle cx="50" cy="17" r="3.8" fill="#BFDBFE" />
            <circle cx="50" cy="17" r="1.3" fill="#FFF1B8" />
            <circle cx="42" cy="25" r="3" fill="#93C5FD" />
            <circle cx="42" cy="25" r="1" fill="#FFF1B8" />
          </g>

          {/* Center-left dewy grass & white blossom */}
          <g className="animate-flower-sway" style={{transformOrigin: '190px 48px', animationDelay: '-1.2s'}}>
            <path d="M182 48 Q185 32 180 24 M194 48 Q198 30 202 22" stroke="#2D4732" strokeWidth="1.6" fill="none" />
            <circle cx="202" cy="21" r="4.2" fill="#FFFDF7" opacity="0.92" />
            <circle cx="202" cy="21" r="1.4" fill="#FFF1B8" />
          </g>

          {/* Center-right forget-me-nots */}
          <g className="animate-flower-sway" style={{transformOrigin: '485px 48px', animationDelay: '-2.4s'}}>
            <path d="M476 48 Q480 29 474 20 M490 48 Q494 27 498 19" stroke="#2D4732" strokeWidth="1.7" fill="none" />
            <circle cx="474" cy="19" r="3.4" fill="#93C5FD" />
            <circle cx="474" cy="19" r="1.1" fill="#FFF1B8" />
            <circle cx="498" cy="18" r="3.6" fill="#BFDBFE" />
            <circle cx="498" cy="18" r="1.2" fill="#FFF1B8" />
          </g>

          {/* Right swaying rosebud & cosmos */}
          <g className="animate-flower-sway" style={{transformOrigin: '642px 48px', animationDelay: '-0.8s'}}>
            <path d="M634 48 Q638 28 632 18 M648 48 Q652 29 658 21" stroke="#36533B" strokeWidth="1.8" fill="none" />
            <circle cx="632" cy="17" r="4.5" fill="#FDE8EC" opacity="0.92" />
            <circle cx="658" cy="20" r="3.5" fill="#93C5FD" />
            <circle cx="658" cy="20" r="1.2" fill="#FFF1B8" />
          </g>
        </svg>
      </div>

      {/* Subtle Crisp Inner Hairline Frame */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/35 dark:ring-[#C1DBE8]/25 pointer-events-none"
      />
    </div>
  );
};
