import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AUDIO_MAX_BYTES,
  AUDIO_MAX_SECONDS,
  AUDIO_TYPES,
  contentTypeForUploadName,
  extensionForContentType,
  isAllowedContentType,
  isAllowedMediaUrl,
  isValidUploadName,
  kindFromUploadName,
  maxBytesForKind,
  maxBytesForUploadName,
  normalizeContentType,
  validateUpload,
  UploadValidationError,
} from "../src/lib/media";
import {
  WishInputError,
  normalizeWishInput,
  wishInputSchema,
} from "../src/lib/validation";
import { createLocalUploadSigner } from "../src/lib/store/local";

const PHOTOS = ["/api/media/aaaa1111-1111-4111-8111-111111111111-photo.jpg", "/api/media/bbbb2222-2222-4222-8222-222222222222-photo.jpg"];
const MP3_URL = "/api/media/cccc3333-3333-4333-8333-333333333333-audio.mp3";

function baseInput() {
  return {
    vibe: "romantic" as const,
    language: "en" as const,
    recipientName: "Maya",
    message: "Hello there.",
    photoUrls: PHOTOS,
  };
}

test("audio content types are accepted for the audio upload kind", () => {
  for (const type of AUDIO_TYPES) {
    assert.equal(isAllowedContentType("audio", type), true);
    assert.equal(isAllowedContentType("photo", type), false);
    assert.equal(isAllowedContentType("video", type), false);
  }
  assert.equal(isAllowedContentType("audio", "audio/x-m4a"), true);
  assert.equal(isAllowedContentType("audio", "audio/x-wav"), true);
  assert.equal(isAllowedContentType("audio", "video/mp4"), false);
  assert.equal(normalizeContentType("audio/x-m4a"), "audio/mp4");
  assert.equal(normalizeContentType("audio/x-wav"), "audio/wav");
  assert.equal(normalizeContentType("audio/mp3"), "audio/mpeg");
  assert.equal(extensionForContentType("audio/mpeg"), "mp3");
  assert.equal(extensionForContentType("audio/x-m4a"), "m4a");
  assert.equal(extensionForContentType("audio/wav"), "wav");
  assert.equal(extensionForContentType("audio/ogg"), "ogg");
  assert.equal(contentTypeForUploadName("abc-audio.mp3"), "audio/mpeg");
  assert.equal(kindFromUploadName("abc-audio.mp3"), "audio");
  assert.equal(kindFromUploadName("abc-audio.m4a"), "audio");
  assert.equal(kindFromUploadName("abc-audio.wav"), "audio");
  assert.equal(kindFromUploadName("abc-audio.ogg"), "audio");
  assert.equal(isValidUploadName("abc-audio.mp3"), true);
  assert.equal(maxBytesForKind("audio"), AUDIO_MAX_BYTES);
  assert.equal(maxBytesForUploadName("abc-audio.mp3"), AUDIO_MAX_BYTES);
  assert.equal(AUDIO_MAX_SECONDS, 30);
});

function uploadError(fn: () => unknown): UploadValidationError {
  try {
    fn();
  } catch (error) {
    assert.ok(error instanceof UploadValidationError);
    return error;
  }
  assert.fail("expected UploadValidationError");
}

test("validateUpload enforces audio caps and rejects wrong types", () => {
  assert.equal(validateUpload("audio", "audio/mpeg", 1024), "audio/mpeg");
  assert.equal(validateUpload("audio", "audio/x-m4a", 1024), "audio/mp4");
  assert.equal(validateUpload("audio", "audio/mpeg", AUDIO_MAX_BYTES), "audio/mpeg");
  assert.equal(
    uploadError(() => validateUpload("audio", "audio/mpeg", AUDIO_MAX_BYTES + 1)).code,
    "file_too_large",
  );
  assert.equal(
    uploadError(() => validateUpload("audio", "video/mp4", 1000)).code,
    "unsupported_type",
  );
  assert.equal(
    uploadError(() => validateUpload("photo", "audio/mpeg", 1000)).code,
    "unsupported_type",
  );
});

test("audio media URLs are allowed locally and under Supabase storage", () => {
  assert.equal(isAllowedMediaUrl("/api/media/abc-audio.mp3"), true);
  assert.equal(isAllowedMediaUrl("/api/media/abc-audio.wav"), true);
  assert.equal(isAllowedMediaUrl("/api/media/abc-audio.exe"), false);
  const previous = process.env.NEXT_PUBLIC_SUPABASE_URL;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://demo-project.supabase.co";
  try {
    assert.equal(
      isAllowedMediaUrl(
        "https://demo-project.supabase.co/storage/v1/object/public/wish-media/audio/track.m4a",
      ),
      true,
    );
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previous;
  }
});

test("wish input accepts musicUrl or musicId but not both", () => {
  const withUrl = normalizeWishInput({ ...baseInput(), musicUrl: MP3_URL });
  assert.equal(withUrl.musicUrl, MP3_URL);
  assert.equal(withUrl.musicId, null);

  const withId = normalizeWishInput({ ...baseInput(), musicId: "romantic-bloom" });
  assert.equal(withId.musicId, "romantic-bloom");
  assert.equal(withId.musicUrl, null);

  const neither = normalizeWishInput(baseInput());
  assert.equal(neither.musicId, null);
  assert.equal(neither.musicUrl, null);

  try {
    normalizeWishInput({ ...baseInput(), musicId: "romantic-bloom", musicUrl: MP3_URL });
    assert.fail("expected invalid_input for musicId + musicUrl");
  } catch (error) {
    assert.ok(error instanceof WishInputError);
    assert.equal(error.code, "invalid_input");
  }

  assert.equal(wishInputSchema.safeParse({ ...baseInput(), musicUrl: "https://evil.test/x.mp3" }).success, false);
  assert.equal(wishInputSchema.safeParse({ ...baseInput(), musicUrl: MP3_URL }).success, true);
});

test("local upload signer returns an audio target with the right extension and cap", async () => {
  const signer = createLocalUploadSigner();
  const target = await signer.createUploadTarget({
    kind: "audio",
    contentType: "audio/mpeg",
    size: 2048,
  });
  assert.equal(target.mode, "local");
  if (target.mode === "local") {
    assert.match(target.publicUrl, /^\/api\/media\/[a-z0-9-]+-audio\.mp3$/);
    assert.match(target.uploadUrl, /^\/api\/uploads\/local\/[a-z0-9-]+-audio\.mp3$/);
  }
  await assert.rejects(
    () =>
      signer.createUploadTarget({
        kind: "audio",
        contentType: "audio/mpeg",
        size: AUDIO_MAX_BYTES + 1,
      }),
    (error: unknown) =>
      error instanceof UploadValidationError && error.code === "file_too_large",
  );
});
