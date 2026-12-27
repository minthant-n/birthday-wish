import assert from "node:assert/strict";
import { test } from "node:test";
import type { WishInput } from "../src/lib/types";
import {
  MESSAGE_MAX_CHARS,
  PARAGRAPH_MAX_CHARS,
  PHOTO_SIDES,
  WishInputError,
  normalizeWishInput,
  splitMessageParagraphs,
  wishInputSchema,
} from "../src/lib/validation";
import { ROMANTIC_EN_COPY, getVibeCopy } from "../src/lib/vibes";

const PHOTO_A = "/api/media/11111111-1111-4111-8111-111111111111-photo.jpg";
const PHOTO_B = "/api/media/22222222-2222-4222-8222-222222222222-photo.png";
const PHOTO_C = "/api/media/33333333-3333-4333-8333-333333333333-photo.webp";
const PHOTO_D = "/api/media/44444444-4444-4444-8444-444444444444-photo.jpeg";
const PHOTO_E = "/api/media/55555555-5555-4555-8555-555555555555-photo.jpg";
const PHOTO_F = "/api/media/66666666-6666-4666-8666-666666666666-photo.png";
const VIDEO_MP4 = "/api/media/77777777-7777-4777-8777-777777777777-video.mp4";

function validInput(overrides: Partial<WishInput> = {}): WishInput {
  return {
    vibe: "romantic",
    language: "en",
    recipientName: "Myat Noe",
    message: "Happy birthday!\n\nHave a wonderful day.",
    photoUrls: [PHOTO_A, PHOTO_B],
    ...overrides,
  };
}

function expectWishInputError(
  fn: () => unknown,
  code: "invalid_input" | "invalid_cover",
): WishInputError {
  try {
    fn();
  } catch (error) {
    assert.ok(error instanceof WishInputError, "expected a WishInputError");
    assert.equal(error.code, code);
    return error;
  }
  assert.fail(`expected WishInputError(${code})`);
}

test("splitMessageParagraphs splits on blank lines, trims and drops empties", () => {
  assert.deepEqual(
    splitMessageParagraphs("  First line.  \n\n\n  Second line.\n  still second \n \n\n Third  "),
    ["First line.", "Second line.\n  still second", "Third"],
  );
  assert.deepEqual(splitMessageParagraphs("single paragraph"), ["single paragraph"]);
  assert.deepEqual(splitMessageParagraphs("   \n\n  \n\n"), []);
  assert.deepEqual(splitMessageParagraphs("line one\nline two"), ["line one\nline two"]);
});

test("normalizeWishInput applies defaults and builds photos from the vibe copy", () => {
  const normalized = normalizeWishInput(
    validInput({ recipientName: "  Myat Noe  ", senderName: "  Aung  " }),
  );

  assert.equal(normalized.vibe, "romantic");
  assert.equal(normalized.language, "en");
  assert.equal(normalized.occasion, "birthday");
  assert.equal(normalized.recipientName, "Myat Noe");
  assert.equal(normalized.senderName, "Aung");
  assert.deepEqual(normalized.messageParagraphs, [
    "Happy birthday!",
    "Have a wonderful day.",
  ]);
  assert.deepEqual(normalized.photos, [
    { url: PHOTO_A, label: "our memory", side: "left" },
    { url: PHOTO_B, label: "sweet moments", side: "right" },
  ]);
  assert.equal(normalized.videoUrl, null);
  assert.equal(normalized.coverUrl, PHOTO_A, "defaults to the first photo");
  assert.equal(normalized.musicId, null);
});

test("normalizeWishInput omits senderName/videoUrl/musicId defaults to empty or null", () => {
  const input = validInput();
  delete input.senderName;
  const normalized = normalizeWishInput(input);
  assert.equal(normalized.senderName, "");
  assert.equal(normalized.videoUrl, null);
  assert.equal(normalized.coverUrl, PHOTO_A);
  assert.equal(normalized.musicId, null);
});

