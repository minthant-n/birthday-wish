import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  LOCAL_MEDIA_URL_PATTERN,
  UploadValidationError,
  extensionForContentType,
  isValidUploadName,
  validateUpload,
} from "../media";
import { sanitizeBooth } from "../booth/settings";
import { normalizeOccasion } from "../occasions";
import type { WishRecord } from "../types";
import {
  SlugCollisionError,
  type CreateWishData,
  type UpdateWishData,
  type UploadSigner,
  type UploadTarget,
  type WishStore,
} from "./types";

const SAFE_SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

/**
 * Local data directory: `WISH_DATA_DIR` or `process.cwd()/.data`. Read at call
 * time so tests/dev can point it at a temp directory.
 */
export function getLocalDataDir(): string {
  const configured = process.env.WISH_DATA_DIR?.trim();
  return configured ? path.resolve(configured) : path.join(process.cwd(), ".data");
}

/** `.data/uploads` — target directory for `PUT /api/uploads/local/[name]`. */
export function getLocalUploadsDir(): string {
  return path.join(getLocalDataDir(), "uploads");
}

function getWishesDir(): string {
  return path.join(getLocalDataDir(), "wishes");
}

function getUploadsDir(): string {
  return getLocalUploadsDir();
}

function errorCode(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

function serializeRecord(record: WishRecord): string {
  return `${JSON.stringify(record, null, 2)}\n`;
}

async function readRecordFile(filePath: string): Promise<WishRecord | null> {
  let raw: string;
  try {
    raw = await readFile(filePath, "utf8");
  } catch (error) {
    if (errorCode(error) === "ENOENT") return null;
    throw error;
  }
  const record = JSON.parse(raw) as WishRecord;
  return {
    ...record,
    occasion: normalizeOccasion(record.occasion),
    booth: sanitizeBooth(record.booth),
  };
}

async function listRecords(): Promise<WishRecord[]> {
  const wishesDir = getWishesDir();
  let entries: string[];
  try {
    entries = await readdir(wishesDir);
  } catch (error) {
    if (errorCode(error) === "ENOENT") return [];
    throw error;
  }
  const files = entries.filter((name) => name.endsWith(".json")).sort();
  const records: WishRecord[] = [];
  for (const file of files) {
    const record = await readRecordFile(path.join(wishesDir, file));
    if (record) records.push(record);
  }
  return records;
}

function buildRecord(data: CreateWishData, now: string): WishRecord {
  const record: WishRecord = {
    id: randomUUID(),
    slug: data.slug,
    vibe: data.vibe,
    language: data.language,
    occasion: normalizeOccasion(data.occasion),
    recipientName: data.recipientName,
    senderName: data.senderName,
    messageParagraphs: [...data.messageParagraphs],
    photos: data.photos.map((photo) => ({ ...photo })),
    videoUrl: data.videoUrl,
    coverUrl: data.coverUrl,
    musicId: data.musicId,
    featuredFlower: data.featuredFlower ?? null,
    flowerNote: data.flowerNote ?? "",
    booth: sanitizeBooth(data.booth),
    musicUrl: data.musicUrl ?? null,
    songUrl: data.songUrl ?? null,
    createdAt: now,
    updatedAt: now,
    manageTokenHash: data.manageTokenHash,
    ipHash: data.ipHash,
  };
  if (data.friendsWishes != null) {
    record.friendsWishes = data.friendsWishes.map((wish) => ({ ...wish }));
  }
  return record;
}

/**
 * Filesystem adapter: `<dataDir>/wishes/<slug>.json` holds one `WishRecord`
 * per file (dataDir = `WISH_DATA_DIR` or `process.cwd()/.data`).
 */
export function createLocalStore(): WishStore {
  return {
    async createWish(data: CreateWishData): Promise<WishRecord> {
      if (!SAFE_SLUG_PATTERN.test(data.slug)) {
        throw new Error("invalid slug");
      }
      const wishesDir = getWishesDir();
      await mkdir(wishesDir, { recursive: true });
      const record = buildRecord(data, new Date().toISOString());
      const filePath = path.join(wishesDir, `${data.slug}.json`);
      try {
        await writeFile(filePath, serializeRecord(record), {
          encoding: "utf8",
          flag: "wx",
        });
      } catch (error) {
        if (errorCode(error) === "EEXIST") {
          throw new SlugCollisionError(data.slug);
        }
        throw error;
      }
      return record;
    },

    async getWishBySlug(slug: string): Promise<WishRecord | null> {
      if (!SAFE_SLUG_PATTERN.test(slug)) return null;
      return readRecordFile(path.join(getWishesDir(), `${slug}.json`));
    },

    async getWishByManageTokenHash(hash: string): Promise<WishRecord | null> {
      if (!hash) return null;
      const records = await listRecords();
      return records.find((record) => record.manageTokenHash === hash) ?? null;
    },

    async updateWish(
      slug: string,
      data: UpdateWishData,
    ): Promise<WishRecord | null> {
      if (!SAFE_SLUG_PATTERN.test(slug)) return null;
      const filePath = path.join(getWishesDir(), `${slug}.json`);
      const existing = await readRecordFile(filePath);
      if (!existing) return null;

      // Spread first: keeps id, slug, manageTokenHash, ipHash, createdAt,
      // songUrl and friendsWishes from the stored record. data.songUrl and
      // data.friendsWishes are deliberately ignored.
      const updated: WishRecord = {
        ...existing,
        vibe: data.vibe,
        language: data.language,
        occasion: normalizeOccasion(data.occasion),
        recipientName: data.recipientName,
        senderName: data.senderName,
        messageParagraphs: [...data.messageParagraphs],
        photos: data.photos.map((photo) => ({ ...photo })),
        videoUrl: data.videoUrl,
        coverUrl: data.coverUrl,
        musicId: data.musicId,
        featuredFlower: data.featuredFlower ?? null,
        flowerNote: data.flowerNote ?? "",
        booth: sanitizeBooth(data.booth),
        musicUrl: data.musicUrl ?? null,
        updatedAt: new Date().toISOString(),
      };

      await writeFile(filePath, serializeRecord(updated), "utf8");
      return updated;
    },

    async deleteWish(slug: string): Promise<boolean> {
      if (!SAFE_SLUG_PATTERN.test(slug)) return false;
      try {
        await rm(path.join(getWishesDir(), `${slug}.json`));
        return true;
      } catch (error) {
        if (errorCode(error) === "ENOENT") return false;
        throw error;
      }
    },

    async countWishesByIpSince(ipHash: string, since: Date): Promise<number> {
      if (!ipHash) return 0;
      const sinceMs = since.getTime();
      const records = await listRecords();
      return records.filter(
        (record) =>
          record.ipHash === ipHash &&
          new Date(record.createdAt).getTime() >= sinceMs,
      ).length;
    },
  };
}

/**
 * Local fallback upload signer: returns `/api/uploads/local/<uuid>-<kind>.<ext>`
 * and `/api/media/<uuid>-<kind>.<ext>`; no network calls.
 */
export function createLocalUploadSigner(): UploadSigner {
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
      const name = `${randomUUID()}-${kind}.${extension}`;
      return {
        mode: "local",
        uploadUrl: `/api/uploads/local/${name}`,
        publicUrl: `/api/media/${name}`,
      };
    },

    async deleteByUrls(urls: string[]): Promise<void> {
      const uploadsDir = getUploadsDir();
      for (const url of urls) {
        const match = LOCAL_MEDIA_URL_PATTERN.exec(url);
        if (!match) continue;
        const name = match[1];
        if (!isValidUploadName(name)) continue;
        try {
          await rm(path.join(uploadsDir, name), { force: true });
        } catch {
          // Best-effort cleanup: a failed removal must never fail a wish delete.
        }
      }
    },
  };
}
