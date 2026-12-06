import React, {useEffect, useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {
  ArrowLeft,
  BookOpen,
  ExternalLink,
  Eye,
  Feather,
  FileText,
  Heart,
  HelpCircle,
  Lock,
  MessageCircle,
  MessageSquare,
  Moon,
} from 'lucide-react';
import {getCharacterById} from '../lib/firestoreService';
import {Character, CharacterStats, UserPublicProfile} from '../types';
import {CommentsSection} from './CommentsSection';
import {LazyMediaImage} from './LazyMediaImage';

interface CharacterDetailViewProps {
  characterId: string;
  initialCharacter: Character | null;
  stats?: CharacterStats;
  isLiked?: boolean;
  likePending?: boolean;
  user: User | null;
  profile: UserPublicProfile | null;
  isAdmin: boolean;
  onBack: () => void;
  onSignIn: () => void;
  onToggleLike: (characterId: string) => void;
  onTrackView: (characterId: string) => void;
  onTrackChat: (characterId: string) => void;
  onTrackInteraction: (characterId: string) => void;
}

export const CharacterDetailView: React.FC<CharacterDetailViewProps> = ({
  characterId,
  initialCharacter,
  stats,
  isLiked = false,
  likePending = false,
  user,
  profile,
  isAdmin,
  onBack,
  onSignIn,
  onToggleLike,
  onTrackView,
  onTrackChat,
  onTrackInteraction,
}) => {
  const [character, setCharacter] = useState<Character | null>(initialCharacter);
  const [loading, setLoading] = useState(!initialCharacter);
  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const trackedVisitIdRef = useRef<string | null>(null);
  const trackedGalleryInteractionRef = useRef<string | null>(null);

  useEffect(() => {
    setActiveImgIndex(0);
  }, [characterId]);

  useEffect(() => {
    if (initialCharacter && initialCharacter.id === characterId) {
      setCharacter(initialCharacter);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    getCharacterById(characterId)
      .then((found) => {
        if (!active) return;
        setCharacter(found);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setCharacter(null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [characterId, initialCharacter]);

  useEffect(() => {
    if (!character || character.id !== characterId) return;
    if (trackedVisitIdRef.current === character.id) return;
    trackedVisitIdRef.current = character.id;
    onTrackView(character.id);
  }, [character, characterId, onTrackView]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 pb-28">
        <div className="animate-pulse space-y-6">
          <div className="h-10 w-36 rounded-xl bg-[#C1DBE8]/40 dark:bg-[#C1DBE8]/15" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 aspect-[3/4] rounded-2xl bg-[#C1DBE8]/30 dark:bg-[#C1DBE8]/10" />
            <div className="lg:col-span-7 space-y-4">
              <div className="h-10 w-2/3 rounded bg-[#43302E]/10 dark:bg-white/10" />
              <div className="h-5 w-full rounded bg-[#43302E]/10 dark:bg-white/10" />
              <div className="h-40 w-full rounded-2xl bg-[#43302E]/10 dark:bg-white/10" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!character) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-16 pb-28 text-center">
        <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFFDF7] dark:bg-[#271B1A] p-8 shadow-xs">
          <Moon className="w-9 h-9 mx-auto text-[#43302E]/60 dark:text-[#FFF1B8] mb-3" />
          <h1 className="font-display text-3xl font-semibold">Không tìm thấy nhân vật</h1>
          <p className="mt-2 text-sm text-[#43302E]/70 dark:text-[#FFFDF7]/70">
            Nhân vật này không tồn tại hoặc đã bị xóa khỏi hệ thống.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-6 inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại trang chủ</span>
          </button>
        </div>
      </div>
    );
  }

  const rawGallery = character.images?.length ? character.images.filter(Boolean) : [];
  const gallery = rawGallery.length > 0 ? rawGallery : [character.image].filter(Boolean);
  const safeImgIndex = Math.min(activeImgIndex, Math.max(0, gallery.length - 1));
  const activeImageId = gallery[safeImgIndex] || '';
  const isSafeExternalUrl = (url?: string) =>
    Boolean(url && /^https?:\/\//i.test(url.trim()));
  const hasGGAILink = isSafeExternalUrl(character.googleAIStudioLink);
  const hasNGLLink = isSafeExternalUrl(character.nglLink);

  return (
    <article className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-32 animate-moon-fade-up">
      {/* Top Action Bar */}
      <div className="flex items-center justify-start gap-4 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/20 text-sm font-medium hover:bg-[#C1DBE8]/30 dark:hover:bg-[#C1DBE8]/15 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại</span>
        </button>
      </div>

      {/* Hero Split: Image Gallery + Identity & Links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Image Gallery (1 to 3 images) */}
        <div className="lg:col-span-5 space-y-3">
          <div
            key={activeImageId}
            className="rounded-2xl overflow-hidden border border-[#43302E]/12 dark:border-[#C1DBE8]/20 aspect-[3/4] shadow-xs animate-moon-fade-up"
          >
            <LazyMediaImage
              mediaId={activeImageId}
              alt={character.name}
              eager
              className="w-full h-full"
            />
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-3 gap-2.5">
              {gallery.map((imgId, idx) => (
                <button
                  key={`${imgId}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActiveImgIndex(idx);
                    if (idx !== activeImgIndex && trackedGalleryInteractionRef.current !== character.id) {
                      trackedGalleryInteractionRef.current = character.id;
                      onTrackInteraction(character.id);
                    }
                  }}
                  aria-label={`Xem ảnh ${idx + 1}`}
                  className={`aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                    idx === activeImgIndex
                      ? 'border-[#43302E] dark:border-[#FFF1B8] scale-[0.98]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <LazyMediaImage
                    mediaId={imgId}
                    alt={`${character.name} ${idx + 1}`}
                    eager
                    className="w-full h-full"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Character Core Header & Action Links */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h1
              className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#43302E] dark:text-[#FFFDF7]"
              style={{textWrap: 'balance'}}
            >
              {character.name}
            </h1>

            {Boolean(character.slogan?.trim()) && (
              <p className="mt-3 text-base sm:text-lg not-italic text-[#43302E]/85 dark:text-[#FFF1B8]/90 leading-relaxed">
                “{character.slogan}”
              </p>
            )}

            {character.hashtags && character.hashtags.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-[#43302E]/65 dark:text-[#C1DBE8]/90">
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

            <div className="mt-4 flex flex-wrap items-center gap-5 text-xs sm:text-sm text-[#43302E]/75 dark:text-[#C1DBE8]/90">
              <span className="inline-flex items-center gap-1.5">
                <Eye className="w-4 h-4 opacity-80" aria-hidden="true" />
                <span className="tabular-nums font-medium">{stats?.viewCount ?? 0}</span>
                <span className="opacity-75">lượt xem</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 opacity-80" aria-hidden="true" />
                <span className="tabular-nums font-medium">{stats?.chatCount ?? 0}</span>
                <span className="opacity-75">lượt chat</span>
              </span>
              <button
                type="button"
                onClick={() => onToggleLike(character.id)}
                disabled={likePending}
                aria-pressed={isLiked}
                title={isLiked ? 'Nhấn lại để rút tim' : 'Thả tim nhân vật'}
                className={`inline-flex items-center gap-1.5 px-2 py-1 -my-1 rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${
                  isLiked
                    ? 'text-[#D94F68] dark:text-[#F4728A] hover:bg-[#D94F68]/10'
                    : 'hover:text-[#D94F68] dark:hover:text-[#F4728A] hover:bg-[#43302E]/6 dark:hover:bg-white/8'
                }`}
              >
                <Heart
                  className={`w-4 h-4 transition-transform ${
                    isLiked ? 'fill-current animate-heart-pop' : 'opacity-80'
                  }`}
                  aria-hidden="true"
                />
                <span className="tabular-nums font-medium">{stats?.likeCount ?? 0}</span>
                <span className="opacity-75">tim</span>
              </button>
            </div>
          </div>

          {/* GGAI STUDIO & Giải Đáp Thắc Mắc (NGL) */}
          <div className={`grid grid-cols-1 ${hasNGLLink ? 'sm:grid-cols-2' : ''} gap-3.5 pt-2`}>
            <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFFDF7]/90 dark:bg-[#271B1A]/90 p-4 flex flex-col justify-between hover:-translate-y-0.5 transition-transform duration-200">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#43302E]/60 dark:text-[#C1DBE8]/80 mb-2">
                  GGAI STUDIO
                </h2>
              </div>
              {hasGGAILink ? (
                <a
                  href={character.googleAIStudioLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTrackChat(character.id)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  <span>Mở Google AI Studio</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <div
                  aria-disabled="true"
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#43302E]/15 dark:border-[#C1DBE8]/20 bg-[#C1DBE8]/20 dark:bg-[#1E1413] text-sm font-medium text-[#43302E]/70 dark:text-[#FFFDF7]/70 select-none"
                >
                  <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>🔒 Loading...</span>
                </div>
              )}
            </div>

            {hasNGLLink && (
              <div className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFFDF7]/90 dark:bg-[#271B1A]/90 p-4 flex flex-col justify-between">
                <div>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#43302E]/60 dark:text-[#C1DBE8]/80 mb-2">
                    Giải Đáp Thắc Mắc
                  </h2>
                </div>
                <a
                  href={character.nglLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onTrackInteraction(character.id)}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#C1DBE8] text-[#43302E] dark:bg-[#C1DBE8]/25 dark:text-[#FFFDF7] text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Gửi câu hỏi (NGL)</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}
          </div>

          {/* Thông Tin Nhân Vật */}
          {Boolean(character.characterInfo?.trim()) && (
            <section
              aria-labelledby="info-heading"
              className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFFDF7]/90 dark:bg-[#271B1A]/90 p-5 sm:p-6"
            >
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-[#43302E] dark:text-[#FFF1B8]" />
                <h2 id="info-heading" className="font-display text-2xl font-semibold">
                  Thông Tin Nhân Vật
                </h2>
              </div>
              <div className="max-h-[380px] overflow-y-auto moon-scroll pr-1 text-sm sm:text-[15px] leading-relaxed text-[#43302E]/88 dark:text-[#FFFDF7]/88 whitespace-pre-wrap break-words">
                {character.characterInfo}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Story, First Message & Moon Note Sections */}
      <div className="mt-10 space-y-8">
        {/* Cốt Truyện */}
        {Boolean(character.story?.trim()) && (
          <section
            aria-labelledby="story-heading"
            className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFFDF7]/90 dark:bg-[#271B1A]/90 p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5 mb-4">
              <BookOpen className="w-5 h-5 text-[#43302E] dark:text-[#FFF1B8]" />
              <h2 id="story-heading" className="font-display text-2xl sm:text-3xl font-semibold">
                Cốt Truyện
              </h2>
            </div>
            <div className="max-h-[520px] overflow-y-auto moon-scroll pr-2 text-sm sm:text-base leading-[1.8] text-[#43302E]/90 dark:text-[#FFFDF7]/90 whitespace-pre-wrap break-words">
              {character.story}
            </div>
          </section>
        )}

        {/* Tin Nhắn Đầu Tiên */}
        {Boolean(character.firstMessage?.trim()) && (
          <section
            aria-labelledby="first-msg-heading"
            className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#C1DBE8]/22 dark:bg-[#C1DBE8]/10 p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5 mb-4">
              <MessageSquare className="w-5 h-5 text-[#43302E] dark:text-[#FFF1B8]" />
              <h2 id="first-msg-heading" className="font-display text-2xl sm:text-3xl font-semibold">
                Tin Nhắn Đầu Tiên
              </h2>
            </div>
            <div className="max-h-[440px] overflow-y-auto moon-scroll pr-2 text-sm sm:text-base leading-[1.8] text-[#43302E]/90 dark:text-[#FFFDF7]/90 whitespace-pre-wrap break-words">
              {character.firstMessage}
            </div>
          </section>
        )}

        {/* Ghi Chú Của Chiêu Nguyệt Dao */}
        {Boolean(character.moonNote?.trim()) && (
          <section
            aria-labelledby="moon-note-heading"
            className="rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#FFF1B8]/40 dark:bg-[#FFF1B8]/10 p-6 sm:p-8"
          >
            <div className="flex items-center gap-2.5 mb-4">
              <Feather className="w-5 h-5 text-[#43302E] dark:text-[#FFF1B8]" />
              <h2 id="moon-note-heading" className="font-display text-2xl sm:text-3xl font-semibold">
                Note
              </h2>
            </div>
            <div className="max-h-[360px] overflow-y-auto moon-scroll pr-2 text-sm sm:text-base leading-relaxed text-[#43302E]/90 dark:text-[#FFFDF7]/90 whitespace-pre-wrap break-words">
              {character.moonNote}
            </div>
          </section>
        )}

        {/* Bình Luận & Reply */}
        <CommentsSection
          characterId={character.id}
          characterName={character.name}
          user={user}
          profile={profile}
          isAdmin={isAdmin}
          onSignIn={onSignIn}
        />
      </div>
    </article>
  );
};
