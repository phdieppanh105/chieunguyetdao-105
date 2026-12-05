import {Timestamp} from 'firebase/firestore';

export interface Character {
  id: string;
  name: string;
  image: string; // Primary mediaId
  images: string[]; // 1 to 3 mediaIds
  slogan: string;
  hashtags: string[];
  characterInfo: string;
  story: string;
  firstMessage: string;
  moonNote: string;
  googleAIStudioLink: string;
  nglLink: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CharacterInput {
  name: string;
  slogan: string;
  hashtags: string[];
  characterInfo: string;
  story: string;
  firstMessage: string;
  moonNote: string;
  googleAIStudioLink: string;
  nglLink: string;
}

export interface CommentItem {
  id: string;
  characterId: string;
  authorId: string;
  authorDisplayName: string;
  authorNickname: string;
  authorAvatarMediaId: string;
  content: string;
  parentCommentId: string;
  replyToAuthorName: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface UserPublicProfile {
  uid: string;
  nickname: string;
  googleDisplayName: string;
  avatarMediaId: string;
  updatedAt: Timestamp | null;
}

export interface AdminNotification {
  id: string;
  type: 'comment' | 'reply';
  characterId: string;
  characterName: string;
  commentId: string;
  authorId: string;
  authorName: string;
  preview: string;
  isRead: boolean;
  createdAt: Timestamp | null;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  thumbnail: string;
  createdAt: Timestamp | null;
  createdBy: string;
  isActive: boolean;
  order: number;
}

export interface CharacterStats {
  characterId: string;
  viewCount: number;
  chatCount: number;
  likeCount?: number;
  updatedAt: Timestamp | null;
}

export interface EffectsPreferences {
  ambienceLevel: 'off' | 'soft' | 'vivid';
  shootingStars: boolean;
  fallingPetals: boolean;
  showBunnyParade: boolean;
  bunnyParadeSpeed: 'calm' | 'normal' | 'lively';
  clickSparkles: boolean;
  cardHoverGlow: boolean;
}
