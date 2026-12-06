import React, {useMemo, useState} from 'react';
import {Moon, Search, X} from 'lucide-react';
import {Character, CharacterStats, EffectsPreferences} from '../types';
import {AnimeBunnyParade} from './AnimeBunnyParade';
import {CharacterCard} from './CharacterCard';

interface HomeViewProps {
  characters: Character[];
  statsMap: Record<string, CharacterStats>;
  likedIds: Set<string>;
  likingIds: Set<string>;
  effects: EffectsPreferences;
  loading: boolean;
  onSelectCharacter: (id: string) => void;
  onToggleLike: (id: string) => void;
}

function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export const HomeView: React.FC<HomeViewProps> = ({
  characters,
  statsMap,
  likedIds,
  likingIds,
  effects,
  loading,
  onSelectCharacter,
  onToggleLike,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCharacters = useMemo(() => {
    const raw = searchQuery.trim().toLowerCase();
    if (!raw) return characters;
    const normQuery = normalizeForSearch(raw);
    return characters.filter((char) => {
      const nameLower = char.name.toLowerCase();
      const nameNorm = normalizeForSearch(char.name);
      return nameLower.includes(raw) || nameNorm.includes(normQuery);
    });
  }, [characters, searchQuery]);

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-28">
      {/* Greeting Hero Section */}
      <section className="text-center max-w-3xl mx-auto pb-10 sm:pb-12 animate-moon-fade-up">
        <p
          className="font-display text-2xl sm:text-4xl md:text-[2.6rem] font-semibold tracking-wide text-[#43302E] dark:text-[#FFF1B8] leading-relaxed animate-float-gentle"
          style={{textWrap: 'balance'}}
        >
          ⋆｡ ﾟ☁︎｡ welcome ｡ ﾟ☾ ﾟ｡ ⋆
        </p>

        <h1 className="mt-3 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#43302E] dark:text-[#FFFDF7]">
          CHIÊU NGUYỆT DAO
        </h1>
        <AnimeBunnyParade effects={effects} />

        {/* Character Search Bar */}
        <div className="mt-7 max-w-xl mx-auto">
          <label htmlFor="character-search" className="sr-only">
            Tìm kiếm nhân vật
          </label>
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[#43302E]/55 dark:text-[#C1DBE8]/70 absolute left-4 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="character-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm theo tên hoặc một phần tên nhân vật..."
              className="w-full min-h-[48px] pl-11 pr-11 py-3 rounded-2xl border border-[#43302E]/18 dark:border-[#C1DBE8]/25 bg-[#FFFDF7]/95 dark:bg-[#271B1A]/95 text-sm sm:text-base text-[#43302E] dark:text-[#FFFDF7] placeholder:text-[#43302E]/45 dark:placeholder:text-[#FFFDF7]/45 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#C1DBE8] dark:focus:ring-[#FFF1B8]/60 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#43302E]/60 dark:text-[#FFFDF7]/60 hover:bg-[#43302E]/10 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Hairline Divider */}
      <div className="h-px bg-[#43302E]/10 dark:bg-[#C1DBE8]/15 mb-8" />

      {/* Character List Section */}
      <section aria-labelledby="character-list-heading">
        <div className="flex items-baseline justify-between mb-6 gap-4">
          <h2
            id="character-list-heading"
            className="font-display text-2xl sm:text-3xl font-semibold text-[#43302E] dark:text-[#FFFDF7]"
          >
            Chuồng Thỏ:
          </h2>
          {!loading && characters.length > 0 && (
            <span className="text-xs sm:text-sm text-[#43302E]/65 dark:text-[#C1DBE8]/80 tabular-nums">
              {filteredCharacters.length} / {characters.length} nhân vật
            </span>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="rounded-2xl border border-[#43302E]/10 dark:border-[#C1DBE8]/15 bg-[#FFFDF7]/60 dark:bg-[#271B1A]/60 overflow-hidden animate-pulse"
              >
                <div className="aspect-[10/11] bg-[#C1DBE8]/30 dark:bg-[#C1DBE8]/10" />
                <div className="p-5 space-y-2.5">
                  <div className="h-6 w-2/3 rounded bg-[#43302E]/10 dark:bg-white/10" />
                  <div className="h-4 w-full rounded bg-[#43302E]/10 dark:bg-white/10" />
                </div>
              </div>
            ))}
          </div>
        ) : characters.length === 0 ? (
          <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/18 bg-[#FFFDF7]/80 dark:bg-[#271B1A]/80 px-6 py-14 text-center max-w-xl mx-auto">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#C1DBE8]/40 dark:bg-[#C1DBE8]/15 flex items-center justify-center text-[#43302E] dark:text-[#FFF1B8] mb-4">
              <Moon className="w-5 h-5" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#43302E] dark:text-[#FFFDF7]">
              Bầu trời trăng vẫn đang tĩnh lặng
            </h3>
            <p className="mt-2 text-sm text-[#43302E]/70 dark:text-[#FFFDF7]/70 leading-relaxed">
              Hiện chưa có nhân vật nào được lưu trữ trong hệ thống. Khi quản trị viên thêm nhân vật mới, thẻ nhân vật sẽ xuất hiện tại đây.
            </p>
          </div>
        ) : filteredCharacters.length === 0 ? (
          <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/18 bg-[#FFFDF7]/80 dark:bg-[#271B1A]/80 px-6 py-12 text-center max-w-xl mx-auto">
            <p className="font-display text-2xl font-semibold text-[#43302E] dark:text-[#FFFDF7]">
              Không tìm thấy nhân vật phù hợp
            </p>
            <p className="mt-2 text-sm text-[#43302E]/70 dark:text-[#FFFDF7]/70">
              Không có nhân vật nào khớp với từ khóa “{searchQuery}”. Hãy thử nhập tên khác hoặc xóa bộ lọc tìm kiếm.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-4 min-h-[40px] px-4 py-2 rounded-xl bg-[#C1DBE8]/55 dark:bg-[#C1DBE8]/20 text-sm font-medium text-[#43302E] dark:text-[#FFFDF7] hover:bg-[#C1DBE8]/80 transition-colors"
            >
              Xem tất cả nhân vật
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
            {filteredCharacters.map((character, idx) => (
              <CharacterCard
                key={character.id}
                character={character}
                stats={statsMap[character.id]}
                isLiked={likedIds.has(character.id)}
                likePending={likingIds.has(character.id)}
                cardHoverGlow={effects.cardHoverGlow}
                index={idx}
                onSelect={onSelectCharacter}
                onToggleLike={onToggleLike}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
