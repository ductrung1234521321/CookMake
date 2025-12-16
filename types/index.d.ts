

export interface Avatar {
  id: string;
  type: 'IMAGE' | 'VIDEO';
  url: string;
}

export interface User {
  id: string;
  email: string;
  fullName?: string;
  nickName?: string;
  avatar?: Avatar | null;
  dob?: string | null;
  address?: string | null;
  phone?: string | null;
  role: 'USER' | 'ADMIN';
  isLocked?: boolean;
  // Follow stats
  followersCount?: number;
  followingCount?: number;
  isFollowed?: boolean;
  // Legacy fields for backward compatibility
  avatarUrl?: string;
  avatarId?: string;
}


export interface IngredientItem {
  name: string;
  qtyNum?: number;
  qtyText?: string;
  unit?: string;
}

export interface StepMedia {
  sortOrder: number;
  mediaId: string;
}

export interface StepItem {
  title?: string;
  body: string;
  durationSec?: number;
  mediaId?: string;
  medias?: StepMedia[];
}

export interface Recipe {
  id: string;
  title: string;
  description?: string;
  coverMediaId?: string; // hoặc object MediaAssets đầy đủ nếu backend trả về relation
  author: {
    id: string;
    fullName: string;
  };
  likesCount: number;
  commentsCount: number;
  isLiked?: boolean;      // Backend trả về true/false
  isBookmarked?: boolean;
  createdAt: string;
}

export interface CreateRecipePayload {
  title: string;
  description: string;
  coverMediaId?: string;
  ingredients: IngredientItem[];
  steps: StepItem[];
  tags?: string[];
}

export interface Comment {
  id: string;
  content: string;
  userId: string;
  recipeId: string;
  parentId?: string | null;
  rootId?: string | null;
  depth: number;
  path: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    nickName: string;
    avatar: {
      url: string;
    } | null;
  };
  likesCount?: number;
  likedByMe?: boolean;
}