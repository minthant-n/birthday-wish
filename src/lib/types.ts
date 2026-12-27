export type VibeId = "romantic" | "bestie";
export type Locale = "en" | "my";
export type Occasion = "birthday" | "anniversary";
export const FEATURED_FLOWERS = ["rose", "tulip", "lily"] as const;
export type FeaturedFlower = typeof FEATURED_FLOWERS[number];

export interface FlowerGift {
  featuredFlower?: FeaturedFlower | null;
  flowerNote?: string;
}

export type PhotoSide = "left" | "right" | "center";

export interface WishPhoto {
  url: string;
  label: string;
  side: PhotoSide;
}

export interface FriendWish {
  name: string;
  message: string;
  avatar?: string;
}

/** Public, render-ready wish — never contains secrets. */
export interface Wish extends FlowerGift {
  slug: string;
  vibe: VibeId;
  language: Locale;
  /** Missing on legacy records; treat as birthday. */
  occasion?: Occasion;
  recipientName: string;
  senderName: string;
  messageParagraphs: string[];
  photos: WishPhoto[];
  videoUrl: string | null;
  coverUrl: string | null;
  musicId: string | null;
  /** Custom uploaded song (audio URL); mutually exclusive with musicId. */
  musicUrl?: string | null;
  songUrl?: string | null;
  friendsWishes?: FriendWish[];
  createdAt: string;
  updatedAt: string;
}

/** Input accepted by POST /api/wishes and PUT /api/manage/[token]. */
export interface WishInput extends FlowerGift {
  vibe: VibeId;
  language: Locale;
  occasion?: Occasion;
  recipientName: string;
  senderName?: string;
  message: string;
  photoUrls: string[];
  videoUrl?: string | null;
  coverUrl?: string | null;
  musicId?: string | null;
  musicUrl?: string | null;
}

/** Server-only record — never send to a client. */
export interface WishRecord extends Wish {
  id: string;
  manageTokenHash: string;
  ipHash: string | null;
}
