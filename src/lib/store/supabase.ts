import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import {
  WISH_MEDIA_BUCKET,
  UploadValidationError,
  extensionForContentType,
  supabaseMediaPathFromUrl,
  validateUpload,
} from "../media";
import { sanitizeBooth } from "../booth/settings";
import { normalizeOccasion } from "../occasions";
import type {
  BoothSettings,
  FeaturedFlower,
  FriendWish,
  Locale,
  Occasion,
  VibeId,
  WishPhoto,
  WishRecord,
} from "../types";
import {
  SlugCollisionError,
  type CreateWishData,
  type UpdateWishData,
  type UploadSigner,
  type UploadTarget,
  type WishStore,
} from "./types";

const WISHES_TABLE = "wishes";
const UNIQUE_VIOLATION = "23505";

export interface SupabaseAdapterConfig {
  url: string;
  serviceRoleKey: string;
}

/** snake_case shape of a `public.wishes` row (see supabase/migrations/0001_init.sql). */
interface WishRow {
  id: string;
  slug: string;
  vibe: VibeId;
  language: Locale;
  occasion?: Occasion | null;
  recipient_name: string;
  sender_name: string;
  message_paragraphs: string[];
  photos: WishPhoto[];
  video_url: string | null;
  cover_url: string | null;
  music_id: string | null;
  music_url: string | null;
  featured_flower: FeaturedFlower | null;
  flower_note: string;
  booth?: BoothSettings | null;
  song_url: string | null;
  friends_wishes: FriendWish[] | null;
  manage_token_hash: string;
  ip_hash: string | null;
  created_at: string;
  updated_at: string;
}

function resolveConfig(
  config?: Partial<SupabaseAdapterConfig>,
): SupabaseAdapterConfig {
  const url = (config?.url ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const serviceRoleKey = (
    config?.serviceRoleKey ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    ""
  ).trim();
  if (!url || !serviceRoleKey) {
    throw new Error("supabase_not_configured");
  }
  return { url, serviceRoleKey };
}

/** Service-role client; server-only (never import from a client component). */
export function createSupabaseClient(
  config?: Partial<SupabaseAdapterConfig>,
): SupabaseClient {
  const { url, serviceRoleKey } = resolveConfig(config);
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
  });
}

function rowToRecord(row: WishRow): WishRecord {
  const record: WishRecord = {
    id: row.id,
    slug: row.slug,
    vibe: row.vibe,
    language: row.language,
    occasion: normalizeOccasion(row.occasion),
    recipientName: row.recipient_name,
    senderName: row.sender_name ?? "",
    messageParagraphs: row.message_paragraphs ?? [],
    photos: row.photos ?? [],
    videoUrl: row.video_url,
    coverUrl: row.cover_url,
    musicId: row.music_id,
    featuredFlower: row.featured_flower ?? null,
    flowerNote: row.flower_note ?? "",
    booth: sanitizeBooth(row.booth),
    musicUrl: row.music_url ?? null,
    songUrl: row.song_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    manageTokenHash: row.manage_token_hash,
    ipHash: row.ip_hash,
  };
  if (row.friends_wishes) {
    record.friendsWishes = row.friends_wishes;
  }
  return record;
}

function createDataToRow(data: CreateWishData) {
  return {
    slug: data.slug,
    vibe: data.vibe,
    language: data.language,
    occasion: normalizeOccasion(data.occasion),
    recipient_name: data.recipientName,
    sender_name: data.senderName,
    message_paragraphs: data.messageParagraphs,
    photos: data.photos,
    video_url: data.videoUrl,
    cover_url: data.coverUrl,
    music_id: data.musicId,
    featured_flower: data.featuredFlower ?? null,
    flower_note: data.flowerNote ?? "",
    booth: sanitizeBooth(data.booth),
    music_url: data.musicUrl ?? null,
    song_url: data.songUrl ?? null,
    friends_wishes: data.friendsWishes ?? null,
    manage_token_hash: data.manageTokenHash,
    ip_hash: data.ipHash,
  };
}

/**
 * Update payload: never touches slug, manage_token_hash, ip_hash, created_at,
 * song_url or friends_wishes, so the stored legacy fields are preserved.
 */
function updateDataToRow(data: UpdateWishData) {
  return {
    vibe: data.vibe,
    language: data.language,
    occasion: normalizeOccasion(data.occasion),
    recipient_name: data.recipientName,
    sender_name: data.senderName,
    message_paragraphs: data.messageParagraphs,
    photos: data.photos,
    video_url: data.videoUrl,
    cover_url: data.coverUrl,
    music_id: data.musicId,
    featured_flower: data.featuredFlower ?? null,
    flower_note: data.flowerNote ?? "",
    booth: sanitizeBooth(data.booth),
    music_url: data.musicUrl ?? null,
    updated_at: new Date().toISOString(),
  };
}