test("photos cycle labels, side pattern (left, right, center) and accept up to 6", () => {
  const urls = [PHOTO_A, PHOTO_B, PHOTO_C, PHOTO_D, PHOTO_E, PHOTO_F];
  const normalized = normalizeWishInput(validInput({ photoUrls: urls }));
  const labels = ROMANTIC_EN_COPY.photoLabels;

  assert.equal(normalized.photos.length, 6);
  normalized.photos.forEach((photo, index) => {
    assert.equal(photo.url, urls[index]);
    assert.equal(photo.label, labels[index % labels.length]);
    assert.equal(photo.side, PHOTO_SIDES[index % PHOTO_SIDES.length]);
  });
  assert.deepEqual(
    normalized.photos.map((photo) => photo.side),
    ["left", "right", "center", "left", "right", "center"],
  );
});

test("bestie + Burmese uses the bestie Burmese photo labels", () => {
  const normalized = normalizeWishInput(
    validInput({
      vibe: "bestie",
      language: "my",
      photoUrls: [PHOTO_A, PHOTO_B, PHOTO_C, PHOTO_D],
    }),
  );
  const labels = getVibeCopy("bestie", "my").photoLabels;
  assert.equal(labels.length >= 2, true);
  assert.deepEqual(
    normalized.photos.map((photo) => photo.label),
    [labels[0], labels[1], labels[2 % labels.length], labels[0]],
  );
  assert.deepEqual(
    normalized.photos.map((photo) => photo.side),
    ["left", "right", "center", "left"],
  );
});

test("recipientName is trimmed, 1..60 characters", () => {
  assert.equal(normalizeWishInput(validInput({ recipientName: "  A  " })).recipientName, "A");
  assert.equal(
    normalizeWishInput(validInput({ recipientName: "x".repeat(60) })).recipientName.length,
    60,
  );
  expectWishInputError(() => normalizeWishInput(validInput({ recipientName: "" })), "invalid_input");
  expectWishInputError(() => normalizeWishInput(validInput({ recipientName: "   " })), "invalid_input");
  expectWishInputError(
    () => normalizeWishInput(validInput({ recipientName: "x".repeat(61) })),
    "invalid_input",
  );
});

test("senderName is trimmed and optional, 0..60 characters", () => {
  assert.equal(normalizeWishInput(validInput({ senderName: undefined })).senderName, "");
  assert.equal(normalizeWishInput(validInput({ senderName: "" })).senderName, "");
  assert.equal(normalizeWishInput(validInput({ senderName: "   " })).senderName, "");
  assert.equal(
    normalizeWishInput(validInput({ senderName: "x".repeat(60) })).senderName.length,
    60,
  );
  expectWishInputError(
    () => normalizeWishInput(validInput({ senderName: "x".repeat(61) })),
    "invalid_input",
  );
});

test("message must produce 1..6 paragraphs", () => {
  const two = normalizeWishInput(validInput({ message: "One.\n\nTwo." }));
  assert.deepEqual(two.messageParagraphs, ["One.", "Two."]);

  const six = normalizeWishInput(
    validInput({ message: ["P1", "P2", "P3", "P4", "P5", "P6"].join("\n\n") }),
  );
  assert.equal(six.messageParagraphs.length, 6);

  const seven = ["P1", "P2", "P3", "P4", "P5", "P6", "P7"].join("\n\n");
  expectWishInputError(() => normalizeWishInput(validInput({ message: seven })), "invalid_input");
  expectWishInputError(() => normalizeWishInput(validInput({ message: "" })), "invalid_input");
  expectWishInputError(
    () => normalizeWishInput(validInput({ message: "  \n\n \n\n  " })),
    "invalid_input",
  );
});

test("each paragraph is at most 600 characters", () => {
  const ok = normalizeWishInput(
    validInput({ message: `${"a".repeat(PARAGRAPH_MAX_CHARS)}\n\nshort` }),
  );
  assert.equal(ok.messageParagraphs[0].length, 600);

  const tooLong = `${"a".repeat(PARAGRAPH_MAX_CHARS + 1)}\n\nshort`;
  expectWishInputError(() => normalizeWishInput(validInput({ message: tooLong })), "invalid_input");
});

