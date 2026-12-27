import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getUiCopy } from "../src/lib/i18n";
import {
  ANNIVERSARY_COPY,
  getOgFallbackText,
  getWishTitle,
  isOccasion,
  normalizeOccasion,
  OCCASION_IDS,
  type OccasionVibeCopy,
} from "../src/lib/occasions";
import { SEED_WISHES } from "../src/lib/seed";
import { createLocalStore } from "../src/lib/store/local";
import { createSupabaseStore } from "../src/lib/store/supabase";
import type { CreateWishData, UpdateWishData } from "../src/lib/store/types";
import type { Locale, Occasion, VibeId } from "../src/lib/types";
import {
  MAX_PARAGRAPHS,
  MESSAGE_MAX_CHARS,
  MIN_PARAGRAPHS,
  PARAGRAPH_MAX_CHARS,
  WishInputError,
  normalizeWishInput,
  splitMessageParagraphs,
} from "../src/lib/validation";
import { getStarterMessages, getVibeCopy, VIBES } from "../src/lib/vibes";

const PHOTO_A = "/api/media/11111111-1111-4111-8111-111111111111-photo.jpg";
const PHOTO_B = "/api/media/22222222-2222-4222-8222-222222222222-photo.png";
const VIBES_LIST: VibeId[] = ["romantic", "bestie"];
const LOCALES: Locale[] = ["en", "my"];
const OCCASIONS: Occasion[] = ["birthday", "anniversary"];
const MYANMAR_SCRIPT = /[\u1000-\u109F]/;
const BIRTHDAY_ONLY =
  /birthday|cake|candle|blow out|မွေးနေ့|ကိတ်မုန့်|ဖယောင်းတိုင်/i;
const OCCASION_COPY_KEYS: Array<keyof OccasionVibeCopy> = [
  "introTitle",
  "introSubtitle",
  "letterWord",
  "readLetter",
  "closingTitle",
  "closingLines",
  "sentimentalLines",
  "metaDescription",
];

function validInput(overrides: Record<string, unknown> = {}) {
  return {
    vibe: "romantic",
    language: "en",
    recipientName: "Maya",
    message: "Happy day!\n\nHave a wonderful time.",
    photoUrls: [PHOTO_A, PHOTO_B],
    ...overrides,
  };
}

function createData(overrides: Partial<CreateWishData> = {}): CreateWishData {
  return {
    slug: "abc234def567",
    vibe: "romantic",
    language: "en",
    recipientName: "Maya",
    senderName: "",
    messageParagraphs: ["First paragraph."],
    photos: [
      { url: PHOTO_A, label: "our memory", side: "left" },
      { url: PHOTO_B, label: "sweet moments", side: "right" },
    ],
    videoUrl: null,
    coverUrl: PHOTO_A,
    musicId: null,
    manageTokenHash: "hash-one",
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
    ...overrides,
  };
}

test("occasion helpers default missing or unknown values to birthday", () => {
  assert.deepEqual([...OCCASION_IDS], ["birthday", "anniversary"]);
  assert.equal(normalizeOccasion(undefined), "birthday");
  assert.equal(normalizeOccasion(null), "birthday");
  assert.equal(normalizeOccasion("wedding"), "birthday");
  assert.equal(normalizeOccasion("anniversary"), "anniversary");
  assert.equal(isOccasion("birthday"), true);
  assert.equal(isOccasion("anniversary"), true);
  assert.equal(isOccasion("wedding"), false);
});

test("normalizeWishInput defaults absent occasion to birthday and accepts anniversary independently of vibe and language", () => {
  const omitted = normalizeWishInput(validInput());
  assert.equal(omitted.occasion, "birthday");

  const explicitBirthday = normalizeWishInput(
    validInput({ occasion: "birthday" }),
  );
  assert.equal(explicitBirthday.occasion, "birthday");

  for (const vibe of VIBES_LIST) {
    for (const language of LOCALES) {
      for (const occasion of OCCASIONS) {
        const normalized = normalizeWishInput(
          validInput({ vibe, language, occasion }),
        );
        assert.equal(normalized.vibe, vibe);
        assert.equal(normalized.language, language);
        assert.equal(normalized.occasion, occasion);
      }
    }
  }
});

test("normalizeWishInput rejects invalid explicit occasion values", () => {
  for (const occasion of [null, "wedding", "Birthday", "ANNIVERSARY", "", "  ", 0, true, ["anniversary"]]) {
    assert.throws(
      () => normalizeWishInput(validInput({ occasion })),
      (error: unknown) => {
        assert.ok(error instanceof WishInputError);
        assert.equal(error.code, "invalid_input");
        return true;
      },
      JSON.stringify(occasion),
    );
  }
});

