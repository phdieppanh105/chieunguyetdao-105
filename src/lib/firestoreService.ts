import {User} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AdminNotification,
  Character,
  CharacterInput,
  CharacterStats,
  CommentItem,
  Song,
  UserPublicProfile,
} from '../types';
import {OperationType, db, handleFirestoreError} from './firebase';
import {compressImageFile} from './imageUtils';

// In-memory session caches for instant cross-view rendering and reduced reads
const mediaCache = new Map<string, string>();
const mediaInFlight = new Map<string, Promise<string | null>>();
const profileCache = new Map<string, UserPublicProfile>();

function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

// --- Media Storage ---

export async function getMediaDataUrl(mediaId: string): Promise<string | null> {
  if (!mediaId) return null;
  if (mediaId.startsWith('http://') || mediaId.startsWith('https://') || mediaId.startsWith('data:image/')) {
    return mediaId;
  }
  const cached = mediaCache.get(mediaId);
  if (cached) return cached;

  const existingPromise = mediaInFlight.get(mediaId);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    try {
      const snap = await getDoc(doc(db, 'media', mediaId));
      if (!snap.exists()) return null;
      const dataUrl = snap.data().dataUrl as string | undefined;
      if (dataUrl) {
        mediaCache.set(mediaId, dataUrl);
        return dataUrl;
      }
      return null;
    } catch {
      return null;
    } finally {
      mediaInFlight.delete(mediaId);
    }
  })();

  mediaInFlight.set(mediaId, promise);
  return promise;
}

