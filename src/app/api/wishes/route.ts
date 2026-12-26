import { HOUR_MS, getPublishLimitPerHour } from "@/lib/rate-limit";
import { getClientIp, hashIp } from "@/lib/request";
import { StoreUnconfiguredError, getWishStore } from "@/lib/store/index";
import { SlugCollisionError } from "@/lib/store/types";
import { hashToken, newManageToken, newSlug } from "@/lib/tokens";
import {
  WishInputError,
  normalizeWishInput,
  type NormalizedWishInput,
} from "@/lib/validation";
import type { WishRecord } from "@/lib/types";

export const runtime = "nodejs";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function jsonError(status: number, code: string): Response {
  return Response.json(
    { error: code },
    { status, headers: NO_STORE_HEADERS },
  );
}

export async function POST(request: Request): Promise<Response> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError(400, "invalid_input");
    }

    const ipHash = hashIp(getClientIp(request));
    const store = getWishStore();

    // Persistent publish limit: count this IP hash's wishes in the last hour.
    const since = new Date(Date.now() - HOUR_MS);
    const recentCount = await store.countWishesByIpSince(ipHash, since);
    if (recentCount >= getPublishLimitPerHour()) {
      return jsonError(429, "rate_limited");
    }

    let normalized: NormalizedWishInput;
    try {
      normalized = normalizeWishInput(body);
    } catch (error) {
      if (error instanceof WishInputError) {
        return jsonError(400, error.code);
      }
      throw error;
    }

    // Raw manage token is returned once below; only its sha256 hash is stored.
    const manageToken = newManageToken();
    const manageTokenHash = hashToken(manageToken);
    // Only normalized fields + server-managed fields: never songUrl/friendsWishes.
    const wishData = { ...normalized, manageTokenHash, ipHash };

    let created: WishRecord;
    try {
      created = await store.createWish({ ...wishData, slug: newSlug() });
    } catch (error) {
      if (!(error instanceof SlugCollisionError)) throw error;
      created = await store.createWish({ ...wishData, slug: newSlug() });
    }

    return Response.json(
      { slug: created.slug, manageToken },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    if (error instanceof StoreUnconfiguredError) {
      return jsonError(503, "store_unconfigured");
    }
    console.error(
      "POST /api/wishes failed:",
      error instanceof Error ? error.message : String(error),
    );
    return jsonError(500, "server_error");
  }
}
