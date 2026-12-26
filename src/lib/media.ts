export const MIN_PHOTOS = 2;
export const MAX_PHOTOS = 6;
export const PHOTO_MAX_EDGE = 1600;
export const PHOTO_TARGET_BYTES = 500_000;
export const PHOTO_MAX_BYTES = 1_500_000;
export const VIDEO_MAX_BYTES = 20 * 1024 * 1024;
export const VIDEO_MAX_SECONDS = 15;
export const AUDIO_MAX_BYTES = 5 * 1024 * 1024;
export const AUDIO_MAX_SECONDS = 30;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"] as const;
export const AUDIO_TYPES = [
  "audio/mpeg",
  "audio/mp4",
  "audio/wav",
  "audio/ogg",
] as const;

export const WISH_MEDIA_BUCKET = "wish-media";
export const SUPABASE_STORAGE_PUBLIC_SEGMENT = `/storage/v1/object/public/${WISH_MEDIA_BUCKET}/`;

export type PhotoContentType = (typeof PHOTO_TYPES)[number];
export type VideoContentType = (typeof VIDEO_TYPES)[number];
export type AudioContentType = (typeof AUDIO_TYPES)[number];
export type MediaContentType = PhotoContentType | VideoContentType | AudioContentType;
export type UploadKind = "photo" | "video" | "audio";

const MEDIA_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "mp4",
  "webm",
  "mov",
  "mp3",
  "m4a",
  "wav",
  "ogg",
] as const;

/** Local uploads are named `<uuid>-photo.<ext>` / `<uuid>-video.<ext>` / `<uuid>-audio.<ext>`. */
export const UPLOAD_NAME_PATTERN = new RegExp(
  `^[a-z0-9-]+\\.(?:${MEDIA_EXTENSIONS.join("|")})$`,
);
export const LOCAL_MEDIA_URL_PATTERN = new RegExp(
  `^/api/media/([a-z0-9-]+\\.(?:${MEDIA_EXTENSIONS.join("|")}))$`,
);

const CONTENT_TYPE_TO_EXTENSION: Record<MediaContentType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/wav": "wav",
  "audio/ogg": "ogg",
};

const EXTENSION_TO_CONTENT_TYPE: Record<string, MediaContentType> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  wav: "audio/wav",
  ogg: "audio/ogg",
};

/** Common browser/OS aliases for the canonical audio types above. */
const CONTENT_TYPE_ALIASES: Record<string, string> = {
  "audio/x-m4a": "audio/mp4",
  "audio/m4a": "audio/mp4",
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/vnd.wave": "audio/wav",
  "audio/mp3": "audio/mpeg",
  "audio/x-mp3": "audio/mpeg",
  "audio/x-ogg": "audio/ogg",
};

export type UploadValidationErrorCode =
  | "invalid_upload"
  | "unsupported_type"
  | "file_too_large";

export class UploadValidationError extends Error {
  readonly code: UploadValidationErrorCode;

  constructor(code: UploadValidationErrorCode, message?: string) {
    super(message ?? code);
    this.name = "UploadValidationError";
    this.code = code;
  }
}

/** Lowercase the MIME type, drop parameters and fold common audio aliases. */
export function normalizeContentType(contentType: string): string {
  const base = contentType.split(";")[0].trim().toLowerCase();
  return CONTENT_TYPE_ALIASES[base] ?? base;
}

export function extensionForContentType(contentType: string): string | null {
  const normalized = normalizeContentType(contentType);
  if (!isMediaContentType(normalized)) return null;
  return CONTENT_TYPE_TO_EXTENSION[normalized];
}

export function contentTypeForUploadName(name: string): MediaContentType | null {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return null;
  const extension = name.slice(dot + 1).toLowerCase();
  return EXTENSION_TO_CONTENT_TYPE[extension] ?? null;
}

export function kindFromUploadName(name: string): UploadKind | null {
  if (!isValidUploadName(name)) return null;
  const contentType = contentTypeForUploadName(name);
  if (!contentType) return null;
  if ((VIDEO_TYPES as readonly string[]).includes(contentType)) return "video";
  if ((AUDIO_TYPES as readonly string[]).includes(contentType)) return "audio";
  return "photo";
}