test("anniversary copy covers both vibes and languages without birthday-only wording", () => {
  for (const vibe of VIBES_LIST) {
    for (const locale of LOCALES) {
      const birthday = getVibeCopy(vibe, locale, "birthday");
      const anniversary = getVibeCopy(vibe, locale, "anniversary");
      assert.equal(birthday, VIBES[vibe].copy[locale]);
      assert.equal(getVibeCopy(vibe, locale), birthday);
      assert.notEqual(anniversary, birthday);

      for (const key of OCCASION_COPY_KEYS) {
        assert.deepEqual(
          anniversary[key],
          ANNIVERSARY_COPY[vibe][locale][key],
          `${vibe}.${locale}.${key}`,
        );
        assert.notDeepEqual(
          anniversary[key],
          birthday[key],
          `${vibe}.${locale}.${key} differs from birthday`,
        );
      }

      assert.doesNotMatch(
        JSON.stringify(anniversary),
        BIRTHDAY_ONLY,
        `${vibe}.${locale} anniversary copy has no birthday wording`,
      );
      assert.match(anniversary.closingTitle, /\{name\}/);
      const nameCount =
        anniversary.sentimentalLines.join(" ").match(/\{name\}/g)?.length ?? 0;
      assert.equal(nameCount, 1, `${vibe}.${locale} sentimental {name}`);

      if (locale === "my") {
        for (const key of OCCASION_COPY_KEYS) {
          const value = anniversary[key];
          const texts = Array.isArray(value) ? value : [value];
          for (const text of texts) {
            assert.match(text, MYANMAR_SCRIPT, `${vibe}.my.${key}`);
          }
        }
      }
    }
  }

  // Unknown locale/vibe fallbacks still resolve anniversary copy.
  assert.equal(
    getVibeCopy("romantic", "fr" as Locale, "anniversary"),
    getVibeCopy("romantic", "en", "anniversary"),
  );
  assert.equal(
    getVibeCopy("unknown" as VibeId, "en", "anniversary"),
    getVibeCopy("romantic", "en", "anniversary"),
  );
});

test("anniversary starter messages cover both vibes and languages without birthday-only wording", () => {
  for (const vibe of VIBES_LIST) {
    for (const locale of LOCALES) {
      const birthday = getStarterMessages(vibe, locale, "birthday");
      assert.deepEqual(birthday, VIBES[vibe].defaultMessages[locale]);
      const anniversary = getStarterMessages(vibe, locale, "anniversary");
      assert.equal(anniversary.length, 3);
      assert.notDeepEqual(anniversary, birthday);

      for (const message of anniversary) {
        assert.doesNotMatch(message, BIRTHDAY_ONLY);
        assert.ok(message.length <= MESSAGE_MAX_CHARS);
        if (locale === "my") assert.match(message, MYANMAR_SCRIPT);
        const paragraphs = splitMessageParagraphs(message);
        assert.ok(
          paragraphs.length >= MIN_PARAGRAPHS &&
            paragraphs.length <= MAX_PARAGRAPHS,
        );
        for (const paragraph of paragraphs) {
          assert.ok(paragraph.length <= PARAGRAPH_MAX_CHARS);
        }
      }
    }
    assert.notDeepEqual(
      getStarterMessages(vibe, "en", "anniversary"),
      getStarterMessages(vibe, "my", "anniversary"),
    );
  }
  assert.notDeepEqual(
    getStarterMessages("romantic", "en", "anniversary"),
    getStarterMessages("bestie", "en", "anniversary"),
  );
});

test("link titles, OG fallback text and share copy follow the occasion", () => {
  assert.equal(getWishTitle("birthday", "Maya"), "Happy Birthday Maya ♥");
  assert.equal(getWishTitle("anniversary", "Maya"), "Happy Anniversary Maya ♥");
  assert.equal(getOgFallbackText("birthday"), "Happy Birthday ♥");
  assert.equal(getOgFallbackText("anniversary"), "Happy Anniversary ♥");

  for (const locale of LOCALES) {
    const copy = getUiCopy(locale);
    assert.doesNotMatch(copy.shareTitleAnniversary, BIRTHDAY_ONLY);
    assert.match(copy.shareTitleAnniversary, /\{name\}/);
    if (locale === "my") assert.match(copy.shareTitleAnniversary, MYANMAR_SCRIPT);
  }
});

