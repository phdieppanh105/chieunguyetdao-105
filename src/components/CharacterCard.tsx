import React from 'react';
import {Eye, Heart, Images, MessageCircle} from 'lucide-react';
import {Character, CharacterStats} from '../types';
import {LazyMediaImage} from './LazyMediaImage';

interface CharacterCardProps {
  character: Character;
  stats?: CharacterStats;
  isLiked?: boolean;
  likePending?: boolean;
  cardHoverGlow?: boolean;
  index?: number;
  onSelect: (id: string) => void;
  onToggleLike: (id: string) => void;
}

export const CharacterCard: React.FC<CharacterCardProps> = ({
  character,
  stats,
  isLiked = false,
  likePending = false,
  cardHoverGlow = true,
  index = 0,
  onSelect,
  onToggleLike,
}) => {
  const imageCount = character.images?.length || 1;
  const primaryImage = character.images?.[0] || character.image;
  const viewCount = stats?.viewCount ?? 0;
  const chatCount = stats?.chatCount ?? 0;
  const likeCount = stats?.likeCount ?? 0;
  const staggerDelayMs = Math.min(index * 55, 330);

  return (
    <article
      className="group relative pt-9 flex flex-col animate-moon-card-in"
      style={{animationDelay: `${staggerDelayMs}ms`}}
    >
      {/* Ornate Bunny Ears Crown sitting delicately atop the frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-10 flex items-end justify-center gap-5"
      >
        {/* Left Bunny Ear */}
        <svg
          viewBox="0 0 46 66"
          className={`w-10 h-14 -rotate-6 origin-bottom drop-shadow-xs transition-transform duration-300 ${
            cardHoverGlow ? 'group-hover:-rotate-12' : ''
          }`}
        >
          <path
            d="M24 62 C11 58 6 38 9 18 C11 6 19 2 24 5 C31 9 35 28 32 52 C31 57 28 61 24 62 Z"
            className="fill-[#FFFDF7] dark:fill-[#271B1A] stroke-[#43302E] dark:stroke-[#C1DBE8]"
            strokeWidth="2"
          />
          <path
            d="M23 54 C16 49 14 34 15 20 C16 12 20 10 23 12 C27 14 28 28 26 47 C25.5 51 24.5 53 23 54 Z"
            className="fill-[#FFF1B8]/85 dark:fill-[#C1DBE8]/30 stroke-[#43302E]/25 dark:stroke-[#FFF1B8]/30"
            strokeWidth="1"
          />
        </svg>

        {/* Center Crescent & Ribbon Bow Ornament */}
        <svg
          viewBox="0 0 40 28"
          className={`w-9 h-6 -mx-3 mb-0.5 drop-shadow-2xs transition-transform duration-300 ${
            cardHoverGlow ? 'group-hover:scale-110 group-hover:-translate-y-0.5' : ''
          }`}
        >
          <path
            d="M20 15 L7 8 C5 12 5 18 7 22 Z"
            className="fill-[#C1DBE8] dark:fill-[#C1DBE8]/40 stroke-[#43302E] dark:stroke-[#FFF1B8]"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M20 15 L33 8 C35 12 35 18 33 22 Z"
            className="fill-[#C1DBE8] dark:fill-[#C1DBE8]/40 stroke-[#43302E] dark:stroke-[#FFF1B8]"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle
            cx="20"
            cy="15"
            r="5"
            className="fill-[#FFF1B8] stroke-[#43302E] dark:stroke-[#FFFDF7]"
            strokeWidth="1.5"
          />
        </svg>

        {/* Right Bunny Ear */}
        <svg
          viewBox="0 0 46 66"
          className={`w-10 h-14 rotate-6 origin-bottom drop-shadow-xs transition-transform duration-300 ${
            cardHoverGlow ? 'group-hover:rotate-12' : ''
          }`}
        >
          <path
            d="M22 62 C35 58 40 38 37 18 C35 6 27 2 22 5 C15 9 11 28 14 52 C15 57 18 61 22 62 Z"
            className="fill-[#FFFDF7] dark:fill-[#271B1A] stroke-[#43302E] dark:stroke-[#C1DBE8]"
            strokeWidth="2"
          />
          <path
            d="M23 54 C30 49 32 34 31 20 C30 12 26 10 23 12 C19 14 18 28 20 47 C20.5 51 21.5 53 23 54 Z"
            className="fill-[#FFF1B8]/85 dark:fill-[#C1DBE8]/30 stroke-[#43302E]/25 dark:stroke-[#FFF1B8]/30"
            strokeWidth="1"
          />
        </svg>
      </div>

      {/* Main Keepsake Frame */}
      <div
        className={`relative flex-1 flex flex-col rounded-[26px] border border-[#43302E]/22 dark:border-[#C1DBE8]/30 bg-[#FFFDF7]/95 dark:bg-[#271B1A]/95 p-3 shadow-xs transition-all duration-200 ${
          cardHoverGlow ? 'hover:shadow-lg hover:-translate-y-0.5' : ''
        }`}
      >
        {/* Subtle inner double-line keepsake border */}
        <div className="flex-1 flex flex-col rounded-[18px] border border-[#43302E]/10 dark:border-[#C1DBE8]/16 overflow-hidden bg-gradient-to-b from-[#C1DBE8]/15 via-transparent to-[#FFF1B8]/18 dark:from-[#C1DBE8]/5 dark:to-[#FFF1B8]/5">
          <button
            type="button"
            onClick={() => onSelect(character.id)}
            className="flex-1 flex flex-col text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#43302E] dark:focus-visible:ring-[#FFF1B8]"
          >
            {/* Portrait Window with delicate corner filigree */}
            <div className="relative w-full aspect-[10/11] overflow-hidden border-b border-[#43302E]/10 dark:border-[#C1DBE8]/15">
              <LazyMediaImage
                mediaId={primaryImage}
                alt={character.name}
                className={`w-full h-full transition-transform duration-300 ${
                  cardHoverGlow ? 'group-hover:scale-[1.035]' : ''
                }`}
              />

              {/* Soft bottom portrait vignette */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#43302E]/25 to-transparent dark:from-[#1E1413]/55"
              />

              {/* Soft moonbeam sheen sweeping diagonally on hover */}
              {cardHoverGlow && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-[120%] group-hover:translate-x-[120%] transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-[#FFFDF7]/25 to-transparent -skew-x-12"
                />
              )}

              {/* Delicate top-left & top-right corner filigree */}
              <svg
                viewBox="0 0 28 28"
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 w-5 h-5 text-[#FFFDF7]/90 dark:text-[#FFF1B8]/85 drop-shadow-xs"
                fill="none"
              >
                <path
                  d="M2 16 V4 Q2 2 4 2 H16"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <circle cx="7" cy="7" r="1.4" fill="currentColor" />
              </svg>
              <svg
                viewBox="0 0 28 28"
                aria-hidden="true"
                className="pointer-events-none absolute top-2 right-2 w-5 h-5 text-[#FFFDF7]/90 dark:text-[#FFF1B8]/85 drop-shadow-xs"
                fill="none"
              >
                <path
                  d="M12 2 H24 Q26 2 26 4 V16"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <circle cx="21" cy="7" r="1.4" fill="currentColor" />
              </svg>

              {imageCount > 1 && (
                <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-[#43302E]/80 text-[#FFFDF7] px-2 py-1 text-[11px] font-medium backdrop-blur-xs">
                  <Images className="w-3 h-3" />
                  <span className="tabular-nums">{imageCount}</span>
                </div>
              )}
            </div>

            {/* Ornamental Center Crest Divider */}
            <div aria-hidden="true" className="relative w-full flex items-center justify-center -mt-3 z-10">
              <div
                className={`w-7 h-7 rounded-full bg-[#FFFDF7] dark:bg-[#271B1A] border border-[#43302E]/20 dark:border-[#C1DBE8]/30 flex items-center justify-center shadow-2xs transition-transform duration-300 ${
                  cardHoverGlow ? 'group-hover:scale-110' : ''
                }`}
              >
                <svg
                  viewBox="0 0 20 20"
                  className={`w-3.5 h-3.5 text-[#43302E] dark:text-[#FFF1B8] transition-transform duration-500 ${
                    cardHoverGlow ? 'group-hover:rotate-45' : ''
                  }`}
                  fill="currentColor"
                >
                  <path d="M10 2l1.6 5.2L17 9l-5.4 1.8L10 16l-1.6-5.2L3 9l5.4-1.8L10 2z" />
                </svg>
              </div>
            </div>

            {/* Character Copy */}
            <div className="w-full px-4 pt-2.5 pb-3 flex-1 flex flex-col text-center">
              <h3 className="font-display text-2xl font-semibold text-[#43302E] dark:text-[#FFFDF7] leading-snug line-clamp-1">
                {character.name}
              </h3>

              {character.slogan && (
                <p className="mt-2 text-sm not-italic text-[#43302E]/80 dark:text-[#FFF1B8]/90 line-clamp-2 leading-relaxed">
                  “{character.slogan}”
                </p>
              )}

              {character.hashtags && character.hashtags.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-[#43302E]/65 dark:text-[#C1DBE8]/85">
                  {character.hashtags.map((tag, idx) => {
                    const formatted = tag.startsWith('#') ? tag : `#${tag}`;
                    return (
                      <React.Fragment key={`${tag}-${idx}`}>
                        {idx > 0 && (
                          <span aria-hidden="true" className="opacity-45">
                            ·
                          </span>
                        )}
                        <span>{formatted}</span>
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
            </div>
          </button>

          {/* Bottom Stats Strip: Views · Chats · Small Interactive Heart */}
          <div className="px-3 pb-3 pt-0.5">
            <div className="pt-2.5 border-t border-[#43302E]/10 dark:border-[#C1DBE8]/15 flex items-center justify-center gap-4 text-xs text-[#43302E]/75 dark:text-[#C1DBE8]/90">
              <button
                type="button"
                onClick={() => onSelect(character.id)}
                className="inline-flex items-center gap-4 min-h-[32px] px-1 rounded-lg hover:opacity-80 transition-opacity"
                title="Lượt xem"
                aria-label={`${viewCount} lượt xem`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-[#43302E]/65 dark:text-[#FFF1B8]/85" aria-hidden="true" />
                  <span className="tabular-nums font-medium">{viewCount}</span>
                </span>

                <span aria-hidden="true" className="h-3 w-px bg-[#43302E]/15 dark:bg-[#C1DBE8]/20" />

                <span
                  className="inline-flex items-center gap-1.5"
                  title="Lượt trò chuyện Google AI Studio"
                  aria-label={`${chatCount} lượt chat Google AI Studio`}
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#43302E]/65 dark:text-[#C1DBE8]/90" aria-hidden="true" />
                  <span className="tabular-nums font-medium">{chatCount}</span>
                </span>
              </button>

              <span aria-hidden="true" className="h-3 w-px bg-[#43302E]/15 dark:bg-[#C1DBE8]/20" />

              <button
                type="button"
                onClick={() => onToggleLike(character.id)}
                disabled={likePending}
                aria-pressed={isLiked}
                title={isLiked ? 'Nhấn lại để rút tim' : 'Thả tim nhân vật'}
                aria-label={`${isLiked ? 'Rút tim' : 'Thả tim'} (${likeCount} tim)`}
                className={`inline-flex items-center gap-1.5 min-h-[32px] px-2 rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${
                  isLiked
                    ? 'text-[#D94F68] dark:text-[#F4728A] hover:bg-[#D94F68]/10'
                    : 'text-[#43302E]/75 dark:text-[#C1DBE8]/90 hover:text-[#D94F68] dark:hover:text-[#F4728A] hover:bg-[#43302E]/6 dark:hover:bg-white/8'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 transition-transform ${
                    isLiked ? 'fill-current animate-heart-pop' : ''
                  }`}
                  aria-hidden="true"
                />
                <span className="tabular-nums font-medium">{likeCount}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
