import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BOOTH_COPY, boothExperienceTitle, fillBoothCopy } from "../src/lib/booth/copy";
import { setBoothHandoff, takeBoothHandoff } from "../src/lib/booth/handoff";
import {
  BOOTH_AUTO_PULL,
  BOOTH_PULL_TO,
  dragPull,
  releasePull,
} from "../src/lib/booth/interaction";
import { sourceCrop } from "../src/lib/booth/layout";
import {
  BOOTH_CAPTION_MAX,
  activeBooth,
  boothExperience,
  sanitizeBooth,
  usesVintageBooth,
} from "../src/lib/booth/settings";
import {
  initialJourneyState,
  journeyBack,
  journeyNext,
  journeyParts,
  journeySkipPhotos,
} from "../src/lib/journey";
import { createLocalStore } from "../src/lib/store/local";
import { createSupabaseStore } from "../src/lib/store/supabase";
import type { CreateWishData, UpdateWishData } from "../src/lib/store/types";
import {
  BOOTH_EXPERIENCES,
  type BoothFocus,
  type BoothPaper,
  type BoothSettings,
  type BoothStyle,
  type Locale,
  type Occasion,
  type VibeId,
  type Wish,
  type WishRecord,
} from "../src/lib/types";
import {
  WishInputError,
  normalizeWishInput,
  wishInputSchema,
} from "../src/lib/validation";
import { toPublicWish } from "../src/lib/wishes";

const PHOTO_A = "/api/media/11111111-1111-4111-8111-111111111111-photo.jpg";
const PHOTO_B = "/api/media/22222222-2222-4222-8222-222222222222-photo.png";
const PHOTO_C = "/api/media/33333333-3333-4333-8333-333333333333-photo.webp";
const PHOTO_D = "/api/media/44444444-4444-4444-8444-444444444444-photo.jpeg";
const THREE = [PHOTO_A, PHOTO_B, PHOTO_C];
const MYANMAR_SCRIPT = /[\u1000-\u109F]/;
const STYLE_IDS: BoothStyle[] = ["classic", "polaroid", "scrapbook", "minimal"];
const PAPER_IDS: BoothPaper[] = ["cream", "rose", "sage"];
const VIBES: VibeId[] = ["romantic", "bestie"];
const LOCALES: Locale[] = ["en", "my"];
const OCCASIONS: Occasion[] = [
  "birthday",
  "anniversary",
  "valentine",
  "graduation",
  "friendship",
  "just-because",
];

function boothSettings(overrides: Partial<BoothSettings> = {}): BoothSettings {
  return {
    style: "polaroid",
    paper: "rose",
    caption: "  Happy anniversary, Maya!  ",
    focus: [0.2, 0.5, 0.8],
    ...overrides,
  };
}

function validInput(overrides: Record<string, unknown> = {}) {
  return {
    vibe: "romantic",
    language: "en",
    recipientName: "Maya",
    message: "Happy day!\n\nHave a wonderful time.",
    photoUrls: THREE,
    booth: boothSettings(),
    ...overrides,
  };
}

function expectInvalid(fn: () => unknown, label: string) {
  assert.throws(
    fn,
    (error: unknown) => {
      assert.ok(error instanceof WishInputError, `${label}: expected WishInputError`);
      assert.equal(error.code, "invalid_input", label);
      return true;
    },
    label,
  );
}

test("booth settings accept every style, paper, vibe, language and occasion for 3 photos", () => {
  for (const style of STYLE_IDS) {
    for (const paper of PAPER_IDS) {
      for (const vibe of VIBES) {
        for (const language of LOCALES) {
          for (const occasion of OCCASIONS) {
            const key = `${style}/${paper}/${vibe}/${language}/${occasion}`;
            const normalized = normalizeWishInput(
              validInput({
                vibe,
                language,
                occasion,
                booth: boothSettings({ style, paper }),
              }),
            );
            assert.equal(normalized.booth?.style, style, key);
            assert.equal(normalized.booth?.paper, paper, key);
            assert.equal(normalized.booth?.caption, "Happy anniversary, Maya!", key);
            assert.deepEqual(normalized.booth?.focus, [0.2, 0.5, 0.8], key);
            assert.deepEqual(
              normalized.photos.map((photo) => photo.url),
              THREE,
              key,
            );
          }
        }
      }
    }
  }
});