test("raw message is at most 2000 characters even when paragraphs are valid", () => {
  // 6 valid 340-char paragraphs separated by extra blank lines => raw length 2060.
  const raw = Array.from({ length: 6 }, () => "a".repeat(340)).join("\n\n\n\n");
  assert.equal(raw.length, 2060);
  assert.equal(splitMessageParagraphs(raw).length, 6);
  assert.equal(splitMessageParagraphs(raw)[0].length, 340);
  expectWishInputError(() => normalizeWishInput(validInput({ message: raw })), "invalid_input");
  assert.ok(raw.length > MESSAGE_MAX_CHARS);

  const fits = Array.from({ length: 6 }, () => "a".repeat(300)).join("\n\n\n\n");
  assert.ok(fits.length <= MESSAGE_MAX_CHARS);
  assert.equal(normalizeWishInput(validInput({ message: fits })).messageParagraphs.length, 6);
});

test("photoUrls accept 2..6 unique allowed media URLs", () => {
  // 1 photo is rejected.
  expectWishInputError(
    () => normalizeWishInput(validInput({ photoUrls: [PHOTO_A] })),
    "invalid_input",
  );
  // 2 and 6 photos are accepted.
  assert.equal(normalizeWishInput(validInput({ photoUrls: [PHOTO_A, PHOTO_B] })).photos.length, 2);
  assert.equal(
    normalizeWishInput(validInput({ photoUrls: [PHOTO_A, PHOTO_B, PHOTO_C, PHOTO_D, PHOTO_E, PHOTO_F] }))
      .photos.length,
    6,
  );
  // 7 photos are rejected.
  const seven = [PHOTO_A, PHOTO_B, PHOTO_C, PHOTO_D, PHOTO_E, PHOTO_F, VIDEO_MP4];
  expectWishInputError(() => normalizeWishInput(validInput({ photoUrls: seven })), "invalid_input");
  // Duplicates are rejected.
  expectWishInputError(
    () => normalizeWishInput(validInput({ photoUrls: [PHOTO_A, PHOTO_A] })),
    "invalid_input",
  );
  // Disallowed media URLs are rejected.
  for (const bad of [
    "/seed/myat-noe/photo-1.jpg",
    "/api/media/UPPER.jpg",
    "/api/media/photo.gif",
    "https://example.com/photo.jpg",
    "javascript:alert(1)",
    "",
    `${PHOTO_A}?x=1`,
  ]) {
    expectWishInputError(
      () => normalizeWishInput(validInput({ photoUrls: [PHOTO_A, bad] })),
      "invalid_input",
    );
  }
});

test("videoUrl: empty string becomes null, otherwise must be an allowed media URL", () => {
  assert.equal(normalizeWishInput(validInput({ videoUrl: "" })).videoUrl, null);
  assert.equal(normalizeWishInput(validInput({ videoUrl: "   " })).videoUrl, null);
  assert.equal(normalizeWishInput(validInput({ videoUrl: null })).videoUrl, null);
  assert.equal(normalizeWishInput(validInput()).videoUrl, null);
  assert.equal(normalizeWishInput(validInput({ videoUrl: VIDEO_MP4 })).videoUrl, VIDEO_MP4);
  expectWishInputError(
    () => normalizeWishInput(validInput({ videoUrl: "/seed/myat-noe/video.mp4" })),
    "invalid_input",
  );
  expectWishInputError(
    () => normalizeWishInput(validInput({ videoUrl: "https://example.com/clip.mp4" })),
    "invalid_input",
  );
});

test("coverUrl defaults to the first photo and must be one of photoUrls when present", () => {
  const photoUrls = [PHOTO_A, PHOTO_B, PHOTO_C];

  assert.equal(normalizeWishInput(validInput({ photoUrls })).coverUrl, PHOTO_A);
  assert.equal(normalizeWishInput(validInput({ photoUrls, coverUrl: null })).coverUrl, PHOTO_A);
  assert.equal(normalizeWishInput(validInput({ photoUrls, coverUrl: "" })).coverUrl, PHOTO_A);
  assert.equal(normalizeWishInput(validInput({ photoUrls, coverUrl: "  " })).coverUrl, PHOTO_A);
  assert.equal(normalizeWishInput(validInput({ photoUrls, coverUrl: PHOTO_B })).coverUrl, PHOTO_B);

  const error = expectWishInputError(
    () => normalizeWishInput(validInput({ photoUrls, coverUrl: PHOTO_D })),
    "invalid_cover",
  );
  assert.equal(error.code, "invalid_cover");

  // Even a non-media URL outside photoUrls is reported as invalid_cover.
  expectWishInputError(
    () => normalizeWishInput(validInput({ photoUrls, coverUrl: "https://example.com/cover.jpg" })),
    "invalid_cover",
  );
});