async function uploadMediaAsset(
  file: File,
  kind: 'character' | 'avatar',
  ownerId: string,
): Promise<string> {
  const compressed = await compressImageFile(
    file,
    kind === 'avatar' ? {maxDimension: 320, maxBytes: 120000} : {maxDimension: 1280, maxBytes: 550000},
  );
  const mediaId = generateId(kind === 'avatar' ? 'ava' : 'img');
  const path = `media/${mediaId}`;
  try {
    await setDoc(doc(db, 'media', mediaId), {
      id: mediaId,
      dataUrl: compressed.dataUrl,
      mimeType: compressed.mimeType,
      ownerId,
      kind,
      createdAt: serverTimestamp(),
    });
    mediaCache.set(mediaId, compressed.dataUrl);
    return mediaId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

async function deleteMediaAssetQuietly(mediaId: string): Promise<void> {
  if (!mediaId) return;
  mediaCache.delete(mediaId);
  try {
    await deleteDoc(doc(db, 'media', mediaId));
  } catch {
    // Ignore if already removed
  }
}

// --- Characters ---

export function subscribeCharacters(
  onData: (characters: Character[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'characters';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as Character);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function getCharacterById(characterId: string): Promise<Character | null> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(characterId)) return null;
  const path = `characters/${characterId}`;
  try {
    const snap = await getDoc(doc(db, 'characters', characterId));
    return snap.exists() ? (snap.data() as Character) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createCharacter(
  input: CharacterInput,
  imageFiles: File[],
  adminUid: string,
): Promise<Character> {
  if (imageFiles.length < 1 || imageFiles.length > 3) {
    throw new Error('Vui lòng tải lên từ 1 đến 3 ảnh nhân vật.');
  }

  const uploadedIds: string[] = [];
  for (const file of imageFiles) {
    const mediaId = await uploadMediaAsset(file, 'character', adminUid);
    uploadedIds.push(mediaId);
  }

  const normalizeSafeUrl = (val: string) =>
    val.trim().replace(/^https?:\/\//i, (m) => m.toLowerCase()).slice(0, 1000);

  const id = generateId('char');
  const path = `characters/${id}`;
  const payload = {
    id,
    name: input.name.trim().slice(0, 120),
    image: uploadedIds[0],
    images: uploadedIds,
    slogan: input.slogan.trim().slice(0, 240),
    hashtags: input.hashtags.map((h) => h.trim()).filter(Boolean).slice(0, 15),
    characterInfo: input.characterInfo.slice(0, 20000),
    story: input.story.slice(0, 80000),
    firstMessage: input.firstMessage.slice(0, 30000),
    moonNote: input.moonNote.slice(0, 15000),
    googleAIStudioLink: normalizeSafeUrl(input.googleAIStudioLink),
    nglLink: normalizeSafeUrl(input.nglLink),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'characters', id), payload);
    try {
      await setDoc(doc(db, 'character_stats', id), {
        characterId: id,
        viewCount: 0,
        chatCount: 0,
        likeCount: 0,
        updatedAt: serverTimestamp(),
      });
    } catch (statErr) {
      console.warn('Initial stats creation skipped:', statErr);
    }
    const created = await getCharacterById(id);
    if (!created) throw new Error('Không thể tải lại nhân vật vừa lưu.');
    return created;
  } catch (error) {
    // Roll back uploaded media if character doc write fails
    await Promise.all(uploadedIds.map((mId) => deleteMediaAssetQuietly(mId)));
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export type ImageSlotInput =
  | {type: 'existing'; mediaId: string}
  | {type: 'file'; file: File};

export async function updateCharacter(
  existing: Character,
  input: CharacterInput,
  imageSlots: ImageSlotInput[],
  adminUid: string,
): Promise<void> {
  if (imageSlots.length < 1 || imageSlots.length > 3) {
    throw new Error('Nhân vật phải có từ 1 đến 3 ảnh.');
  }

  const finalMediaIds: string[] = [];
  const newlyUploaded: string[] = [];

  for (const slot of imageSlots) {
    if (slot.type === 'existing') {
      finalMediaIds.push(slot.mediaId);
    } else {
      const uploadedId = await uploadMediaAsset(slot.file, 'character', adminUid);
      finalMediaIds.push(uploadedId);
      newlyUploaded.push(uploadedId);
    }
  }

  const removedMediaIds = (existing.images || []).filter((oldId) => !finalMediaIds.includes(oldId));

  const normalizeSafeUrl = (val: string) =>
    val.trim().replace(/^https?:\/\//i, (m) => m.toLowerCase()).slice(0, 1000);

  const path = `characters/${existing.id}`;
  try {
    await updateDoc(doc(db, 'characters', existing.id), {
      name: input.name.trim().slice(0, 120),
      image: finalMediaIds[0],
      images: finalMediaIds,
      slogan: input.slogan.trim().slice(0, 240),
      hashtags: input.hashtags.map((h) => h.trim()).filter(Boolean).slice(0, 15),
      characterInfo: input.characterInfo.slice(0, 20000),
      story: input.story.slice(0, 80000),
      firstMessage: input.firstMessage.slice(0, 30000),
      moonNote: input.moonNote.slice(0, 15000),
      googleAIStudioLink: normalizeSafeUrl(input.googleAIStudioLink),
      nglLink: normalizeSafeUrl(input.nglLink),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    await Promise.all(newlyUploaded.map((mId) => deleteMediaAssetQuietly(mId)));
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  // Permanently remove replaced media assets
  await Promise.all(removedMediaIds.map((mId) => deleteMediaAssetQuietly(mId)));
}

export async function deleteCharacterPermanently(character: Character): Promise<void> {
  const path = `characters/${character.id}`;
  try {
    // 1. Delete all comments in subcollection
    const commentsRef = collection(db, 'characters', character.id, 'comments');
    const commentsQuery = query(commentsRef, where('characterId', '==', character.id), limit(200));
    const commentSnap = await getDocs(commentsQuery);
    if (!commentSnap.empty) {
      const batch = writeBatch(db);
      commentSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }

    // 2. Delete character document, stats & likes permanently
    await deleteDoc(doc(db, 'characters', character.id));
    try {
      await deleteDoc(doc(db, 'character_stats', character.id));
    } catch {
      // Ignore if stats document did not exist
    }
    try {
      const likesSnap = await getDocs(
        query(collection(db, 'character_likes'), where('characterId', '==', character.id), limit(200)),
      );
      if (!likesSnap.empty) {
        const likesBatch = writeBatch(db);
        likesSnap.docs.forEach((d) => likesBatch.delete(d.ref));
        await likesBatch.commit();
      }
    } catch {
      // Ignore if no likes existed
    }

    // 3. Delete all character images from media storage
    const allIds = Array.from(new Set([character.image, ...(character.images || [])].filter(Boolean)));
    await Promise.all(allIds.map((mId) => deleteMediaAssetQuietly(mId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Character Stats (Real Views, Interactions & GGAI Chat Clicks) ---

export function subscribeCharacterStats(
  onData: (statsMap: Record<string, CharacterStats>) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'character_stats';
  const q = query(collection(db, path), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, CharacterStats> = {};
      snapshot.docs.forEach((d) => {
        const data = d.data() as CharacterStats;
        if (data?.characterId) {
          map[data.characterId] = data;
        }
      });
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function incrementCharacterStat(
  characterId: string,
  field: 'viewCount' | 'chatCount',
): Promise<void> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(characterId)) return;
  const statsRef = doc(db, 'character_stats', characterId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(statsRef);
      if (!snap.exists()) {
        tx.set(statsRef, {
          characterId,
          viewCount: field === 'viewCount' ? 1 : 0,
          chatCount: field === 'chatCount' ? 1 : 0,
          likeCount: 0,
          updatedAt: serverTimestamp(),
        });
      } else {
        const data = snap.data();
        const current = typeof data[field] === 'number' ? data[field] : 0;
        tx.update(statsRef, {
          [field]: current + 1,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    console.warn('Character stat increment skipped:', error);
  }
}

export function subscribeUserCharacterLikes(
  userId: string,
  onData: (likedIds: Set<string>) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'character_likes';
  const q = query(collection(db, path), where('userId', '==', userId), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const next = new Set<string>();
      snapshot.docs.forEach((d) => {
        const charId = d.data()?.characterId;
        if (typeof charId === 'string' && charId) {
          next.add(charId);
        }
      });
      onData(next);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function toggleCharacterLike(characterId: string, userId: string): Promise<boolean> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(characterId) || !/^[a-zA-Z0-9_-]{1,128}$/.test(userId)) {
    throw new Error('Thông tin nhân vật hoặc tài khoản không hợp lệ.');
  }

  const likeId = `${characterId}_${userId}`;
  const likeRef = doc(db, 'character_likes', likeId);
  const statsRef = doc(db, 'character_stats', characterId);

  try {
    return await runTransaction(db, async (tx) => {
      const [likeSnap, statsSnap] = await Promise.all([tx.get(likeRef), tx.get(statsRef)]);
      const currentLike = statsSnap.exists()
        ? typeof statsSnap.data().likeCount === 'number'
          ? statsSnap.data().likeCount
          : 0
        : 0;

      if (likeSnap.exists()) {
        tx.delete(likeRef);
        if (statsSnap.exists()) {
          tx.update(statsRef, {
            likeCount: Math.max(0, currentLike - 1),
            updatedAt: serverTimestamp(),
          });
        }
        return false;
      } else {
        tx.set(likeRef, {
          id: likeId,
          characterId,
          userId,
          createdAt: serverTimestamp(),
        });
        if (statsSnap.exists()) {
          tx.update(statsRef, {
            likeCount: currentLike + 1,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(statsRef, {
            characterId,
            viewCount: 0,
            chatCount: 0,
            likeCount: 1,
            updatedAt: serverTimestamp(),
          });
        }
        return true;
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `character_likes/${likeId}`);
  }
}

// --- User Profiles ---

export async function syncUserProfilesOnLogin(user: User): Promise<UserPublicProfile> {
  const pubRef = doc(db, 'users_public', user.uid);
  const privRef = doc(db, 'users_private', user.uid);

  let pubSnap;
  try {
    pubSnap = await getDoc(pubRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users_public/${user.uid}`);
  }

  let profile: UserPublicProfile;
  if (!pubSnap.exists()) {
    const newProfile = {
      uid: user.uid,
      nickname: '',
      googleDisplayName: (user.displayName || 'Độc giả').slice(0, 100),
      avatarMediaId: '',
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(pubRef, newProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users_public/${user.uid}`);
    }
    profile = {
      uid: user.uid,
      nickname: '',
      googleDisplayName: (user.displayName || 'Độc giả').slice(0, 100),
      avatarMediaId: '',
      updatedAt: null,
    };
  } else {
    profile = pubSnap.data() as UserPublicProfile;
  }

  profileCache.set(user.uid, profile);

  // Store private email strictly in users_private
  try {
    const privSnap = await getDoc(privRef);
    if (!privSnap.exists()) {
      await setDoc(privRef, {
        uid: user.uid,
        email: (user.email || '').slice(0, 200),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (user.email && privSnap.data().email !== user.email) {
      await updateDoc(privRef, {
        email: user.email.slice(0, 200),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users_private/${user.uid}`);
  }

  return profile;
}

export async function getPublicProfile(uid: string): Promise<UserPublicProfile | null> {
  if (!uid) return null;
  const cached = profileCache.get(uid);
  if (cached) return cached;
  try {
    const snap = await getDoc(doc(db, 'users_public', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as UserPublicProfile;
    profileCache.set(uid, data);
    return data;
  } catch {
    return null;
  }
}

export async function updateUserProfile(
  uid: string,
  nickname: string,
  googleDisplayName: string,
  newAvatarFile: File | null,
  currentAvatarMediaId: string,
): Promise<UserPublicProfile> {
  let nextAvatarMediaId = currentAvatarMediaId;
  let uploadedNewMediaId: string | null = null;

  if (newAvatarFile) {
    uploadedNewMediaId = await uploadMediaAsset(newAvatarFile, 'avatar', uid);
    nextAvatarMediaId = uploadedNewMediaId;
  }

  const trimmedNickname = nickname.trim().slice(0, 60);
  const path = `users_public/${uid}`;
  try {
    await updateDoc(doc(db, 'users_public', uid), {
      nickname: trimmedNickname,
      googleDisplayName: googleDisplayName.slice(0, 100),
      avatarMediaId: nextAvatarMediaId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (uploadedNewMediaId) {
      await deleteMediaAssetQuietly(uploadedNewMediaId);
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  if (uploadedNewMediaId && currentAvatarMediaId && currentAvatarMediaId !== uploadedNewMediaId) {
    await deleteMediaAssetQuietly(currentAvatarMediaId);
  }

  const updated: UserPublicProfile = {
    uid,
    nickname: trimmedNickname,
    googleDisplayName: googleDisplayName.slice(0, 100),
    avatarMediaId: nextAvatarMediaId,
    updatedAt: null,
  };
  profileCache.set(uid, updated);
  return updated;
}

// --- Comments & Replies ---

export function subscribeComments(
  characterId: string,
  onData: (comments: CommentItem[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = `characters/${characterId}/comments`;
  const q = query(
    collection(db, 'characters', characterId, 'comments'),
    where('characterId', '==', characterId),
    limit(200),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as CommentItem);
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis() ?? Date.now();
        const tb = b.createdAt?.toMillis() ?? Date.now();
        return ta - tb;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function addCommentOrReply(params: {
  characterId: string;
  characterName: string;
  authorId: string;
  authorDisplayName: string;
  authorNickname: string;
  authorAvatarMediaId: string;
  content: string;
  parentCommentId?: string;
  replyToAuthorName?: string;
}): Promise<void> {
  const commentId = generateId('cmt');
  const trimmed = params.content.trim().slice(0, 3000);
  if (!trimmed) throw new Error('Nội dung bình luận không được để trống.');

  const path = `characters/${params.characterId}/comments/${commentId}`;
  try {
    await setDoc(doc(db, 'characters', params.characterId, 'comments', commentId), {
      id: commentId,
      characterId: params.characterId,
      authorId: params.authorId,
      authorDisplayName: params.authorDisplayName.slice(0, 100),
      authorNickname: params.authorNickname.slice(0, 60),
      authorAvatarMediaId: params.authorAvatarMediaId.slice(0, 128),
      content: trimmed,
      parentCommentId: params.parentCommentId || '',
      replyToAuthorName: (params.replyToAuthorName || '').slice(0, 100),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  // Trigger real-time notification for Admin
  const notifId = generateId('notif');
  const effectiveName = (params.authorNickname.trim() || params.authorDisplayName || 'Độc giả').slice(
    0,
    100,
  );
  try {
    await setDoc(doc(db, 'admin_notifications', notifId), {
      id: notifId,
      type: params.parentCommentId ? 'reply' : 'comment',
      characterId: params.characterId,
      characterName: params.characterName.slice(0, 120),
      commentId,
      authorId: params.authorId,
      authorName: effectiveName,
      preview: trimmed.slice(0, 180),
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-fatal if notification write fails, though rules allow verified users
    console.warn('Admin notification creation skipped:', error);
  }

  // Reflect real interaction with this character
  void incrementCharacterStat(params.characterId, 'viewCount');
}

export async function deleteComment(characterId: string, commentId: string): Promise<void> {
  const path = `characters/${characterId}/comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'characters', characterId, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Notifications ---

export function subscribeAdminNotifications(
  onData: (items: AdminNotification[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'admin_notifications';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as AdminNotification));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'admin_notifications', id), {isRead: true});
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `admin_notifications/${id}`);
  }
}

export async function deleteNotification(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admin_notifications', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admin_notifications/${id}`);
  }
}

// --- YouTube Songs Playlist ---

export function subscribeSongs(
  isAdmin: boolean,
  onData: (songs: Song[]) => void,
  onError: (err: Error) => void,
): () => void {
  const path = 'songs';
  const q = isAdmin
    ? query(collection(db, path), limit(100))
    : query(collection(db, path), where('isActive', '==', true), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as Song);
      list.sort((a, b) => a.order - b.order);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function addSong(params: {
  title: string;
  artist: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  createdBy: string;
  order: number;
}): Promise<void> {
  const id = generateId('song');
  const path = `songs/${id}`;
  try {
    await setDoc(doc(db, 'songs', id), {
      id,
      title: params.title.trim().slice(0, 200),
      artist: params.artist.trim().slice(0, 150),
      youtubeUrl: params.youtubeUrl.trim().slice(0, 500),
      youtubeVideoId: params.youtubeVideoId.trim(),
      thumbnail: 'theme-note',
      createdAt: serverTimestamp(),
      createdBy: params.createdBy,
      isActive: true,
      order: params.order,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function swapSongsOrder(songA: Song, songB: Song): Promise<void> {
  const nextOrderForA = songA.order === songB.order ? songB.order + 1 : songB.order;
  const nextOrderForB = songA.order === songB.order ? Math.max(0, songA.order) : songA.order;
  const batch = writeBatch(db);
  batch.update(doc(db, 'songs', songA.id), {order: nextOrderForA});
  batch.update(doc(db, 'songs', songB.id), {order: nextOrderForB});
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `songs/${songA.id}`);
  }
}

export async function toggleSongActive(song: Song): Promise<void> {
  try {
    await updateDoc(doc(db, 'songs', song.id), {isActive: !song.isActive});
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `songs/${song.id}`);
  }
}

export async function deleteSongPermanently(songId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'songs', songId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `songs/${songId}`);
  }
}