test("booth settings default to waterfall and reject invalid shapes", () => {
  assert.equal(normalizeWishInput(validInput({ booth: undefined })).booth, null);
  assert.equal(normalizeWishInput(validInput({ booth: null })).booth, null);
  assert.equal(normalizeWishInput(validInput({ booth: "" })).booth, null);
  assert.equal(normalizeWishInput(validInput({ booth: "  " })).booth, null);

  const base = boothSettings({
    caption: "ok",
    focus: [0.5, 0.5, 0.5],
  });
  const invalidCases: Array<[string, unknown]> = [
    ["string", "vintage"],
    ["array", []],
    ["missing style", { ...base, style: undefined }],
    ["bad style", { ...base, style: "vintage" }],
    ["bad paper", { ...base, paper: "blue" }],
    ["caption too long", { ...base, caption: "x".repeat(BOOTH_CAPTION_MAX + 1) }],
    ["caption newline", { ...base, caption: "line one\nline two" }],
    ["caption not string", { ...base, caption: 42 }],
    ["short focus", { ...base, focus: [0.5, 0.5] }],
    ["long focus", { ...base, focus: [0.5, 0.5, 0.5, 0.5] }],
    ["focus below 0", { ...base, focus: [-0.1, 0.5, 0.5] }],
    ["focus above 1", { ...base, focus: [0.5, 0.5, 1.1] }],
    ["focus NaN", { ...base, focus: [0.5, Number.NaN, 0.5] }],
    ["focus string", { ...base, focus: ["0.5", 0.5, 0.5] }],
  ];
  for (const [label, booth] of invalidCases) {
    assert.equal(wishInputSchema.safeParse(validInput({ booth })).success, false, label);
    expectInvalid(() => normalizeWishInput(validInput({ booth })), label);
  }
});

test("booth input strips unknown keys and falls back to waterfall without dropping photos", () => {
  const normalized = normalizeWishInput(
    validInput({
      booth: {
        ...boothSettings(),
        caption: "  A short caption  ",
        ipHash: "secret-hash",
        manageToken: "secret-token",
      },
    }),
  );
  assert.deepEqual(Object.keys(normalized.booth ?? {}).sort(), [
    "caption",
    "focus",
    "paper",
    "style",
  ]);
  assert.equal(normalized.booth?.caption, "A short caption");
  assert.equal(
    JSON.stringify(normalized.booth).includes("secret"),
    false,
  );
  assert.equal("ipHash" in normalized, false);
  assert.equal("manageToken" in normalized, false);

  for (const photoUrls of [
    [PHOTO_A, PHOTO_B],
    [PHOTO_A, PHOTO_B, PHOTO_C, PHOTO_D],
  ]) {
    const otherCount = normalizeWishInput(validInput({ photoUrls }));
    assert.equal(otherCount.booth, null);
    assert.deepEqual(
      otherCount.photos.map((photo) => photo.url),
      photoUrls,
      "photos are never dropped or reordered",
    );
  }
});

test("sanitizeBooth and activeBooth keep legacy and other-count wishes on the waterfall", () => {
  assert.equal(sanitizeBooth(undefined), null);
  assert.equal(sanitizeBooth(null), null);
  assert.equal(sanitizeBooth({ style: "classic" }), null);
  assert.equal(sanitizeBooth(boothSettings({ caption: "x".repeat(BOOTH_CAPTION_MAX + 1) })), null);
  assert.deepEqual(sanitizeBooth(boothSettings({ caption: "  kept  " })), {
    ...boothSettings(),
    caption: "  kept  ",
  });
  assert.deepEqual(sanitizeBooth(boothSettings()), boothSettings());

  assert.equal(usesVintageBooth({ photos: [PHOTO_A, PHOTO_B] }), false);
  assert.equal(
    usesVintageBooth({ photos: [PHOTO_A, PHOTO_B, PHOTO_C, PHOTO_D], booth: boothSettings() }),
    false,
  );
  assert.equal(usesVintageBooth({ photos: THREE }), false);
  assert.equal(usesVintageBooth({ photos: THREE, booth: boothSettings() }), true);
  assert.equal(activeBooth({ photos: THREE, booth: boothSettings() })?.style, "polaroid");
});

