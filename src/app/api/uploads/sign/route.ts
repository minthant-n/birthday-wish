import {
  UploadValidationError,
  validateUpload,
  type UploadKind,
  type UploadValidationErrorCode,
} from "@/lib/media";
import { uploadSignLimiter } from "@/lib/rate-limit";
import { getClientIp, hashIp } from "@/lib/request";
import { StoreUnconfiguredError, getUploadSigner } from "@/lib/store/index";

export const runtime = "nodejs";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

const UPLOAD_ERROR_STATUS: Record<UploadValidationErrorCode, number> = {
  invalid_upload: 400,
  unsupported_type: 415,
  file_too_large: 413,
};

interface SignUploadBody {
  kind: UploadKind;
  contentType: string;
  size: number;
}

function jsonError(status: number, code: string): Response {
  return Response.json(
    { error: code },
    { status, headers: NO_STORE_HEADERS },
  );
}

function parseSignBody(value: unknown): SignUploadBody | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const { kind, contentType, size } = record;
  if (kind !== "photo" && kind !== "video" && kind !== "audio") return null;
  if (typeof contentType !== "string" || typeof size !== "number") return null;
  return { kind, contentType, size };
}

export async function POST(request: Request): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError(400, "invalid_upload");
  }

  const body = parseSignBody(rawBody);
  if (!body) return jsonError(400, "invalid_upload");

  try {
    // Validate metadata before consuming rate-limit quota or touching the signer.
    const normalizedType = validateUpload(
      body.kind,
      body.contentType,
      body.size,
    );

    const ipHash = hashIp(getClientIp(request));
    if (!uploadSignLimiter.allow(ipHash)) {
      return jsonError(429, "rate_limited");
    }

    const target = await getUploadSigner().createUploadTarget({
      kind: body.kind,
      contentType: normalizedType,
      size: body.size,
    });

    return Response.json(target, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    if (error instanceof UploadValidationError) {
      return jsonError(UPLOAD_ERROR_STATUS[error.code], error.code);
    }
    if (error instanceof StoreUnconfiguredError) {
      return jsonError(503, "store_unconfigured");
    }
    console.error(
      "POST /api/uploads/sign failed:",
      error instanceof Error ? error.message : String(error),
    );
    return jsonError(500, "server_error");
  }
}
