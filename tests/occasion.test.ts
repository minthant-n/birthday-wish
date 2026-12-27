import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getOccasionLabel,
  getShareTitleCopy,
  getUiCopy,
} from "../src/lib/i18n";
import {
  ANNIVERSARY_COPY,
  ANNIVERSARY_DEFAULT_MESSAGES,
  getOgFallbackText,
  getWishTitle,
  isOccasion,
  normalizeOccasion,
  OCCASION_COPY,
  OCCASION_DEFAULT_MESSAGES,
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
const OCCASIONS: Occasion[] = [
  "birthday",
  "anniversary",
  "valentine",
  "graduation",
  "friendship",
  "just-because",
];
const NON_BIRTHDAY_OCCASIONS = OCCASIONS.filter(
  (occasion): occasion is Exclude<Occasion, "birthday"> =>
    occasion !== "birthday",
);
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
  assert.deepEqual([...OCCASION_IDS], [
    "birthday",
    "anniversary",
    "valentine",
    "graduation",
    "friendship",
    "just-because",
  ]);
  assert.equal(normalizeOccasion(undefined), "birthday");
  assert.equal(normalizeOccasion(null), "birthday");
  assert.equal(normalizeOccasion("wedding"), "birthday");
  assert.equal(normalizeOccasion("valentines"), "birthday");
  for (const occasion of OCCASIONS) {
    assert.equal(normalizeOccasion(occasion), occasion, occasion);
    assert.equal(isOccasion(occasion), true, occasion);
  }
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
  for (const occasion of [null, "wedding", "valentines", "just because", "Birthday", "ANNIVERSARY", "Just-Because", "", "  ", 0, true, ["anniversary"]]) {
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

test("every non-birthday occasion covers both vibes and languages without birthday-only wording", () => {
  assert.equal(ANNIVERSARY_COPY, OCCASION_COPY.anniversary);
  for (const vibe of VIBES_LIST) {
    for (const locale of LOCALES) {
      const birthday = getVibeCopy(vibe, locale, "birthday");
      assert.equal(birthday, VIBES[vibe].copy[locale]);
      assert.equal(getVibeCopy(vibe, locale), birthday);

      for (const occasion of NON_BIRTHDAY_OCCASIONS) {
        const copy = getVibeCopy(vibe, locale, occasion);
        const label = `${vibe}.${locale}.${occasion}`;
        assert.notEqual(copy, birthday, label);

        for (const key of OCCASION_COPY_KEYS) {
          assert.deepEqual(
            copy[key],
            OCCASION_COPY[occasion][vibe][locale][key],
            `${label}.${key}`,
          );
          assert.notDeepEqual(
            copy[key],
            birthday[key],
            `${label}.${key} differs from birthday`,
          );
        }

        assert.doesNotMatch(
          JSON.stringify(copy),
          BIRTHDAY_ONLY,
          `${label} copy has no birthday wording`,
        );
        assert.match(copy.closingTitle, /\{name\}/, `${label}.closingTitle`);
        const nameCount =
          copy.sentimentalLines.join(" ").match(/\{name\}/g)?.length ?? 0;
        assert.equal(nameCount, 1, `${label} sentimental {name}`);

        if (locale === "my") {
          for (const key of OCCASION_COPY_KEYS) {
            const value = copy[key];
            const texts = Array.isArray(value) ? value : [value];
            for (const text of texts) {
              assert.match(text, MYANMAR_SCRIPT, `${label}.${key}`);
            }
          }
        }
      }
    }
  }

  // Unknown locale/vibe fallbacks still resolve each non-birthday copy.
  for (const occasion of NON_BIRTHDAY_OCCASIONS) {
    assert.equal(
      getVibeCopy("romantic", "fr" as Locale, occasion),
      getVibeCopy("romantic", "en", occasion),
    );
    assert.equal(
      getVibeCopy("unknown" as VibeId, "en", occasion),
      getVibeCopy("romantic", "en", occasion),
    );
  }
});

test("every non-birthday occasion has starter messages for both vibes and languages without birthday-only wording", () => {
  assert.equal(ANNIVERSARY_DEFAULT_MESSAGES, OCCASION_DEFAULT_MESSAGES.anniversary);
  for (const occasion of NON_BIRTHDAY_OCCASIONS) {
    for (const vibe of VIBES_LIST) {
      for (const locale of LOCALES) {
        const label = `${occasion}.${vibe}.${locale}`;
        const birthday = getStarterMessages(vibe, locale, "birthday");
        assert.deepEqual(birthday, VIBES[vibe].defaultMessages[locale]);
        const messages = getStarterMessages(vibe, locale, occasion);
        assert.deepEqual(
          messages,
          OCCASION_DEFAULT_MESSAGES[occasion][vibe][locale],
          label,
        );
        assert.equal(messages.length, 3, label);
        assert.notDeepEqual(messages, birthday, label);

        for (const message of messages) {
          assert.doesNotMatch(message, BIRTHDAY_ONLY, label);
          assert.ok(message.length <= MESSAGE_MAX_CHARS, label);
          if (locale === "my") assert.match(message, MYANMAR_SCRIPT, label);
          const paragraphs = splitMessageParagraphs(message);
          assert.ok(
            paragraphs.length >= MIN_PARAGRAPHS &&
              paragraphs.length <= MAX_PARAGRAPHS,
            label,
          );
          for (const paragraph of paragraphs) {
            assert.ok(paragraph.length <= PARAGRAPH_MAX_CHARS, label);
          }
        }
      }
      assert.notDeepEqual(
        getStarterMessages(vibe, "en", occasion),
        getStarterMessages(vibe, "my", occasion),
      );
    }
    assert.notDeepEqual(
      getStarterMessages("romantic", "en", occasion),
      getStarterMessages("bestie", "en", occasion),
    );
  }
});

test("link titles, OG fallback text and share copy follow the occasion", () => {
  const titles: Record<Occasion, { title: string; fallback: string }> = {
    birthday: {
      title: "Happy Birthday Maya ♥",
      fallback: "Happy Birthday ♥",
    },
    anniversary: {
      title: "Happy Anniversary Maya ♥",
      fallback: "Happy Anniversary ♥",
    },
    valentine: {
      title: "Happy Valentine's Day Maya ♥",
      fallback: "Happy Valentine's Day ♥",
    },
    graduation: {
      title: "Happy Graduation Maya ♥",
      fallback: "Happy Graduation ♥",
    },
    friendship: {
      title: "Happy Friendship Day Maya ♥",
      fallback: "Happy Friendship Day ♥",
    },
    "just-because": {
      title: "Just Because, Maya ♥",
      fallback: "Just Because ♥",
    },
  };
  for (const occasion of OCCASIONS) {
    assert.equal(getWishTitle(occasion, "Maya"), titles[occasion].title, occasion);
    assert.equal(getOgFallbackText(occasion), titles[occasion].fallback, occasion);
  }

  for (const locale of LOCALES) {
    const copy = getUiCopy(locale);
    for (const occasion of OCCASIONS) {
      const shareTitle = getShareTitleCopy(copy, occasion);
      const label = getOccasionLabel(copy, occasion);
      assert.match(shareTitle, /\{name\}/, `${locale}.${occasion}`);
      assert.ok(label.trim().length > 0, `${locale}.${occasion} label`);
      if (occasion !== "birthday") {
        assert.doesNotMatch(shareTitle, BIRTHDAY_ONLY, `${locale}.${occasion}`);
      }
      if (locale === "my") {
        assert.match(shareTitle, MYANMAR_SCRIPT, `${occasion} share title`);
        assert.match(label, MYANMAR_SCRIPT, `${occasion} label`);
      }
    }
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

  assert.equal(
    (await store.getWishByManageTokenHash("hash-one"))?.occasion,
    "birthday",
  );

  for (const [index, occasion] of NON_BIRTHDAY_OCCASIONS.entries()) {
    const slug = `occ${index}234def5`;
    const created = await store.createWish(createData({ slug, occasion }));
    assert.equal(created.occasion, occasion, `local create ${occasion}`);
    assert.equal(
      (await store.getWishBySlug(slug))?.occasion,
      occasion,
      `local read ${occasion}`,
    );

    const updated = await store.updateWish(
      "abc234def567",
      updateData({ occasion }),
    );
    assert.equal(updated?.occasion, occasion, `local update ${occasion}`);
    assert.equal(
      (await store.getWishBySlug("abc234def567"))?.occasion,
      occasion,
      `local updated read ${occasion}`,
    );
  }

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

test("Supabase store maps every occasion both ways and defaults legacy rows to birthday", async () => {
  const legacy = fakeSupabase(supabaseRow());
  const legacyStore = createSupabaseStore(undefined, legacy.client);
  assert.equal((await legacyStore.getWishBySlug("abc234def567"))?.occasion, "birthday");

  const row = fakeSupabase(supabaseRow());
  const store = createSupabaseStore(undefined, row.client);
  for (const occasion of OCCASIONS) {
    const fetched = fakeSupabase(supabaseRow({ occasion }));
    const fetchedStore = createSupabaseStore(undefined, fetched.client);
    assert.equal(
      (await fetchedStore.getWishBySlug("abc234def567"))?.occasion,
      occasion,
      `supabase read ${occasion}`,
    );

    const created = await store.createWish(createData({ occasion }));
    assert.equal(created.occasion, occasion, `supabase create ${occasion}`);
    assert.equal(
      row.calls.at(-1)?.payload.occasion,
      occasion,
      `supabase create payload ${occasion}`,
    );

    const updated = await store.updateWish(
      "abc234def567",
      updateData({ occasion }),
    );
    assert.equal(updated?.occasion, occasion, `supabase update ${occasion}`);
    assert.equal(
      row.calls.at(-1)?.payload.occasion,
      occasion,
      `supabase update payload ${occasion}`,
    );
  }

  const defaultCreated = await store.createWish(createData());
  assert.equal(defaultCreated.occasion, "birthday");
  assert.equal(row.calls.at(-1)?.payload.occasion, "birthday");

  const reset = await store.updateWish("abc234def567", updateData());
  assert.equal(reset?.occasion, "birthday");
  assert.equal(row.calls.at(-1)?.payload.occasion, "birthday");
});
