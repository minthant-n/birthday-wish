import { isAllowedMediaUrl } from "@/lib/media";
import {
  StoreUnconfiguredError,
  getUploadSigner,
  getWishStore,
} from "@/lib/store/index";
import { hashToken } from "@/lib/tokens";
import type { Wish, WishRecord } from "@/lib/types";
import {
  WishInputError,
  normalizeWishInput,
  type NormalizedWishInput,
} from "@/lib/validation";
import { toPublicWish } from "@/lib/wishes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

interface RouteContext {
  // Dynamic segment folder is `[token]`; `Record` is the same type as the
  // equivalent inline object type.
  params: Promise<Record<"token", string>>;
}

function jsonError(status: number, code: string): Response {
  return Response.json(
    { error: code },
    { status, headers: NO_STORE_HEADERS },
  );
}

function jsonWish(wish: Wish): Response {
  return Response.json({ wish }, { status: 200, headers: NO_STORE_HEADERS });
}

function handleRouteError(method: string, error: unknown): Response {
  if (error instanceof StoreUnconfiguredError) {
    return jsonError(503, "store_unconfigured");
  }
  console.error(
    `${method} /api/manage/[token] failed:`,
    error instanceof Error ? error.message : String(error),
  );
  return jsonError(500, "server_error");
}

/**
 * Media URLs owned by a wish: photo URLs, clip and cover, deduped. Seed
 * (`/seed/...`) and foreign URLs fail the allowed-media check and are skipped;
 * the upload signer also ignores anything it does not own.
 */
function collectOwnedMediaUrls(record: WishRecord): string[] {
  const candidates: Array<string | null> = [
    ...record.photos.map((photo) => photo.url),
    record.videoUrl,
    record.coverUrl,
    record.musicUrl ?? null,
  ];
  const urls: string[] = [];
  for (const candidate of candidates) {
    if (candidate === null || !isAllowedMediaUrl(candidate)) continue;
    if (!urls.includes(candidate)) urls.push(candidate);
  }
  return urls;
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const manageToken = (await params).token;
    const store = getWishStore();
    const record = await store.getWishByManageTokenHash(hashToken(manageToken));
    if (!record) return jsonError(404, "not_found");
    return jsonWish(toPublicWish(record));
  } catch (error) {
    return handleRouteError("GET", error);
  }
}

export async function PUT(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const manageToken = (await params).token;
    const store = getWishStore();
    const record = await store.getWishByManageTokenHash(hashToken(manageToken));
    if (!record) return jsonError(404, "not_found");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError(400, "invalid_input");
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

    // The adapter preserves slug, createdAt, songUrl, friendsWishes,
    // manageTokenHash and ipHash from the stored record.
    const updated = await store.updateWish(record.slug, { ...normalized });
    if (!updated) return jsonError(404, "not_found");
    return jsonWish(toPublicWish(updated));
  } catch (error) {
    return handleRouteError("PUT", error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const manageToken = (await params).token;
    const store = getWishStore();
    const record = await store.getWishByManageTokenHash(hashToken(manageToken));
    if (!record) return jsonError(404, "not_found");

    const mediaUrls = collectOwnedMediaUrls(record);
    const deleted = await store.deleteWish(record.slug);
    if (!deleted) return jsonError(404, "not_found");

    // Best-effort media cleanup: a failed removal never fails the delete.
    try {
      await getUploadSigner().deleteByUrls(mediaUrls);
    } catch (cleanupError) {
      console.error(
        "DELETE /api/manage/[token] media cleanup failed:",
        cleanupError instanceof Error
          ? cleanupError.message
          : String(cleanupError),
      );
    }

    return new Response(null, { status: 204, headers: NO_STORE_HEADERS });
  } catch (error) {
    return handleRouteError("DELETE", error);
  }
}