let tempDir = "";
let originalDataDir: string | undefined;

beforeEach(async () => {
  originalDataDir = process.env.WISH_DATA_DIR;
  tempDir = await mkdtemp(path.join(os.tmpdir(), "wishbooth-booth-"));
  process.env.WISH_DATA_DIR = tempDir;
});

afterEach(async () => {
  if (originalDataDir === undefined) delete process.env.WISH_DATA_DIR;
  else process.env.WISH_DATA_DIR = originalDataDir;
  await rm(tempDir, { recursive: true, force: true });
});

function createData(overrides: Partial<CreateWishData> = {}): CreateWishData {
  return {
    slug: "booth1234567",
    vibe: "romantic",
    language: "en",
    recipientName: "Maya",
    senderName: "",
    messageParagraphs: ["First paragraph."],
    photos: THREE.map((url, index) => ({
      url,
      label: `label ${index + 1}`,
      side: (["left", "right", "center"] as const)[index],
    })),
    videoUrl: null,
    coverUrl: PHOTO_A,
    musicId: null,
    booth: boothSettings(),
    manageTokenHash: "hash-booth",
    ipHash: null,
    ...overrides,
  };
}

function updateData(overrides: Partial<UpdateWishData> = {}): UpdateWishData {
  return {
    vibe: "romantic",
    language: "en",
    recipientName: "Maya Updated",
    senderName: "",
    messageParagraphs: ["Updated paragraph."],
    photos: createData().photos,
    videoUrl: null,
    coverUrl: PHOTO_A,
    musicId: null,
    booth: boothSettings({
      style: "minimal",
      paper: "sage",
      caption: "Updated caption",
      focus: [0.9, 0.1, 0.5],
    }),
    ...overrides,
  };
}

test("local store creates, reopens and edits booth settings in photo order", async () => {
  const store = createLocalStore();
  const created = await store.createWish(createData());
  assert.deepEqual(created.booth, boothSettings());
  assert.deepEqual(created.photos.map((photo) => photo.url), THREE);

  const onDisk = JSON.parse(
    await readFile(path.join(tempDir, "wishes", "booth1234567.json"), "utf8"),
  ) as WishRecord;
  assert.deepEqual(onDisk.booth, boothSettings());

  const reopened = await store.getWishBySlug("booth1234567");
  assert.deepEqual(reopened?.booth, boothSettings());
  assert.deepEqual(reopened?.photos.map((photo) => photo.url), THREE);
  assert.deepEqual(
    (await store.getWishByManageTokenHash("hash-booth"))?.booth,
    boothSettings(),
  );

  const updated = await store.updateWish("booth1234567", updateData());
  assert.deepEqual(updated?.booth, updateData().booth);
  assert.deepEqual(updated?.photos.map((photo) => photo.url), THREE);
  assert.deepEqual((await store.getWishBySlug("booth1234567"))?.booth, updateData().booth);

  const cleared = await store.updateWish(
    "booth1234567",
    updateData({ booth: null }),
  );
  assert.equal(cleared?.booth, null);
  assert.equal((await store.getWishBySlug("booth1234567"))?.booth, null);

  const legacyFile = path.join(tempDir, "wishes", "legacy987654.json");
  await mkdir(path.dirname(legacyFile), { recursive: true });
  const legacyRecord = { ...created, slug: "legacy987654" };
  delete (legacyRecord as Partial<WishRecord>).booth;
  await writeFile(legacyFile, JSON.stringify(legacyRecord), "utf8");
  const legacy = await store.getWishBySlug("legacy987654");
  assert.equal(legacy?.booth, null);
  assert.equal(legacy ? usesVintageBooth(legacy) : true, false);
});

