import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { isValidUploadName, maxBytesForUploadName } from "@/lib/media";
import { getLocalUploadsDir } from "@/lib/store/local";
import { isLocalStoreAllowed, isSupabaseConfigured } from "@/lib/store/index";

export const runtime = "nodejs";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

interface RouteContext {
  params: Promise<{ name: string }>;
}

function jsonError(status: number, code: string): Response {
  return Response.json(
    { error: code },
    { status, headers: NO_STORE_HEADERS },
  );
}

/** Local upload sink + media server exist only in local-store mode. */
function isLocalUploadMode(): boolean {
  return !isSupabaseConfigured() && isLocalStoreAllowed();
}

/**
 * Reads the raw request body, returning `null` as soon as the body exceeds
 * `maxBytes` (a declared Content-Length over the cap short-circuits too).
 */
async function readBodyWithinLimit(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array | null> {
  const declared = request.headers.get("content-length");
  if (declared !== null) {
    const declaredBytes = Number(declared);
    if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) return null;
  }

  if (!request.body) return new Uint8Array(0);

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function PUT(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    if (!isLocalUploadMode()) return jsonError(404, "not_found");

    const { name } = await params;
    if (!isValidUploadName(name)) return jsonError(404, "not_found");

    const maxBytes = maxBytesForUploadName(name);
    if (maxBytes === null) return jsonError(404, "not_found");

    const bytes = await readBodyWithinLimit(request, maxBytes);
    if (bytes === null) return jsonError(413, "file_too_large");

    const uploadsDir = getLocalUploadsDir();
    await mkdir(uploadsDir, { recursive: true });
    // `name` passed `isValidUploadName` (strict `[a-z0-9-]+.<ext>` regex: no
    // path separators, no `..`), so the joined path stays inside uploadsDir.
    await writeFile(path.join(uploadsDir, name), bytes);

    return Response.json(
      { url: `/api/media/${name}` },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (error) {
    console.error(
      "PUT /api/uploads/local/[name] failed:",
      error instanceof Error ? error.message : String(error),
    );
    return jsonError(500, "server_error");
  }
}
