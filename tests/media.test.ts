import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_PHOTOS,
  MIN_PHOTOS,
  PHOTO_MAX_BYTES,
  PHOTO_MAX_EDGE,
  PHOTO_TARGET_BYTES,
  PHOTO_TYPES,
  UPLOAD_NAME_PATTERN,
  UploadValidationError,
  VIDEO_MAX_BYTES,
  VIDEO_MAX_SECONDS,
  VIDEO_TYPES,
  contentTypeForUploadName,
  extensionForContentType,
  isAllowedContentType,
  isAllowedMediaUrl,
  isValidUploadName,
  kindFromUploadName,
  maxBytesForKind,
  maxBytesForUploadName,
  supabaseMediaPathFromUrl,
  validateUpload,
} from "../src/lib/media";
import type { UploadKind } from "../src/lib/media";

const SUPABASE_URL = "https://demo-project.supabase.co";
const SUPABASE_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/wish-media/`;

function withSupabaseUrl<T>(value: string | undefined, fn: () => T): T {
  const previous = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (value === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = value;
  }
  try {
    return fn();
  } finally {
    if (previous === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_URL = previous;
    }
  }
}

test("media caps match the product spec", () => {
  assert.equal(MIN_PHOTOS, 2);
  assert.equal(MAX_PHOTOS, 6);
  assert.equal(PHOTO_MAX_EDGE, 1600);
  assert.equal(PHOTO_TARGET_BYTES, 500_000);
  assert.equal(PHOTO_MAX_BYTES, 1_500_000);
  assert.equal(VIDEO_MAX_BYTES, 20 * 1024 * 1024);
  assert.equal(VIDEO_MAX_SECONDS, 15);
  assert.deepEqual([...PHOTO_TYPES], ["image/jpeg", "image/png", "image/webp"]);
  assert.deepEqual([...VIDEO_TYPES], ["video/mp4", "video/webm", "video/quicktime"]);
  assert.equal(maxBytesForKind("photo"), PHOTO_MAX_BYTES);
  assert.equal(maxBytesForKind("video"), VIDEO_MAX_BYTES);
});

test("isAllowedMediaUrl accepts local fallback URLs with allowed extensions", () => {
  withSupabaseUrl(undefined, () => {
    for (const extension of ["jpg", "jpeg", "png", "webp", "mp4", "webm", "mov"]) {
      assert.equal(
        isAllowedMediaUrl(`/api/media/11111111-2222-4333-8444-555555555555-photo.${extension}`),
        true,
        extension,
      );
      assert.equal(isAllowedMediaUrl(`/api/media/abc123.${extension}`), true, extension);
    }
    assert.equal(isAllowedMediaUrl("/api/media/photo.JPG"), false, "uppercase extension");
    assert.equal(isAllowedMediaUrl("/api/media/photo.gif"), false, "gif not allowed");
    assert.equal(isAllowedMediaUrl("/api/media/photo.svg"), false);
    assert.equal(isAllowedMediaUrl("/api/media/photo"), false);
    assert.equal(isAllowedMediaUrl("/api/media/photo.jpg?download=1"), false);
    assert.equal(isAllowedMediaUrl("/api/media/dir/photo.jpg"), false);
    assert.equal(isAllowedMediaUrl("/api/media/photo.jpg\n"), false);
    assert.equal(isAllowedMediaUrl("/seed/myat-noe/photo-1.jpg"), false);
    assert.equal(isAllowedMediaUrl("https://example.com/api/media/photo.jpg"), false);
    assert.equal(isAllowedMediaUrl(""), false);
    assert.equal(isAllowedMediaUrl("   "), false);
    assert.equal(isAllowedMediaUrl("javascript:alert(1)"), false);
  });
});

test("Supabase media URLs require NEXT_PUBLIC_SUPABASE_URL and the wish-media bucket prefix", () => {
  const supabasePhoto = `${SUPABASE_PREFIX}photos/11111111-2222-4333-8444-555555555555.jpg`;

  // Unset or empty env: Supabase URLs are rejected.
  withSupabaseUrl(undefined, () => {
    assert.equal(isAllowedMediaUrl(supabasePhoto), false);
  });
  withSupabaseUrl("   ", () => {
    assert.equal(isAllowedMediaUrl(supabasePhoto), false);
  });

  withSupabaseUrl(SUPABASE_URL, () => {
    assert.equal(isAllowedMediaUrl(supabasePhoto), true);
    assert.equal(isAllowedMediaUrl(`${SUPABASE_PREFIX}videos/clip.webm`), true);
    assert.equal(isAllowedMediaUrl(`${SUPABASE_PREFIX}a/b/c.png`), true);
  });

  // A trailing slash in the env value is tolerated.
  withSupabaseUrl(`${SUPABASE_URL}/`, () => {
    assert.equal(isAllowedMediaUrl(supabasePhoto), true);
  });

  withSupabaseUrl(SUPABASE_URL, () => {
    const rejected = [
      SUPABASE_PREFIX, // no object path
      `${SUPABASE_PREFIX}/photos/a.jpg`, // leading slash in path
      `${SUPABASE_PREFIX}photos/../secret.jpg`, // traversal
      `${SUPABASE_PREFIX}photos/a..jpg`, // contains ..
      `${SUPABASE_PREFIX}photos/a b.jpg`, // whitespace
      `${SUPABASE_PREFIX}photos/a\nb.jpg`, // newline
      `${SUPABASE_PREFIX}photos/a\\b.jpg`, // backslash
      `${SUPABASE_PREFIX}photos//a.jpg`, // empty segment
      `${SUPABASE_PREFIX}photos/a.jpg?x=1`, // query string
      `${SUPABASE_PREFIX}photos/a.jpg#x`, // fragment
      `${SUPABASE_URL}/storage/v1/object/public/other-bucket/a.jpg`, // wrong bucket
      `${SUPABASE_URL}/storage/v1/object/sign/wish-media/photos/a.jpg`, // signed, not public
      `https://demo-project.supabase.co.evil.com/storage/v1/object/public/wish-media/a.jpg`,
      `https://other.supabase.co/storage/v1/object/public/wish-media/a.jpg`,
    ];
    for (const url of rejected) {
      assert.equal(isAllowedMediaUrl(url), false, url);
    }
  });
});

