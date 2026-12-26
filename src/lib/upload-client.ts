"use client";

import { createClient } from "@supabase/supabase-js";
import type { UploadKind } from "./media";
import type { UploadTarget } from "./store/types";

/** Error carrying the API error code so the wizard can show a friendly message. */
export class UploadClientError extends Error {
  readonly code: string;
  readonly status?: number;

  constructor(code: string, message?: string, status?: number) {
    super(message ?? code);
    this.name = "UploadClientError";
    this.code = code;
    this.status = status;
  }
}

/** Reads `{ error: "<snake_case_code>" }` from an API response body. */
export function responseErrorCode(body: unknown): string | null {
  if (!body || typeof body !== "object" || !("error" in body)) return null;
  const value = (body as { error?: unknown }).error;
  return typeof value === "string" && value.length > 0 ? value : null;
}

async function errorFromResponse(
  response: Response,
  fallback: string,
): Promise<UploadClientError> {
  const body: unknown = await response.json().catch(() => null);
  const code = responseErrorCode(body) ?? fallback;
  return new UploadClientError(code, code, response.status);
}

/**
 * Requests an upload target, uploads the file to storage, and returns its
 * public media URL. Throws `UploadClientError` with a readable error code.
 */
export async function uploadMedia(file: File, kind: UploadKind): Promise<string> {
  let signResponse: Response;
  try {
    signResponse = await fetch("/api/uploads/sign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind,
        contentType: file.type,
        size: file.size,
      }),
    });
  } catch {
    throw new UploadClientError("errorNetwork");
  }
  if (!signResponse.ok) {
    throw await errorFromResponse(signResponse, "errorUploadFailed");
  }

  const target: unknown = await signResponse.json().catch(() => null);
  if (!target || typeof target !== "object" || !("mode" in target)) {
    throw new UploadClientError("errorInvalidUpload");
  }
  const parsed = target as UploadTarget;

  if (parsed.mode === "supabase") {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new UploadClientError("errorUploadUnconfigured");
    }
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false },
    });
    const { error } = await supabase.storage
      .from(parsed.bucket)
      .uploadToSignedUrl(parsed.path, parsed.uploadToken, file, {
        contentType: file.type,
      });
    if (error) {
      throw new UploadClientError("errorUploadFailed", error.message);
    }
    return parsed.publicUrl;
  }

  if (parsed.mode === "local") {
    let putResponse: Response;
    try {
      putResponse = await fetch(parsed.uploadUrl, {
        method: "PUT",
        headers: { "content-type": file.type },
        body: file,
      });
    } catch {
      throw new UploadClientError("errorNetwork");
    }
    if (!putResponse.ok) {
      throw await errorFromResponse(putResponse, "errorUploadFailed");
    }
    return parsed.publicUrl;
  }

  throw new UploadClientError("errorInvalidUpload");
}
