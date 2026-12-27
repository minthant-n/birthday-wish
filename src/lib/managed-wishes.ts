/** Local list of wishes created on this device (written by WishForm). */
export const MANAGED_WISHES_KEY = "wishbooth:managed";

/** Same public slug shape the server accepts in src/lib/wishes.ts. */
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{4,18}[a-z0-9]$/;

export interface ManagedWishEntry {
  slug: string;
  manageToken: string;
  createdAt: string;
}

export type ManagedWishesRead =
  | { status: "ok"; entries: ManagedWishEntry[] }
  | { status: "invalid" }
  | { status: "unavailable" };

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

// Accessing window.localStorage itself can throw when storage is blocked.
export const browserStorage: StorageLike = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

function toEntry(value: unknown): ManagedWishEntry | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.slug !== "string" ||
    !SLUG_PATTERN.test(candidate.slug) ||
    typeof candidate.manageToken !== "string" ||
    !/^[A-Za-z0-9_-]{32}$/.test(candidate.manageToken)
  ) {
    return null;
  }
  return {
    slug: candidate.slug,
    manageToken: candidate.manageToken,
    createdAt:
      typeof candidate.createdAt === "string" ? candidate.createdAt : "",
  };
}

function timestamp(value: string): number {
  const time = Date.parse(value);
  return Number.isFinite(time) ? time : 0;
}

/**
 * Parses untrusted storage JSON into valid entries, newest first.
 * Returns null when the raw value is not a readable entry list.
 */
export function parseManagedWishes(
  raw: string | null,
): ManagedWishEntry[] | null {
  if (raw === null) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(parsed)) return null;
  if (parsed.length === 0) return [];
  const seen = new Set<string>();
  const entries: ManagedWishEntry[] = [];
  for (const item of parsed) {
    const entry = toEntry(item);
    if (!entry || seen.has(entry.manageToken)) continue;
    seen.add(entry.manageToken);
    entries.push(entry);
  }
  if (entries.length === 0) return null;
  return entries.sort(
    (a, b) => timestamp(b.createdAt) - timestamp(a.createdAt),
  );
}

export function readManagedWishes(storage: StorageLike): ManagedWishesRead {
  let raw: string | null;
  try {
    raw = storage.getItem(MANAGED_WISHES_KEY);
  } catch {
    return { status: "unavailable" };
  }
  const entries = parseManagedWishes(raw);
  return entries ? { status: "ok", entries } : { status: "invalid" };
}

/** Removes one entry by manage token while preserving every other stored item. */
export function removeManagedWish(
  storage: StorageLike,
  manageToken: string,
): boolean {
  try {
    const raw = storage.getItem(MANAGED_WISHES_KEY);
    if (raw === null) return true;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return false;
    }
    if (!Array.isArray(parsed)) return false;
    const remaining = parsed.filter((item) => {
      if (!item || typeof item !== "object") return true;
      return (item as { manageToken?: unknown }).manageToken !== manageToken;
    });
    storage.setItem(MANAGED_WISHES_KEY, JSON.stringify(remaining));
    return true;
  } catch {
    return false;
  }
}

/** Public wish path only; the manage token never belongs in a shared link. */
export function publicWishPath(slug: string): string {
  return `/w/${encodeURIComponent(slug)}`;
}

export function publicWishUrl(slug: string, origin: string): string {
  return `${origin.replace(/\/+$/, "")}${publicWishPath(slug)}`;
}