function recordFrom(data: CreateWishData): WishRecord {
  const { friendsWishes, ...fields } = data;
  const record: WishRecord = {
    ...fields,
    id: "id",
    manageTokenHash: data.manageTokenHash,
    ipHash: data.ipHash,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  if (Array.isArray(friendsWishes)) record.friendsWishes = friendsWishes;
  return record;
}

test("per-photo focus stays ordered and crops from the chosen side", () => {
  const focus = [0.1, 0.5, 0.9] as BoothFocus;
  const booths = boothSettings({ focus });
  const record = createData({ booth: booths });
  const publicWish = toPublicWish(recordFrom(record));
  assert.deepEqual(publicWish.booth?.focus, focus);
  assert.deepEqual(publicWish.photos.map((photo) => photo.url), THREE);
  const top = sourceCrop(1000, 1200, 0.1, 0.1);
  const bottom = sourceCrop(1000, 1200, 0.9, 0.9);
  assert.ok(top.y < bottom.y);
  assert.ok(Math.abs((bottom.y - top.y) - (1200 - top.height) * 0.8) < 1e-6);
});

test("old records and other photo counts map to waterfall through toPublicWish", () => {
  const old = recordFrom(createData());
  delete (old as Partial<WishRecord>).booth;
  const oldPublic = toPublicWish(old);
  assert.equal(oldPublic.booth, null);
  assert.equal(usesVintageBooth(oldPublic), false);

  const fourPhotos = [PHOTO_A, PHOTO_B, PHOTO_C, PHOTO_D].map((url, index) => ({
    url,
    label: `label ${index + 1}`,
    side: (["left", "right", "center", "left"] as const)[index],
  }));
  const otherCount = toPublicWish({
    ...old,
    photos: fourPhotos,
    booth: boothSettings(),
  });
  assert.equal(otherCount.booth, null);
  assert.deepEqual(otherCount.photos.map((photo) => photo.url), [PHOTO_A, PHOTO_B, PHOTO_C, PHOTO_D]);
  assert.equal(usesVintageBooth(otherCount), false);

  const active = toPublicWish({ ...old, booth: boothSettings() });
  assert.deepEqual(active.booth, boothSettings());
  assert.equal("manageTokenHash" in active, false);
  assert.equal("ipHash" in active, false);
  assert.equal("id" in active, false);
});

function fakeSupabase(initialRow: Record<string, unknown> | null) {
  const calls: Array<{ op: "insert" | "update"; payload: Record<string, unknown> }> = [];
  let row = initialRow;
  const client = {
    from() {
      return {
        insert(payload: Record<string, unknown>) {
          calls.push({ op: "insert", payload });
          row = { ...(row ?? {}), ...payload };
          return {
            select() {
              return { single: async () => ({ data: row, error: null }) };
            },
          };
        },
        update(payload: Record<string, unknown>) {
          calls.push({ op: "update", payload });
          row = row ? { ...row, ...payload } : null;
          return {
            eq() {
              return {
                select() {
                  return { maybeSingle: async () => ({ data: row, error: null }) };
                },
              };
            },
          };
        },
        select() {
          return {
            eq() {
              return { maybeSingle: async () => ({ data: row, error: null }) };
            },
          };
        },
      };
    },
  };
  return { client: client as unknown as SupabaseClient, calls };
}

function supabaseRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    slug: "booth1234567",
    vibe: "romantic",
    language: "en",
    recipient_name: "Maya",
    sender_name: "",
    message_paragraphs: ["Hello"],
    photos: createData().photos,
    video_url: null,
    cover_url: PHOTO_A,
    music_id: null,
    music_url: null,
    song_url: null,
    friends_wishes: null,
    manage_token_hash: "hash",
    ip_hash: null,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

test("Supabase store maps booth settings both ways and defaults legacy rows to waterfall", async () => {
  const legacy = fakeSupabase(supabaseRow());
  const legacyStore = createSupabaseStore(undefined, legacy.client);
  const legacyRecord = await legacyStore.getWishBySlug("booth1234567");
  assert.equal(legacyRecord?.booth, null);
  assert.equal(legacyRecord ? usesVintageBooth(legacyRecord) : true, false);

  const active = fakeSupabase(supabaseRow({ booth: boothSettings() }));
  const activeStore = createSupabaseStore(undefined, active.client);
  const activeRecord = await activeStore.getWishBySlug("booth1234567");
  assert.deepEqual(activeRecord?.booth, boothSettings());
  assert.deepEqual(toPublicWish(activeRecord as WishRecord).booth, boothSettings());

  const created = await activeStore.createWish(createData());
  assert.deepEqual(created.booth, boothSettings());
  assert.deepEqual(active.calls[0]?.payload.booth, boothSettings());

  const updated = await activeStore.updateWish("booth1234567", updateData());
  assert.deepEqual(updated?.booth, updateData().booth);
  assert.deepEqual(active.calls[1]?.payload.booth, updateData().booth);

  const cleared = await activeStore.updateWish(
    "booth1234567",
    updateData({ booth: null }),
  );
  assert.equal(cleared?.booth, null);
  assert.equal(active.calls[2]?.payload.booth, null);
});

test("journey treats the vintage booth as one photo step and keeps waterfall navigation unchanged", () => {
  const boothWish: Wish = {
    slug: "booth1234567",
    vibe: "romantic",
    language: "en",
    recipientName: "Maya",
    senderName: "",
    messageParagraphs: ["First paragraph.", "Second paragraph."],
    photos: THREE.map((url, index) => ({
      url,
      label: `label ${index + 1}`,
      side: (["left", "right", "center"] as const)[index],
    })),
    videoUrl: null,
    coverUrl: PHOTO_A,
    musicId: "romantic-bloom",
    booth: boothSettings(),
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };

  assert.deepEqual(journeyParts(boothWish), ["photos", "letter", "flower", "song"]);
  const start = initialJourneyState(boothWish);
  assert.equal(start.part, "photos");
  assert.equal(start.photoRevealed, 0);
  const completedPhotos = journeyNext(boothWish, start);
  assert.equal(completedPhotos.part, "photos");
  assert.equal(completedPhotos.photoRevealed, 3);
  assert.equal(journeyBack(boothWish, completedPhotos), completedPhotos);
  const letter = journeyNext(boothWish, completedPhotos);
  assert.equal(letter.part, "letter");
  assert.equal(journeyBack(boothWish, letter).photoRevealed, 3);

  // A strip whose photos cannot load can still reach the letter.
  const skippedFromStart = journeySkipPhotos(boothWish, start);
  assert.equal(skippedFromStart.part, "letter");
  assert.equal(skippedFromStart.photoRevealed, 3);
  assert.equal(journeySkipPhotos(boothWish, completedPhotos).part, "letter");
  assert.equal(journeySkipPhotos(boothWish, letter), letter);

  const legacyWish: Wish = { ...boothWish, booth: null };
  const legacySteps = [initialJourneyState(legacyWish)];
  for (let i = 0; i < 3; i++) {
    legacySteps.push(journeyNext(legacyWish, legacySteps[legacySteps.length - 1]));
  }
  assert.deepEqual(
    legacySteps.map((state) => state.photoRevealed),
    [0, 1, 2, 3],
  );
  assert.equal(journeyBack(legacyWish, legacySteps[3]).photoRevealed, 2);
});

test("in-memory booth handoff preserves photo order and settings until consumed", () => {
  const blobs = [new Blob(["one"]), new Blob(["two"]), new Blob(["three"])];
  setBoothHandoff({ photos: blobs, booth: boothSettings() });
  const taken = takeBoothHandoff();
  assert.equal(taken?.photos.length, 3);
  assert.deepEqual(taken?.booth.focus, [0.2, 0.5, 0.8]);
  assert.equal(takeBoothHandoff(), null);
});

test("booth strip drag and release helpers match tap, pull and reduced-motion rules", () => {
  assert.ok(Math.abs(dragPull(0.2, 50, 200) - 0.45) < 1e-9);
  assert.equal(dragPull(0.9, 100, 200), 1);
  assert.equal(dragPull(0.1, -100, 200), 0);
  assert.equal(dragPull(0.2, 50, 0), 0.2);
  assert.equal(releasePull(0.2, 3, false), 1);
  assert.equal(releasePull(BOOTH_PULL_TO, 40, false), 1);
  assert.equal(releasePull(BOOTH_PULL_TO - 0.01, 40, false), BOOTH_AUTO_PULL);
  assert.equal(releasePull(0.1, 0, true), 1);
});

test("recipient booth copy is complete in English and Burmese", () => {
  for (const locale of LOCALES) {
    const copy = BOOTH_COPY[locale];
    for (const [key, value] of Object.entries(copy)) {
      assert.ok(value.trim().length > 0, `${locale}.${key}`);
      if (locale === "my") assert.match(value, MYANMAR_SCRIPT, `${locale}.${key}`);
    }
    assert.equal(fillBoothCopy(copy.counting, 3).includes("3"), true);
  }
  assert.notDeepEqual(BOOTH_COPY.en, BOOTH_COPY.my);
});

test("booth experience accepts every value independently of print style and defaults old records to vintage", () => {
  for (const experience of BOOTH_EXPERIENCES) {
    for (const style of STYLE_IDS) {
      const normalized = normalizeWishInput(
        validInput({ booth: boothSettings({ style, experience }) }),
      );
      assert.equal(normalized.booth?.style, style);
      assert.equal(normalized.booth?.experience, experience);
      assert.equal(boothExperience(normalized.booth), experience);
    }
  }

  const legacy = normalizeWishInput(validInput({ booth: boothSettings() }));
  assert.equal(Boolean(legacy.booth && "experience" in legacy.booth), false);
  assert.equal(boothExperience(legacy.booth), "vintage");
  assert.equal(boothExperience(null), "vintage");

  for (const experience of BOOTH_EXPERIENCES) {
    const settings = boothSettings({ experience });
    assert.deepEqual(sanitizeBooth(settings), settings);
    assert.equal(
      boothExperience(activeBooth({ photos: THREE, booth: settings })),
      experience,
    );
  }
  assert.deepEqual(sanitizeBooth(boothSettings()), boothSettings());
  assert.equal(
    boothExperience(activeBooth({ photos: THREE, booth: boothSettings() })),
    "vintage",
  );

  for (const bad of ["instant", "", null, 3, {}]) {
    const booth = { ...boothSettings(), experience: bad };
    assert.equal(wishInputSchema.safeParse(validInput({ booth })).success, false);
    expectInvalid(() => normalizeWishInput(validInput({ booth })), String(bad));
    assert.equal(sanitizeBooth(booth), null, String(bad));
  }

  for (const photoUrls of [
    [PHOTO_A, PHOTO_B],
    [PHOTO_A, PHOTO_B, PHOTO_C, PHOTO_D],
  ]) {
    const otherCount = normalizeWishInput(
      validInput({ photoUrls, booth: boothSettings({ experience: "polaroid" }) }),
    );
    assert.equal(otherCount.booth, null);
  }
});

test("local store roundtrips booth experience and keeps legacy booth records on vintage", async () => {
  const store = createLocalStore();
  const scrapbook = boothSettings({ style: "minimal", experience: "scrapbook" });
  const created = await store.createWish(createData({ booth: scrapbook }));
  assert.deepEqual(created.booth, scrapbook);

  const onDisk = JSON.parse(
    await readFile(path.join(tempDir, "wishes", "booth1234567.json"), "utf8"),
  ) as WishRecord;
  assert.deepEqual(onDisk.booth, scrapbook);

  const reopened = await store.getWishBySlug("booth1234567");
  assert.deepEqual(reopened?.booth, scrapbook);
  assert.equal(
    boothExperience(activeBooth(reopened as WishRecord)),
    "scrapbook",
  );

  const polaroid = boothSettings({ style: "classic", experience: "polaroid" });
  const updated = await store.updateWish(
    "booth1234567",
    updateData({ booth: polaroid }),
  );
  assert.deepEqual(updated?.booth, polaroid);
  assert.deepEqual(
    (await store.getWishByManageTokenHash("hash-booth"))?.booth,
    polaroid,
  );

  const legacyFile = path.join(tempDir, "wishes", "legacybooth1.json");
  await mkdir(path.dirname(legacyFile), { recursive: true });
  await writeFile(
    legacyFile,
    JSON.stringify({ ...created, slug: "legacybooth1", booth: boothSettings() }),
    "utf8",
  );
  const legacy = await store.getWishBySlug("legacybooth1");
  assert.equal(Boolean(legacy?.booth && "experience" in legacy.booth), false);
  assert.equal(boothExperience(activeBooth(legacy as WishRecord)), "vintage");
});

test("Supabase store roundtrips booth experience and defaults legacy rows to vintage", async () => {
  const legacy = fakeSupabase(supabaseRow({ booth: boothSettings() }));
  const legacyRecord = await createSupabaseStore(
    undefined,
    legacy.client,
  ).getWishBySlug("booth1234567");
  assert.equal(
    boothExperience(activeBooth(legacyRecord as WishRecord)),
    "vintage",
  );

  const active = fakeSupabase(supabaseRow());
  const store = createSupabaseStore(undefined, active.client);
  const scrapbook = boothSettings({ experience: "scrapbook" });
  const created = await store.createWish(createData({ booth: scrapbook }));
  assert.deepEqual(created.booth, scrapbook);
  assert.deepEqual(active.calls[0]?.payload.booth, scrapbook);

  const polaroid = boothSettings({ style: "classic", experience: "polaroid" });
  const updated = await store.updateWish(
    "booth1234567",
    updateData({ booth: polaroid }),
  );
  assert.deepEqual(updated?.booth, polaroid);
  assert.deepEqual(active.calls[1]?.payload.booth, polaroid);

  const row = fakeSupabase(supabaseRow({ booth: polaroid }));
  const rowRecord = await createSupabaseStore(undefined, row.client).getWishBySlug(
    "booth1234567",
  );
  assert.deepEqual(rowRecord?.booth, polaroid);
  assert.equal(
    boothExperience(activeBooth(rowRecord as WishRecord)),
    "polaroid",
  );

  const invalid = fakeSupabase(
    supabaseRow({ booth: { ...boothSettings(), experience: "bogus" } }),
  );
  const invalidRecord = await createSupabaseStore(
    undefined,
    invalid.client,
  ).getWishBySlug("booth1234567");
  assert.equal(invalidRecord?.booth, null);
});

test("journey treats polaroid and scrapbook as one photo step like the vintage booth", () => {
  for (const experience of ["polaroid", "scrapbook"] as const) {
    const wish: Wish = {
      slug: "booth1234567",
      vibe: "romantic",
      language: "en",
      recipientName: "Maya",
      senderName: "",
      messageParagraphs: ["First paragraph.", "Second paragraph."],
      photos: THREE.map((url, index) => ({
        url,
        label: `label ${index + 1}`,
        side: (["left", "right", "center"] as const)[index],
      })),
      videoUrl: null,
      coverUrl: PHOTO_A,
      musicId: "romantic-bloom",
      booth: boothSettings({ experience }),
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    assert.deepEqual(journeyParts(wish), ["photos", "letter", "flower", "song"]);
    const start = initialJourneyState(wish);
    assert.equal(journeyBack(wish, start), start);
    const complete = journeyNext(wish, start);
    assert.equal(complete.part, "photos");
    assert.equal(complete.photoRevealed, 3);
    assert.equal(journeyBack(wish, complete), complete);
    const letter = journeyNext(wish, complete);
    assert.equal(letter.part, "letter");
    assert.equal(journeyBack(wish, letter).photoRevealed, 3);
    assert.equal(journeySkipPhotos(wish, start).part, "letter");
  }
});

test("booth experience copy titles and placeholders work in English and Burmese", () => {
  for (const locale of LOCALES) {
    const copy = BOOTH_COPY[locale];
    assert.equal(boothExperienceTitle(copy), copy.title);
    assert.equal(boothExperienceTitle(copy, "vintage"), copy.title);
    assert.equal(boothExperienceTitle(copy, "polaroid"), copy.polaroidTitle);
    assert.equal(boothExperienceTitle(copy, "scrapbook"), copy.scrapbookTitle);
    assert.notEqual(copy.polaroidTitle, copy.title);
    assert.notEqual(copy.scrapbookTitle, copy.title);
    for (const template of [
      copy.polaroidHint,
      copy.polaroidShutter,
      copy.polaroidDeveloping,
      copy.polaroidPhotoAlt,
      copy.scrapbookPage,
      copy.scrapbookPhotoAlt,
    ]) {
      const filled = fillBoothCopy(template, 2);
      assert.equal(filled.includes("{n}"), false, `${locale}: ${template}`);
      assert.equal(filled.includes("2"), true, `${locale}: ${template}`);
    }
  }
});
