import { Timestamp } from 'firebase/firestore';

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  createdAt: Timestamp;
}

export interface Recipe {
  id?: string;
  title: string;
  description?: string;
  ingredients: string[];
  instructions: string;
  prepTime?: number;
  cookTime?: number;
  servings?: number;
  tags: string[];
  imageUrl?: string;
  authorId: string;
  authorName: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  isPublic: boolean;
}
