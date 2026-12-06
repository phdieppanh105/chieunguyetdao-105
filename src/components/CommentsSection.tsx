import React, {useEffect, useMemo, useRef, useState} from 'react';
import {User} from 'firebase/auth';
import {CornerDownRight, LogIn, MessageCircle, Send, Trash2} from 'lucide-react';
import {
  addCommentOrReply,
  deleteComment,
  getPublicProfile,
  subscribeComments,
} from '../lib/firestoreService';
import {CommentItem, UserPublicProfile} from '../types';
import {LazyMediaImage} from './LazyMediaImage';

interface CommentsSectionProps {
  characterId: string;
  characterName: string;
  user: User | null;
  profile: UserPublicProfile | null;
  isAdmin: boolean;
  onSignIn: () => void;
}

function formatCommentTime(cmt: CommentItem): string {
  if (!cmt.createdAt) return 'Vừa xong';
  try {
    return cmt.createdAt.toDate().toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const CommentsSection: React.FC<CommentsSectionProps> = ({
  characterId,
  characterName,
  user,
  profile,
  isAdmin,
  onSignIn,
}) => {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [authorProfiles, setAuthorProfiles] = useState<Record<string, UserPublicProfile>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [replyingTo, setReplyingTo] = useState<CommentItem | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    const unsub = subscribeComments(
      characterId,
      (list) => {
        setComments(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
    );
    return unsub;
  }, [characterId]);

  const attemptedUidsRef = useRef<Set<string>>(new Set());

  // Fetch live author public profiles so nickname/avatar changes reflect on all comments
  useEffect(() => {
    const uniqueUids = Array.from(new Set(comments.map((c) => c.authorId).filter(Boolean)));
    const missing = uniqueUids.filter(
      (uid) => !authorProfiles[uid] && !attemptedUidsRef.current.has(uid),
    );
    if (missing.length === 0) return;

    missing.forEach((uid) => attemptedUidsRef.current.add(uid));
    let active = true;
    Promise.all(missing.map(async (uid) => ({uid, prof: await getPublicProfile(uid)}))).then(
      (results) => {
        if (!active) return;
        setAuthorProfiles((prev) => {
          const next = {...prev};
          for (const {uid, prof} of results) {
            if (prof) next[uid] = prof;
          }
          return next;
        });
      },
    );
    return () => {
      active = false;
    };
  }, [comments, authorProfiles]);

  // Keep current logged-in user's live profile synced in local lookup
  useEffect(() => {
    if (profile?.uid) {
      setAuthorProfiles((prev) => ({...prev, [profile.uid]: profile}));
    }
  }, [profile]);

  const {topComments, repliesByParent} = useMemo(() => {
    const top: CommentItem[] = [];
    const byParent: Record<string, CommentItem[]> = {};
    const idSet = new Set(comments.map((c) => c.id));

    for (const c of comments) {
      if (!c.parentCommentId || !idSet.has(c.parentCommentId)) {
        top.push(c);
      } else {
        if (!byParent[c.parentCommentId]) byParent[c.parentCommentId] = [];
        byParent[c.parentCommentId].push(c);
      }
    }
    return {topComments: top, repliesByParent: byParent};
  }, [comments]);

  const getAuthorDisplay = (c: CommentItem) => {
    const live = authorProfiles[c.authorId];
    const nickname = live?.nickname?.trim() || c.authorNickname?.trim();
    const googleName = live?.googleDisplayName || c.authorDisplayName || 'Độc giả';
    const name = nickname || googleName;
    const avatarMediaId = live ? live.avatarMediaId : c.authorAvatarMediaId;
    return {name, avatarMediaId};
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await addCommentOrReply({
        characterId,
        characterName,
        authorId: user.uid,
        authorDisplayName: user.displayName || profile?.googleDisplayName || 'Độc giả',
        authorNickname: profile?.nickname || '',
        authorAvatarMediaId: profile?.avatarMediaId || '',
        content: newComment,
      });
      setNewComment('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi bình luận.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (e: React.FormEvent, parent: CommentItem) => {
    e.preventDefault();
    if (!user || !replyContent.trim()) return;
    setSubmittingReply(true);
    setError('');
    try {
      const parentAuthor = getAuthorDisplay(parent).name;
      // Flatten nested replies onto the root parent if replying to a reply, keeping thread clean
      const rootParentId = parent.parentCommentId || parent.id;
      await addCommentOrReply({
        characterId,
        characterName,
        authorId: user.uid,
        authorDisplayName: user.displayName || profile?.googleDisplayName || 'Độc giả',
        authorNickname: profile?.nickname || '',
        authorAvatarMediaId: profile?.avatarMediaId || '',
        content: replyContent,
        parentCommentId: rootParentId,
        replyToAuthorName: parentAuthor,
      });
      setReplyContent('');
      setReplyingTo(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gửi phản hồi.');
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteComment(characterId, commentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xóa bình luận.');
    }
  };

  const renderCommentNode = (c: CommentItem, isReply = false) => {
    const {name, avatarMediaId} = getAuthorDisplay(c);
    const canDelete = Boolean(user && (isAdmin || user.uid === c.authorId));

    return (
      <div
        key={c.id}
        className={`flex gap-3 ${isReply ? 'pl-4 sm:pl-6 pt-3 border-t border-[#43302E]/8 dark:border-[#C1DBE8]/10' : ''}`}
      >
        {avatarMediaId ? (
          <LazyMediaImage
            mediaId={avatarMediaId}
            alt={name}
            className="w-9 h-9 rounded-xl shrink-0"
          />
        ) : (
          <div className="w-9 h-9 rounded-xl bg-[#C1DBE8]/55 dark:bg-[#C1DBE8]/20 flex items-center justify-center text-sm font-semibold text-[#43302E] dark:text-[#FFFDF7] shrink-0">
            {name.charAt(0).toUpperCase()}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-sm font-semibold text-[#43302E] dark:text-[#FFFDF7]">
                {name}
              </span>
              {c.replyToAuthorName && (
                <span className="text-xs text-[#43302E]/60 dark:text-[#C1DBE8]/75">
                  trả lời {c.replyToAuthorName}
                </span>
              )}
              <span className="text-xs text-[#43302E]/50 dark:text-[#FFFDF7]/50 tabular-nums">
                {formatCommentTime(c)}
              </span>
            </div>

            <div className="flex items-center gap-1">
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    setReplyingTo(replyingTo?.id === c.id ? null : c);
                    setReplyContent('');
                  }}
                  className="inline-flex items-center gap-1 min-h-[32px] px-2 rounded-lg text-xs font-medium text-[#43302E]/70 dark:text-[#C1DBE8]/85 hover:bg-[#C1DBE8]/30 dark:hover:bg-[#C1DBE8]/15 transition-colors"
                >
                  <CornerDownRight className="w-3.5 h-3.5" />
                  <span>Trả lời</span>
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => handleDeleteComment(c.id)}
                  aria-label="Xóa bình luận"
                  className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#43302E]/55 dark:text-[#FFFDF7]/55 hover:text-red-700 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <p className="mt-1 text-sm text-[#43302E]/88 dark:text-[#FFFDF7]/88 whitespace-pre-wrap break-words leading-relaxed">
            {c.content}
          </p>

          {replyingTo?.id === c.id && user && (
            <form onSubmit={(e) => handleSubmitReply(e, c)} className="mt-3 flex gap-2">
              <input
                type="text"
                maxLength={3000}
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder={`Phản hồi ${name}...`}
                className="flex-1 min-h-[40px] px-3 py-2 rounded-xl border border-[#43302E]/20 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm text-[#43302E] dark:text-[#FFFDF7] focus:outline-none focus:ring-2 focus:ring-[#C1DBE8]"
              />
              <button
                type="submit"
                disabled={submittingReply || !replyContent.trim()}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-xs font-medium disabled:opacity-50"
              >
                {submittingReply ? 'Gửi...' : 'Gửi'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  };

  return (
    <section aria-labelledby="comments-heading" className="pt-8 border-t border-[#43302E]/12 dark:border-[#C1DBE8]/18">
      <div className="flex items-center gap-2.5 mb-5">
        <MessageCircle className="w-5 h-5 text-[#43302E] dark:text-[#FFF1B8]" />
        <h2 id="comments-heading" className="font-display text-2xl sm:text-3xl font-semibold">
          Bình Luận
        </h2>
        <span className="text-xs text-[#43302E]/60 dark:text-[#C1DBE8]/80 tabular-nums">
          ({comments.length})
        </span>
      </div>

      {/* New Comment Form or Sign-in Prompt */}
      {user ? (
        <form onSubmit={handleSubmitComment} className="mb-8">
          <div className="flex items-center gap-2 mb-2 text-xs text-[#43302E]/70 dark:text-[#C1DBE8]/85">
            <span>
              Đang bình luận với tên:{' '}
              <strong className="text-[#43302E] dark:text-[#FFFDF7]">
                {profile?.nickname?.trim() || user.displayName || 'Độc giả'}
              </strong>
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <textarea
              rows={3}
              maxLength={3000}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Viết cảm nghĩ của bạn dưới ánh trăng..."
              className="flex-1 px-4 py-3 rounded-2xl border border-[#43302E]/18 dark:border-[#C1DBE8]/25 bg-[#FFFDF7] dark:bg-[#1E1413] text-sm text-[#43302E] dark:text-[#FFFDF7] placeholder:text-[#43302E]/45 dark:placeholder:text-[#FFFDF7]/45 focus:outline-none focus:ring-2 focus:ring-[#C1DBE8] resize-y"
            />
            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] sm:self-end px-5 py-2.5 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Đang gửi...' : 'Gửi bình luận'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="mb-8 rounded-2xl border border-[#43302E]/12 dark:border-[#C1DBE8]/20 bg-[#C1DBE8]/25 dark:bg-[#C1DBE8]/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#43302E]/85 dark:text-[#FFFDF7]/85">
            Đăng nhập bằng tài khoản Google để viết bình luận và trả lời các độc giả khác.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#43302E] text-[#FFFDF7] dark:bg-[#FFF1B8] dark:text-[#43302E] text-sm font-medium shrink-0"
          >
            <LogIn className="w-4 h-4" />
            <span>Đăng nhập bằng Google</span>
          </button>
        </div>
      )}

      {error && (
        <p className="mb-4 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 rounded-xl">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-sm text-[#43302E]/60 dark:text-[#FFFDF7]/60">Đang tải bình luận...</p>
      ) : topComments.length === 0 ? (
        <p className="text-sm text-[#43302E]/60 dark:text-[#FFFDF7]/60">
          Chưa có bình luận nào. Hãy là người đầu tiên để lại lời nhắn.
        </p>
      ) : (
        <div className="space-y-6">
          {topComments.map((parent) => {
            const replies = repliesByParent[parent.id] || [];
            return (
              <div
                key={parent.id}
                className="rounded-2xl border border-[#43302E]/10 dark:border-[#C1DBE8]/15 bg-[#FFFDF7]/80 dark:bg-[#271B1A]/75 p-4 sm:p-5 space-y-4"
              >
                {renderCommentNode(parent, false)}
                {replies.length > 0 && (
                  <div className="space-y-3">
                    {replies.map((reply) => renderCommentNode(reply, true))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
