import React from 'react';

interface MoonLoadingScreenProps {
  visible: boolean;
}

export const MoonLoadingScreen: React.FC<MoonLoadingScreenProps> = ({visible}) => {
  if (!visible) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Đang tải Chiêu Nguyệt Dao"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FFFDF7] dark:bg-[#1E1413] transition-opacity duration-500"
    >
      <div className="relative flex flex-col items-center">
        <div className="w-24 h-24 rounded-full bg-[#C1DBE8]/45 dark:bg-[#C1DBE8]/15 flex items-center justify-center animate-pulse">
          <svg
            viewBox="0 0 64 64"
            className="w-12 h-12 text-[#43302E] dark:text-[#FFF1B8]"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M38 14c-11.05 0-20 8.95-20 20s8.95 20 20 20c5.98 0 11.34-2.63 15-6.79-1.91.77-3.99 1.19-6.17 1.19-9.11 0-16.5-7.39-16.5-16.5 0-6.64 3.92-12.36 9.58-14.97-.62-.62-1.26-.93-1.91-.93z"
              fill="#FFF1B8"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="46" cy="18" r="2.2" fill="currentColor" />
            <circle cx="20" cy="20" r="1.4" fill="currentColor" opacity="0.6" />
          </svg>
        </div>
        <p className="mt-5 font-display text-2xl tracking-wide text-[#43302E] dark:text-[#FFFDF7]">
          CHIÊU NGUYỆT DAO
        </p>
        <p className="mt-1.5 text-xs tracking-widest text-[#43302E]/65 dark:text-[#C1DBE8]/80">
          ⋆｡ ﾟ☁︎｡ welcome ｡ ﾟ☾ ﾟ｡ ⋆
        </p>
      </div>
    </div>
  );
};