test("supabaseMediaPathFromUrl extracts safe bucket-relative paths only", () => {
  withSupabaseUrl(SUPABASE_URL, () => {
    assert.equal(
      supabaseMediaPathFromUrl(`${SUPABASE_PREFIX}photos/abc.jpg`),
      "photos/abc.jpg",
    );
    assert.equal(supabaseMediaPathFromUrl(`${SUPABASE_PREFIX}photos/../x.jpg`), null);
    assert.equal(supabaseMediaPathFromUrl("/api/media/abc.jpg"), null);
    assert.equal(supabaseMediaPathFromUrl("https://example.com/x.jpg"), null);
  });
  withSupabaseUrl(undefined, () => {
    assert.equal(supabaseMediaPathFromUrl(`${SUPABASE_PREFIX}photos/abc.jpg`), null);
    // An explicit project URL works without relying on process.env.
    assert.equal(
      supabaseMediaPathFromUrl(`${SUPABASE_PREFIX}photos/abc.jpg`, SUPABASE_URL),
      "photos/abc.jpg",
    );
    assert.equal(
      supabaseMediaPathFromUrl(`${SUPABASE_PREFIX}photos/abc.jpg`, `${SUPABASE_URL}/`),
      "photos/abc.jpg",
    );
    assert.equal(
      supabaseMediaPathFromUrl(`${SUPABASE_PREFIX}photos/../abc.jpg`, SUPABASE_URL),
      null,
    );
  });
});

