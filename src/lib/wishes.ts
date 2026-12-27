import "server-only";

import { activeBooth } from "./booth/settings";
import { normalizeOccasion } from "./occasions";
import { getSeedWish } from "./seed";
import { StoreUnconfiguredError, getWishStore } from "./store/index";
import type { Wish, WishRecord } from "./types";

/**
 * Public slug shape: 6–20 chars, lowercase letters/digits and hyphens, starting
 * and ending with a letter or digit. Generated slugs are 12 alphanumeric chars;
 * hyphens are allowed so the seeded slug `myat-noe` passes the same check.
 */
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{4,18}[a-z0-9]$/;

/**
 * Convert a server-only `WishRecord` into the public `Wish` shape by dropping
 * `id`, `manageTokenHash` and `ipHash`.
 */
export function toPublicWish(record: WishRecord): Wish {
  const wish: Wish = {
    slug: record.slug,
    vibe: record.vibe,
    language: record.language,
    occasion: normalizeOccasion(record.occasion),
    recipientName: record.recipientName,
    senderName: record.senderName,
    messageParagraphs: record.messageParagraphs,
    photos: record.photos,
    videoUrl: record.videoUrl,
    coverUrl: record.coverUrl,
    musicId: record.musicId,
    featuredFlower: record.featuredFlower ?? null,
    flowerNote: record.flowerNote ?? "",
    booth: activeBooth({ photos: record.photos, booth: record.booth }),
    musicUrl: record.musicUrl ?? null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
  if (record.songUrl !== undefined) wish.songUrl = record.songUrl;
  if (record.friendsWishes !== undefined) wish.friendsWishes = record.friendsWishes;
  return wish;
}

/**
 * Resolve a public wish by slug: validate the slug → look it up in the store
 * (`StoreUnconfiguredError` counts as "not found") → fall back to the seed
 * wishes. Returns null when no wish matches.
 */
export async function getWishForSlug(slug: string): Promise<Wish | null> {
  if (!SLUG_PATTERN.test(slug)) return null;

  let record: WishRecord | null = null;
  try {
    record = await getWishStore().getWishBySlug(slug);
  } catch (error) {
    if (!(error instanceof StoreUnconfiguredError)) throw error;
  }
  if (record) return toPublicWish(record);

  return getSeedWish(slug);
}
