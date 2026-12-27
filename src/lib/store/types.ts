import { WISH_MEDIA_BUCKET, type UploadKind } from "../media";
import type {
  BoothSettings,
  FlowerGift,
  FriendWish,
  Locale,
  Occasion,
  VibeId,
  WishPhoto,
  WishRecord,
} from "../types";

export { WISH_MEDIA_BUCKET };

export interface CreateWishData extends FlowerGift {
  booth?: BoothSettings | null;
  slug: string;
  vibe: VibeId;
  language: Locale;
  /** Omitted/legacy callers default to birthday. */
  occasion?: Occasion;
  recipientName: string;
  senderName: string;
  messageParagraphs: string[];
  photos: WishPhoto[];
  videoUrl: string | null;
  coverUrl: string | null;
  musicId: string | null;
  musicUrl?: string | null;
  songUrl?: string | null;
  friendsWishes?: FriendWish[] | null;
  manageTokenHash: string;
  ipHash: string | null;
}

export type UpdateWishData = Omit<
  CreateWishData,
  "slug" | "manageTokenHash" | "ipHash"
>;

export interface WishStore {
  createWish(data: CreateWishData): Promise<WishRecord>;
  getWishBySlug(slug: string): Promise<WishRecord | null>;
  getWishByManageTokenHash(hash: string): Promise<WishRecord | null>;
  /** Returns null when slug does not exist. Preserves slug, createdAt, songUrl, friendsWishes. */
  updateWish(slug: string, data: UpdateWishData): Promise<WishRecord | null>;
  deleteWish(slug: string): Promise<boolean>;
  countWishesByIpSince(ipHash: string, since: Date): Promise<number>;
}

export interface SupabaseUploadTarget {
  mode: "supabase";
  bucket: string;
  path: string;
  uploadToken: string;
  publicUrl: string;
}

export interface LocalUploadTarget {
  mode: "local";
  uploadUrl: string;
  publicUrl: string;
}

export type UploadTarget = SupabaseUploadTarget | LocalUploadTarget;

export interface UploadSigner {
  createUploadTarget(input: {
    kind: UploadKind;
    contentType: string;
    size: number;
  }): Promise<UploadTarget>;
  /** Best-effort removal of media owned by a wish. Ignores foreign/seed URLs. */
  deleteByUrls(urls: string[]): Promise<void>;
}

/** Thrown by `createWish` when the slug is already taken (Postgres 23505 / existing local file). */
export class SlugCollisionError extends Error {
  readonly code = "slug_collision";

  constructor(slug: string) {
    super(`slug already exists: ${slug}`);
    this.name = "SlugCollisionError";
  }
}