test("musicId: empty/omitted becomes null, otherwise must exist in MUSIC_TRACKS", () => {
  assert.equal(normalizeWishInput(validInput()).musicId, null);
  assert.equal(normalizeWishInput(validInput({ musicId: null })).musicId, null);
  assert.equal(normalizeWishInput(validInput({ musicId: "" })).musicId, null);
  assert.equal(normalizeWishInput(validInput({ musicId: "romantic-bloom" })).musicId, "romantic-bloom");
  assert.equal(normalizeWishInput(validInput({ musicId: "bestie-sunshine" })).musicId, "bestie-sunshine");

  expectWishInputError(
    () => normalizeWishInput(validInput({ musicId: "romantic-unknown" })),
    "invalid_input",
  );
  expectWishInputError(
    () => normalizeWishInput(validInput({ musicId: "/music/custom.mp3" })),
    "invalid_input",
  );
});

test("invalid vibe or language is rejected", () => {
  expectWishInputError(
    () => normalizeWishInput({ ...validInput(), vibe: "gothic" }),
    "invalid_input",
  );
  expectWishInputError(
    () => normalizeWishInput({ ...validInput(), language: "fr" }),
    "invalid_input",
  );
  expectWishInputError(() => normalizeWishInput(null), "invalid_input");
  expectWishInputError(() => normalizeWishInput("not an object"), "invalid_input");
});

test("wishInputSchema strips legacy fields so they can never be accepted from input", () => {
  const parsed = wishInputSchema.safeParse({
    ...validInput(),
    songUrl: "https://example.com/legacy.mp3",
    friendsWishes: [{ name: "Sneaky", message: "Injected" }],
    id: "forged-id",
  });
  assert.equal(parsed.success, true);
  assert.ok(parsed.success);
  assert.equal("songUrl" in parsed.data, false);
  assert.equal("friendsWishes" in parsed.data, false);
  assert.equal("id" in parsed.data, false);

  const normalized = normalizeWishInput({
    ...validInput(),
    songUrl: "https://example.com/legacy.mp3",
    friendsWishes: [{ name: "Sneaky", message: "Injected" }],
  });
  assert.deepEqual(Object.keys(normalized).sort(), [
    "booth",
    "coverUrl",
    "featuredFlower",
    "flowerNote",
    "language",
    "messageParagraphs",
    "musicId",
    "musicUrl",
    "occasion",
    "photos",
    "recipientName",
    "senderName",
    "vibe",
    "videoUrl",
  ]);
});

test("wishInputSchema reports basic failures and leaves cover membership to normalization", () => {
  assert.equal(wishInputSchema.safeParse(validInput()).success, true);
  assert.equal(wishInputSchema.safeParse({ ...validInput(), photoUrls: [PHOTO_A] }).success, false);
  assert.equal(
    wishInputSchema.safeParse({ ...validInput(), musicId: "nope" }).success,
    false,
  );
  // Schema accepts a mismatched cover; normalizeWishInput raises invalid_cover.
  assert.equal(
    wishInputSchema.safeParse(validInput({ coverUrl: PHOTO_C })).success,
    true,
  );
});

test("bouquets are optional, allow only the offered flowers and trim gift notes", () => {
  const original = normalizeWishInput(validInput());
  assert.equal(original.featuredFlower, null);
  assert.equal(original.flowerNote, "");
  for (const featuredFlower of ["rose", "tulip", "lily"] as const) {
    const gift = normalizeWishInput(validInput({ featuredFlower, flowerNote: "  ချစ်တယ်  " }));
    assert.equal(gift.featuredFlower, featuredFlower);
    assert.equal(gift.flowerNote, "ချစ်တယ်");
  }
  assert.throws(() => normalizeWishInput({ ...validInput(), featuredFlower: "oak" }), WishInputError);
  assert.throws(() => normalizeWishInput(validInput({ flowerNote: "a".repeat(101) })), WishInputError);
});
