export type VibeId = "romantic" | "bestie";
export type Locale = "en" | "my";
export type Occasion =
  | "birthday"
  | "anniversary"
  | "valentine"
  | "graduation"
  | "friendship"
  | "just-because";
export const FEATURED_FLOWERS = ["rose", "tulip", "lily"] as const;
export type FeaturedFlower = typeof FEATURED_FLOWERS[number];

export const BOOTH_STYLES = ["classic", "polaroid", "scrapbook", "minimal"] as const;
export type BoothStyle = typeof BOOTH_STYLES[number];
export const BOOTH_PAPERS = ["cream", "rose", "sage"] as const;
export type BoothPaper = typeof BOOTH_PAPERS[number];
export const BOOTH_EXPERIENCES = ["vintage", "polaroid", "scrapbook"] as const;
export type BoothExperience = typeof BOOTH_EXPERIENCES[number];

/** Focus is a normalized 0..1 crop position per photo in display order. */
export type BoothFocus = [number, number, number];

export interface BoothSettings {
  style: BoothStyle;
  paper: BoothPaper;
  caption: string;
  focus: BoothFocus;
  /** Optional recipient experience; old booth records without it render as vintage. */
  experience?: BoothExperience;
}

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
  /** Vintage three-photo booth settings; absent/null renders the waterfall. */
  booth?: BoothSettings | null;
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
  booth?: BoothSettings | null;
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
