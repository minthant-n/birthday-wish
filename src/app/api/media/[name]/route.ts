import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { contentTypeForUploadName, isValidUploadName } from "@/lib/media";
import { getLocalUploadsDir } from "@/lib/store/local";
import { isLocalStoreAllowed, isSupabaseConfigured } from "@/lib/store/index";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };
const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

interface RouteContext {
  params: Promise<{ name: string }>;
}

function jsonError(
  status: number,
  code: string,
  extraHeaders?: Record<string, string>,
): Response {
  return Response.json(
    { error: code },
    { status, headers: { ...NO_STORE_HEADERS, ...extraHeaders } },
  );
}

/** Local upload sink + media server exist only in local-store mode. */
function isLocalUploadMode(): boolean {
  return !isSupabaseConfigured() && isLocalStoreAllowed();
}

function isMissingFileError(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }
  const code = (error as { code?: unknown }).code;
  return code === "ENOENT" || code === "ENOTDIR";
}

type ParsedRange =
  | { kind: "none" }
  | { kind: "unsatisfiable" }
  | { kind: "range"; start: number; end: number };

/**
 * Parses a single `Range: bytes=...` header against a file of `total` bytes.
 * Malformed or multi-range headers are ignored (full 200 response); a
 * syntactically valid range with no overlap with the file is unsatisfiable.
 */
function parseRangeHeader(header: string | null, total: number): ParsedRange {
  if (header === null) return { kind: "none" };
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match) return { kind: "none" };
  const startText = match[1];
  const endText = match[2];
  if (startText === "" && endText === "") return { kind: "none" };

  if (startText === "") {
    // Suffix range `bytes=-N`: the last N bytes of the file.
    const suffixLength = Number(endText);
    if (total === 0 || suffixLength <= 0) return { kind: "unsatisfiable" };
    return { kind: "range", start: Math.max(total - suffixLength, 0), end: total - 1 };
  }

  const start = Number(startText);
  const requestedEnd = endText === "" ? total - 1 : Number(endText);
  if (total === 0 || start >= total || start > requestedEnd) {
    return { kind: "unsatisfiable" };
  }
  return { kind: "range", start, end: Math.min(requestedEnd, total - 1) };
}

export async function GET(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    if (!isLocalUploadMode()) return jsonError(404, "not_found");

    const { name } = await params;
    if (!isValidUploadName(name)) return jsonError(404, "not_found");
    const contentType = contentTypeForUploadName(name);
    if (!contentType) return jsonError(404, "not_found");

    // `name` passed the strict upload-name regex (no separators, no `..`), so
    // the joined path can never escape the uploads directory.
    const filePath = path.join(getLocalUploadsDir(), name);
    let total: number;
    try {
      const fileStats = await stat(filePath);
      if (!fileStats.isFile()) return jsonError(404, "not_found");
      total = fileStats.size;
    } catch (error) {
      if (isMissingFileError(error)) return jsonError(404, "not_found");
      throw error;
    }

    const range = parseRangeHeader(request.headers.get("range"), total);
    if (range.kind === "unsatisfiable") {
      return jsonError(416, "range_not_satisfiable", {
        "Content-Range": `bytes */${total}`,
        "Accept-Ranges": "bytes",
      });
    }

    const bytes = await readFile(filePath);
    const commonHeaders: Record<string, string> = {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Cache-Control": IMMUTABLE_CACHE_CONTROL,
    };

    if (range.kind === "range") {
      const body = bytes.subarray(range.start, range.end + 1);
      return new Response(new Uint8Array(body), {
        status: 206,
        headers: {
          ...commonHeaders,
          "Content-Length": String(body.byteLength),
          "Content-Range": `bytes ${range.start}-${range.end}/${total}`,
        },
      });
    }

    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        ...commonHeaders,
        "Content-Length": String(bytes.byteLength),
      },
    });
  } catch (error) {
    console.error(
      "GET /api/media/[name] failed:",
      error instanceof Error ? error.message : String(error),
    );
    return jsonError(500, "server_error");
  }
}