export function isValidUploadName(name: string): boolean {
  return UPLOAD_NAME_PATTERN.test(name);
}

export function isAllowedContentType(
  kind: UploadKind,
  contentType: string,
): boolean {
  const normalized = normalizeContentType(contentType);
  if (kind === "photo") {
    return (PHOTO_TYPES as readonly string[]).includes(normalized);
  }
  if (kind === "video") {
    return (VIDEO_TYPES as readonly string[]).includes(normalized);
  }
  if (kind === "audio") {
    return (AUDIO_TYPES as readonly string[]).includes(normalized);
  }
  return false;
}

export function maxBytesForKind(kind: UploadKind): number {
  if (kind === "video") return VIDEO_MAX_BYTES;
  if (kind === "audio") return AUDIO_MAX_BYTES;
  return PHOTO_MAX_BYTES;
}

export function maxBytesForUploadName(name: string): number | null {
  const kind = kindFromUploadName(name);
  return kind ? maxBytesForKind(kind) : null;
}

/**
 * Validate an upload-sign request against the caps. Throws
 * `UploadValidationError` with the API error code on failure and returns the
 * normalized content type on success.
 */
export function validateUpload(
  kind: UploadKind,
  contentType: string,
  size: number,
): MediaContentType {
  if (kind !== "photo" && kind !== "video" && kind !== "audio") {
    throw new UploadValidationError("invalid_upload", "unknown upload kind");
  }
  if (
    typeof contentType !== "string" ||
    contentType.trim() === "" ||
    typeof size !== "number" ||
    !Number.isFinite(size) ||
    size < 0
  ) {
    throw new UploadValidationError("invalid_upload", "invalid upload metadata");
  }
  if (!isAllowedContentType(kind, contentType)) {
    throw new UploadValidationError("unsupported_type", "unsupported content type");
  }
  if (size > maxBytesForKind(kind)) {
    throw new UploadValidationError("file_too_large", "upload exceeds size limit");
  }
  return normalizeContentType(contentType) as MediaContentType;
}

function isMediaContentType(value: string): value is MediaContentType {
  return Object.prototype.hasOwnProperty.call(CONTENT_TYPE_TO_EXTENSION, value);
}

function supabaseStoragePrefix(supabaseUrl?: string): string | null {
  const base = (supabaseUrl ?? process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim();
  if (!base) return null;
  return `${base.replace(/\/+$/, "")}${SUPABASE_STORAGE_PUBLIC_SEGMENT}`;
}

function isSafeStoragePath(storagePath: string): boolean {
  if (storagePath.length === 0) return false;
  if (storagePath.startsWith("/")) return false;
  if (storagePath.includes("..") || storagePath.includes("\\")) return false;
  if (storagePath.includes("//")) return false;
  // No whitespace/newlines, query strings or fragments: the value must be a plain object path.
  if (/[\s?#]/.test(storagePath)) return false;
  return true;
}

/**
 * Extract the bucket-relative object path from a Supabase public media URL.
 * Uses the explicit project URL when given, else `NEXT_PUBLIC_SUPABASE_URL`.
 */
export function supabaseMediaPathFromUrl(
  url: string,
  supabaseUrl?: string,
): string | null {
  if (typeof url !== "string" || url.length === 0 || /\s/.test(url)) return null;
  const prefix = supabaseStoragePrefix(supabaseUrl);
  if (!prefix || !url.startsWith(prefix)) return null;
  const storagePath = url.slice(prefix.length);
  return isSafeStoragePath(storagePath) ? storagePath : null;
}

/**
 * True for exactly two shapes:
 * 1. local fallback `/api/media/<name>` with the allowed extension list;
 * 2. Supabase Storage public URLs under `wish-media` when
 *    `NEXT_PUBLIC_SUPABASE_URL` is set, with a safe (no `..`, no whitespace) path.
 */
export function isAllowedMediaUrl(url: string): boolean {
  if (typeof url !== "string" || url.length === 0 || /\s/.test(url)) {
    return false;
  }
  if (LOCAL_MEDIA_URL_PATTERN.test(url)) return true;
  return supabaseMediaPathFromUrl(url) !== null;
}
