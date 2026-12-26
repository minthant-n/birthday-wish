import "server-only";

import { createLocalStore, createLocalUploadSigner } from "./local";
import {
  createSupabaseStore,
  createSupabaseUploadSigner,
} from "./supabase";
import type { UploadSigner, WishStore } from "./types";

/** Server-only record — never send to a client. */
export class StoreUnconfiguredError extends Error {
  readonly code = "store_unconfigured";

  constructor(message = "Wish store is not configured") {
    super(message);
    this.name = "StoreUnconfiguredError";
  }
}

/** Anything env-like (process.env, a plain object in tests). */
export type EnvRecord = Record<string, string | undefined>;

/** Supabase mode when both the project URL and the service role key are set. */
export function isSupabaseConfigured(env: EnvRecord = process.env): boolean {
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

/** Local fallback is allowed outside production, or with `ALLOW_LOCAL_STORE=true`. */
export function isLocalStoreAllowed(env: EnvRecord = process.env): boolean {
  return env.NODE_ENV !== "production" || env.ALLOW_LOCAL_STORE === "true";
}

interface SupabaseAdapters {
  cacheKey: string;
  store: WishStore;
  signer: UploadSigner;
}

let cachedSupabase: SupabaseAdapters | null = null;

function getSupabaseAdapters(env: EnvRecord): SupabaseAdapters {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  const cacheKey = `${url}\u0000${serviceRoleKey}`;
  if (cachedSupabase && cachedSupabase.cacheKey === cacheKey) {
    return cachedSupabase;
  }
  const config = { url, serviceRoleKey };
  cachedSupabase = {
    cacheKey,
    store: createSupabaseStore(config),
    signer: createSupabaseUploadSigner(config),
  };
  return cachedSupabase;
}

/**
 * Env-based adapter selection. Throws `StoreUnconfiguredError` in production
 * without Supabase env unless `ALLOW_LOCAL_STORE === "true"`.
 */
export function getWishStore(env: EnvRecord = process.env): WishStore {
  if (isSupabaseConfigured(env)) return getSupabaseAdapters(env).store;
  if (isLocalStoreAllowed(env)) return createLocalStore();
  throw new StoreUnconfiguredError();
}

export function getUploadSigner(env: EnvRecord = process.env): UploadSigner {
  if (isSupabaseConfigured(env)) return getSupabaseAdapters(env).signer;
  if (isLocalStoreAllowed(env)) return createLocalUploadSigner();
  throw new StoreUnconfiguredError();
}