test("extension and content-type helpers map MIME types and upload names", () => {
  assert.equal(extensionForContentType("image/jpeg"), "jpg");
  assert.equal(extensionForContentType("image/png"), "png");
  assert.equal(extensionForContentType("image/webp"), "webp");
  assert.equal(extensionForContentType("video/mp4"), "mp4");
  assert.equal(extensionForContentType("video/webm"), "webm");
  assert.equal(extensionForContentType("video/quicktime"), "mov");
  assert.equal(extensionForContentType("IMAGE/JPEG; charset=binary"), "jpg");
  assert.equal(extensionForContentType("image/gif"), null);
  assert.equal(extensionForContentType(""), null);

  assert.equal(contentTypeForUploadName("abc-photo.jpg"), "image/jpeg");
  assert.equal(contentTypeForUploadName("abc-photo.jpeg"), "image/jpeg");
  assert.equal(contentTypeForUploadName("abc-photo.png"), "image/png");
  assert.equal(contentTypeForUploadName("abc-photo.webp"), "image/webp");
  assert.equal(contentTypeForUploadName("abc-video.mp4"), "video/mp4");
  assert.equal(contentTypeForUploadName("abc-video.webm"), "video/webm");
  assert.equal(contentTypeForUploadName("abc-video.mov"), "video/quicktime");
  assert.equal(contentTypeForUploadName("abc-photo.gif"), null);
  assert.equal(contentTypeForUploadName("no-extension"), null);

  assert.equal(kindFromUploadName("abc-photo.jpg"), "photo");
  assert.equal(kindFromUploadName("abc-photo.jpeg"), "photo");
  assert.equal(kindFromUploadName("abc-photo.png"), "photo");
  assert.equal(kindFromUploadName("abc-photo.webp"), "photo");
  assert.equal(kindFromUploadName("abc-video.mp4"), "video");
  assert.equal(kindFromUploadName("abc-video.webm"), "video");
  assert.equal(kindFromUploadName("abc-video.mov"), "video");
  assert.equal(kindFromUploadName("abc-photo.gif"), null);
  assert.equal(kindFromUploadName("../abc-photo.jpg"), null);

  assert.equal(isValidUploadName("abc-photo.jpg"), true);
  assert.equal(isValidUploadName("ABC-PHOTO.JPG"), false);
  assert.equal(isValidUploadName("../abc-photo.jpg"), false);
  assert.equal(isValidUploadName("a/b.jpg"), false);
  assert.match("abc-photo.jpg", UPLOAD_NAME_PATTERN);
  assert.equal(maxBytesForUploadName("abc-photo.jpg"), PHOTO_MAX_BYTES);
  assert.equal(maxBytesForUploadName("abc-video.webm"), VIDEO_MAX_BYTES);
  assert.equal(maxBytesForUploadName("abc-photo.gif"), null);
});

test("content type allow-lists are kind-specific", () => {
  for (const type of PHOTO_TYPES) {
    assert.equal(isAllowedContentType("photo", type), true);
    assert.equal(isAllowedContentType("video", type), false);
  }
  for (const type of VIDEO_TYPES) {
    assert.equal(isAllowedContentType("video", type), true);
    assert.equal(isAllowedContentType("photo", type), false);
  }
  assert.equal(isAllowedContentType("photo", "image/jpeg; charset=binary"), true);
  assert.equal(isAllowedContentType("photo", "image/gif"), false);
  assert.equal(isAllowedContentType("video", "application/octet-stream"), false);
});

function uploadError(fn: () => unknown): UploadValidationError {
  try {
    fn();
  } catch (error) {
    assert.ok(error instanceof UploadValidationError, "expected UploadValidationError");
    return error;
  }
  assert.fail("expected an UploadValidationError");
}

test("validateUpload enforces type and size caps with API error codes", () => {
  assert.equal(validateUpload("photo", "image/jpeg", 1000), "image/jpeg");
  assert.equal(validateUpload("photo", "image/jpeg", PHOTO_MAX_BYTES), "image/jpeg");
  assert.equal(validateUpload("video", "video/mp4", VIDEO_MAX_BYTES), "video/mp4");

  assert.equal(
    uploadError(() => validateUpload("photo", "video/mp4", 1000)).code,
    "unsupported_type",
  );
  assert.equal(
    uploadError(() => validateUpload("photo", "image/gif", 1000)).code,
    "unsupported_type",
  );
  assert.equal(
    uploadError(() => validateUpload("video", "image/png", 1000)).code,
    "unsupported_type",
  );
  assert.equal(
    uploadError(() => validateUpload("photo", "image/jpeg", PHOTO_MAX_BYTES + 1)).code,
    "file_too_large",
  );
  assert.equal(
    uploadError(() => validateUpload("video", "video/webm", VIDEO_MAX_BYTES + 1)).code,
    "file_too_large",
  );
  assert.equal(
    uploadError(() => validateUpload("document" as unknown as UploadKind, "image/jpeg", 1000)).code,
    "invalid_upload",
  );
  assert.equal(
    uploadError(() => validateUpload("photo", "", 1000)).code,
    "invalid_upload",
  );
  assert.equal(
    uploadError(() => validateUpload("photo", "image/jpeg", -1)).code,
    "invalid_upload",
  );
  assert.equal(
    uploadError(() => validateUpload("photo", "image/jpeg", Number.NaN)).code,
    "invalid_upload",
  );
});