test("seeds default to birthday explicitly", () => {
  for (const slug of ["sample-wish", "myat-noe"]) {
    assert.equal(SEED_WISHES[slug].occasion, "birthday", slug);
  }
});

let tempDir = "";
let originalDataDir: string | undefined;

beforeEach(async () => {
  originalDataDir = process.env.WISH_DATA_DIR;
  tempDir = await mkdtemp(path.join(os.tmpdir(), "wishbooth-occasion-"));
  process.env.WISH_DATA_DIR = tempDir;
});

afterEach(async () => {
  if (originalDataDir === undefined) delete process.env.WISH_DATA_DIR;
  else process.env.WISH_DATA_DIR = originalDataDir;
  await rm(tempDir, { recursive: true, force: true });
});

test("local store carries occasion, defaults absent values and reads legacy files as birthday", async () => {
  const store = createLocalStore();

  const legacyCreated = await store.createWish(createData());
  assert.equal(legacyCreated.occasion, "birthday");
  const legacyDisk = JSON.parse(
    await readFile(path.join(tempDir, "wishes", "abc234def567.json"), "utf8"),
  ) as Record<string, unknown>;
  assert.equal(legacyDisk.occasion, "birthday");

  const anniversary = await store.createWish(
    createData({ slug: "anniv234def5", occasion: "anniversary" }),
  );
  assert.equal(anniversary.occasion, "anniversary");
  assert.equal(
    (await store.getWishBySlug("anniv234def5"))?.occasion,
    "anniversary",
  );
  assert.equal(
    (await store.getWishByManageTokenHash("hash-one"))?.occasion,
    "birthday",
  );

  const updated = await store.updateWish(
    "abc234def567",
    updateData({ occasion: "anniversary" }),
  );
  assert.equal(updated?.occasion, "anniversary");
  assert.equal((await store.getWishBySlug("abc234def567"))?.occasion, "anniversary");

  const reset = await store.updateWish("abc234def567", updateData());
  assert.equal(reset?.occasion, "birthday");

  // A legacy JSON file written before the occasion column existed.
  const legacyFile = path.join(tempDir, "wishes", "legacy123456.json");
  await mkdir(path.dirname(legacyFile), { recursive: true });
  const legacyRecord = { ...(await store.getWishBySlug("abc234def567")) };
  delete legacyRecord.occasion;
  await writeFile(legacyFile, JSON.stringify(legacyRecord), "utf8");
  assert.equal((await store.getWishBySlug("legacy123456"))?.occasion, "birthday");
});

function fakeSupabase(initialRow: Record<string, unknown> | null) {
  // Minimal test double for the Supabase query chain used by the adapter.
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
    slug: "abc234def567",
    vibe: "romantic",
    language: "en",
    recipient_name: "Maya",
    sender_name: "",
    message_paragraphs: ["Hello"],
    photos: [],
    video_url: null,
    cover_url: null,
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

test("Supabase store maps occasion both ways and defaults legacy rows to birthday", async () => {
  const legacy = fakeSupabase(supabaseRow());
  const legacyStore = createSupabaseStore(undefined, legacy.client);
  assert.equal((await legacyStore.getWishBySlug("abc234def567"))?.occasion, "birthday");

  const anniversaryRow = fakeSupabase(supabaseRow({ occasion: "anniversary" }));
  const anniversaryStore = createSupabaseStore(undefined, anniversaryRow.client);
  assert.equal(
    (await anniversaryStore.getWishBySlug("abc234def567"))?.occasion,
    "anniversary",
  );

  const created = await anniversaryStore.createWish(
    createData({ occasion: "anniversary" }),
  );
  assert.equal(created.occasion, "anniversary");
  assert.equal(anniversaryRow.calls[0]?.payload.occasion, "anniversary");

  const defaultCreated = await anniversaryStore.createWish(createData());
  assert.equal(defaultCreated.occasion, "birthday");
  assert.equal(anniversaryRow.calls[1]?.payload.occasion, "birthday");

  const updated = await anniversaryStore.updateWish(
    "abc234def567",
    updateData({ occasion: "anniversary" }),
  );
  assert.equal(updated?.occasion, "anniversary");
  assert.equal(anniversaryRow.calls[2]?.payload.occasion, "anniversary");

  const reset = await anniversaryStore.updateWish(
    "abc234def567",
    updateData(),
  );
  assert.equal(reset?.occasion, "birthday");
  assert.equal(anniversaryRow.calls[3]?.payload.occasion, "birthday");
});