/** Supabase Postgres adapter for `public.wishes`. */
export function createSupabaseStore(
  config?: Partial<SupabaseAdapterConfig>,
  client?: SupabaseClient,
): WishStore {
  const supabase = client ?? createSupabaseClient(config);

  return {
    async createWish(data: CreateWishData): Promise<WishRecord> {
      const { data: row, error } = await supabase
        .from(WISHES_TABLE)
        .insert(createDataToRow(data))
        .select("*")
        .single();
      if (error) {
        if (error.code === UNIQUE_VIOLATION) {
          throw new SlugCollisionError(data.slug);
        }
        throw new Error(`supabase createWish failed: ${error.message}`);
      }
      return rowToRecord(row as WishRow);
    },

    async getWishBySlug(slug: string): Promise<WishRecord | null> {
      const { data: row, error } = await supabase
        .from(WISHES_TABLE)
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) {
        throw new Error(`supabase getWishBySlug failed: ${error.message}`);
      }
      return row ? rowToRecord(row as WishRow) : null;
    },

    async getWishByManageTokenHash(hash: string): Promise<WishRecord | null> {
      if (!hash) return null;
      const { data: row, error } = await supabase
        .from(WISHES_TABLE)
        .select("*")
        .eq("manage_token_hash", hash)
        .maybeSingle();
      if (error) {
        throw new Error(
          `supabase getWishByManageTokenHash failed: ${error.message}`,
        );
      }
      return row ? rowToRecord(row as WishRow) : null;
    },

    async updateWish(
      slug: string,
      data: UpdateWishData,
    ): Promise<WishRecord | null> {
      const { data: row, error } = await supabase
        .from(WISHES_TABLE)
        .update(updateDataToRow(data))
        .eq("slug", slug)
        .select("*")
        .maybeSingle();
      if (error) {
        throw new Error(`supabase updateWish failed: ${error.message}`);
      }
      return row ? rowToRecord(row as WishRow) : null;
    },

    async deleteWish(slug: string): Promise<boolean> {
      const { data: rows, error } = await supabase
        .from(WISHES_TABLE)
        .delete()
        .eq("slug", slug)
        .select("slug");
      if (error) {
        throw new Error(`supabase deleteWish failed: ${error.message}`);
      }
      return Array.isArray(rows) && rows.length > 0;
    },

    async countWishesByIpSince(ipHash: string, since: Date): Promise<number> {
      if (!ipHash) return 0;
      const { count, error } = await supabase
        .from(WISHES_TABLE)
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", since.toISOString());
      if (error) {
        throw new Error(
          `supabase countWishesByIpSince failed: ${error.message}`,
        );
      }
      return count ?? 0;
    },
  };
}

/**
 * Supabase Storage upload signer for the public `wish-media` bucket:
 * `photos/<uuid>.<ext>` or `videos/<uuid>.<ext>`.
 */
export function createSupabaseUploadSigner(
  config?: Partial<SupabaseAdapterConfig>,
  client?: SupabaseClient,
): UploadSigner {
  const resolved = resolveConfig(config);
  const supabase = client ?? createSupabaseClient(resolved);
  const bucket = supabase.storage.from(WISH_MEDIA_BUCKET);

  return {
    async createUploadTarget({ kind, contentType, size }): Promise<UploadTarget> {
      const normalized = validateUpload(kind, contentType, size);
      const extension = extensionForContentType(normalized);
      if (!extension) {
        throw new UploadValidationError(
          "unsupported_type",
          "unsupported content type",
        );
      }
      const folder = kind === "video" ? "videos" : kind === "audio" ? "audio" : "photos";
      const objectPath = `${folder}/${randomUUID()}.${extension}`;

      const { data: signed, error } = await bucket.createSignedUploadUrl(
        objectPath,
      );
      if (error || !signed) {
        throw new Error(
          `supabase createUploadTarget failed: ${error?.message ?? "no signed upload data"}`,
        );
      }

      // Map the SDK's signed-upload token into the client contract's `uploadToken`.
      const signedPath = signed.path || objectPath;
      const { data: publicData } = bucket.getPublicUrl(signedPath);

      return {
        mode: "supabase",
        bucket: WISH_MEDIA_BUCKET,
        path: signedPath,
        uploadToken: signed.token,
        publicUrl: publicData.publicUrl,
      };
    },

    async deleteByUrls(urls: string[]): Promise<void> {
      const paths: string[] = [];
      for (const url of urls) {
        const storagePath = supabaseMediaPathFromUrl(url, resolved.url);
        if (storagePath && !paths.includes(storagePath)) {
          paths.push(storagePath);
        }
      }
      if (paths.length === 0) return;
      try {
        await bucket.remove(paths);
      } catch {
        // Best-effort cleanup: ignore storage failures.
      }
    },
  };
}
