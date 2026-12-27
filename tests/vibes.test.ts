import assert from "node:assert/strict";
import { test } from "node:test";
import type { Locale, VibeId } from "../src/lib/types";
import {
  BESTIE_COLORS,
  BESTIE_DEFAULT_MESSAGES,
  BESTIE_EN_COPY,
  BESTIE_MY_COPY,
  ROMANTIC_COLORS,
  ROMANTIC_DEFAULT_MESSAGES,
  ROMANTIC_EN_COPY,
  ROMANTIC_MY_COPY,
  VIBES,
  VIBE_IDS,
  getVibe,
  getVibeCopy,
  type VibeCopy,
  type VibeColors,
} from "../src/lib/vibes";
import {
  MAX_PARAGRAPHS,
  MESSAGE_MAX_CHARS,
  MIN_PARAGRAPHS,
  PARAGRAPH_MAX_CHARS,
  splitMessageParagraphs,
} from "../src/lib/validation";

const STRING_KEYS: Exclude<
  keyof VibeCopy,
  "photoLabels" | "sentimentalLines" | "closingLines"
>[] = [
  "introTitle",
  "introSubtitle",
  "introFrom",
  "envelopeWord",
  "openButton",
  "openingButton",
  "openAria",
  "memoriesUnit",
  "memoriesComplete",
  "letterWord",
  "friendsProgress",
  "almostThere",
  "tapToOpen",
  "tapHint",
  "readLetter",
  "continueReading",
  "seeFriendsWishes",
  "oneMoreThing",
  "somethingSpecial",
  "photoAlt",
  "friendsHeading",
  "wishesCount",
  "tapForNextWish",
  "nextWish",
  "continueToSurprise",
  "friendsFooter",
  "lastWish",
  "back",
  "next",
  "replay",
  "closingTitle",
  "backToWish",
  "songTitle",
  "songSubtitle",
  "backToWishes",
  "metaDescription",
];

const ALL_COPY_KEYS = [
  ...STRING_KEYS,
  "photoLabels",
  "sentimentalLines",
  "closingLines",
].sort();

const VIBE_IDS_LIST: VibeId[] = ["romantic", "bestie"];
const LOCALES: Locale[] = ["en", "my"];
const MYANMAR_SCRIPT = /[\u1000-\u109F]/;

/** T1 baseline: Romantic English copy must remain identical to this snapshot. */
const T1_ROMANTIC_EN_SNAPSHOT: VibeCopy = {
  introTitle: "A Letter",
  introSubtitle: "For you ♥",
  introFrom: "from {name}",
  envelopeWord: "For you",
  openButton: "Click here...",
  openingButton: "Opening...",
  openAria: "Open letter",
  memoriesUnit: "memories",
  memoriesComplete: "Memories complete ♥",
  letterWord: "Letter",
  friendsProgress: "Friends' wishes ♥",
  almostThere: "Almost there...",
  tapToOpen: "Tap to open",
  tapHint: "♥",
  readLetter: "Read the letter ♥",
  continueReading: "Continue reading →",
  seeFriendsWishes: "See friends' wishes ♥",
  oneMoreThing: "One more thing ♥",
  somethingSpecial: "Something Special...",
  photoAlt: "Memory {n}",
  photoLabels: ["our memory", "sweet moments", "nostalgic"],
  friendsHeading: "Friends' Wishes for You",
  wishesCount: "{shown} / {total} wishes ♥",
  tapForNextWish: "Tap for the next wish ✿",
  nextWish: "Next wish ({shown}/{total}) →",
  continueToSurprise: "Continue to surprise →",
  friendsFooter: "So many people love you ♥",
  lastWish: "Last Wish ♥",
  back: "← Back",
  next: "Next →",
  replay: "Replay ♥",
  closingTitle: "Happy Birthday, {name} ♥",
  closingLines: [
    "Wishing you a day as lovely as you are.",
    "With all my love, today and always.",
  ],
  backToWish: "← Back to Wish",
  songTitle: "Memory of You",
  songSubtitle: "A special song for you ♥",
  sentimentalLines: [
    "Every time I hear this song,",
    "I miss you again and again ...",
    "This is last time I'm going to say this, you're always in my thoughts,",
    "Enjoy your special day! {name}!",
  ],
  backToWishes: "Go Back to Wishes",
  metaDescription: "A birthday letter made for you ♥",
};

function placeholders(value: string): string[] {
  return [...new Set(value.match(/\{[a-z]+\}/g) ?? [])].sort();
}

test("VIBE_IDS, VIBES and getVibe expose romantic and bestie", () => {
  assert.deepEqual([...VIBE_IDS], ["romantic", "bestie"]);
  assert.deepEqual(Object.keys(VIBES).sort(), ["bestie", "romantic"]);
  for (const id of VIBE_IDS_LIST) {
    assert.equal(VIBES[id].id, id);
    assert.equal(getVibe(id), VIBES[id]);
    for (const locale of LOCALES) {
      assert.ok(VIBES[id].name[locale].trim().length > 0, `${id}.name.${locale}`);
      assert.ok(VIBES[id].tagline[locale].trim().length > 0, `${id}.tagline.${locale}`);
    }
    assert.ok(MYANMAR_SCRIPT.test(VIBES[id].name.my), `${id}.name.my is Burmese`);
    assert.ok(MYANMAR_SCRIPT.test(VIBES[id].tagline.my), `${id}.tagline.my is Burmese`);
  }
});

test("Romantic English copy is identical to the T1 baseline snapshot", () => {
  assert.deepEqual(ROMANTIC_EN_COPY, T1_ROMANTIC_EN_SNAPSHOT);
  assert.deepEqual(VIBES.romantic.copy.en, T1_ROMANTIC_EN_SNAPSHOT);
  assert.deepEqual(getVibeCopy("romantic", "en"), T1_ROMANTIC_EN_SNAPSHOT);
});

test("every vibe has every VibeCopy key in both English and Burmese", () => {
  for (const id of VIBE_IDS_LIST) {
    for (const locale of LOCALES) {
      const copy = VIBES[id].copy[locale];
      assert.deepEqual(
        Object.keys(copy).sort(),
        ALL_COPY_KEYS,
        `${id}.${locale} keys`,
      );

      for (const key of STRING_KEYS) {
        const value = copy[key];
        assert.equal(typeof value, "string", `${id}.${locale}.${key} type`);
        assert.ok(value.trim().length > 0, `${id}.${locale}.${key} non-empty`);
        // The heart hint is the same symbol in every language; the rest must carry real copy.
        if (locale === "my" && key !== "tapHint") {
          assert.match(value, MYANMAR_SCRIPT, `${id}.my.${key} should be Burmese`);
        }
      }

      assert.ok(Array.isArray(copy.photoLabels));
      assert.ok(copy.photoLabels.length >= 3, `${id}.${locale} photoLabels`);
      for (const label of copy.photoLabels) {
        assert.ok(label.trim().length > 0, `${id}.${locale} label non-empty`);
        if (locale === "my") assert.match(label, MYANMAR_SCRIPT);
      }

      assert.ok(Array.isArray(copy.sentimentalLines));
      assert.equal(copy.sentimentalLines.length, 4, `${id}.${locale} sentimental lines`);
      for (const line of copy.sentimentalLines) {
        assert.ok(line.trim().length > 0, `${id}.${locale} line non-empty`);
        if (locale === "my") assert.match(line, MYANMAR_SCRIPT);
      }
    }
  }
});

test("Burmese copy keeps every placeholder from the English copy intact", () => {
  for (const id of VIBE_IDS_LIST) {
    const en = VIBES[id].copy.en;
    const my = VIBES[id].copy.my;

    for (const key of STRING_KEYS) {
      assert.deepEqual(
        placeholders(my[key]),
        placeholders(en[key]),
        `${id}.${key} placeholders`,
      );
    }

    for (const pair of [
      "photoLabels",
      "sentimentalLines",
      "closingLines",
    ] as const) {
      const enJoined = en[pair].join("\n");
      const myJoined = my[pair].join("\n");
      assert.deepEqual(
        placeholders(myJoined),
        placeholders(enJoined),
        `${id}.${pair} placeholders`,
      );
    }

    // The placeholders components interpolate must be present in both locales.
    for (const copy of [en, my]) {
      assert.match(copy.introFrom, /\{name\}/);
      assert.match(copy.photoAlt, /\{n\}/);
      assert.match(copy.wishesCount, /\{shown\}/);
      assert.match(copy.wishesCount, /\{total\}/);
      assert.match(copy.nextWish, /\{shown\}/);
      assert.match(copy.nextWish, /\{total\}/);
      assert.match(copy.sentimentalLines.join(" "), /\{name\}/);
      assert.match(copy.closingTitle, /\{name\}/);
    }

    // The 4 sentimental lines carry {name} exactly once in total.
    for (const copy of [en, my]) {
      const occurrences = copy.sentimentalLines.join(" ").match(/\{name\}/g) ?? [];
      assert.equal(occurrences.length, 1, `${id} sentimental {name}`);
    }
  }
});

test("getVibeCopy returns the requested locale and falls back to English", () => {
  assert.equal(getVibeCopy("romantic", "en"), ROMANTIC_EN_COPY);
  assert.equal(getVibeCopy("romantic", "my"), ROMANTIC_MY_COPY);
  assert.equal(getVibeCopy("bestie", "en"), BESTIE_EN_COPY);
  assert.equal(getVibeCopy("bestie", "my"), BESTIE_MY_COPY);
  assert.notDeepEqual(ROMANTIC_MY_COPY, ROMANTIC_EN_COPY);
  assert.notDeepEqual(BESTIE_MY_COPY, BESTIE_EN_COPY);
  assert.notDeepEqual(BESTIE_EN_COPY, ROMANTIC_EN_COPY);
  assert.notDeepEqual(BESTIE_MY_COPY, ROMANTIC_MY_COPY);

  // Unknown locale falls back to English.
  assert.equal(getVibeCopy("bestie", "fr" as Locale), BESTIE_EN_COPY);
  assert.equal(getVibeCopy("romantic", "fr" as Locale), ROMANTIC_EN_COPY);
  // Unknown vibe falls back to romantic.
  assert.equal(getVibeCopy("unknown" as VibeId, "en"), ROMANTIC_EN_COPY);
  assert.equal(getVibe("unknown" as VibeId), VIBES.romantic);
});

test("each vibe has 3 valid default starter messages per locale", () => {
  const expected = new Map<VibeId, Record<Locale, string[]>>([
    ["romantic", ROMANTIC_DEFAULT_MESSAGES],
    ["bestie", BESTIE_DEFAULT_MESSAGES],
  ]);

  for (const id of VIBE_IDS_LIST) {
    for (const locale of LOCALES) {
      const messages = VIBES[id].defaultMessages[locale];
      assert.equal(messages.length, 3, `${id}.${locale} has 3 starter messages`);
      assert.deepEqual(messages, expected.get(id)?.[locale]);
      for (const message of messages) {
        assert.ok(message.trim().length > 0);
        assert.ok(message.length <= MESSAGE_MAX_CHARS);
        if (locale === "my") assert.match(message, MYANMAR_SCRIPT);
        const paragraphs = splitMessageParagraphs(message);
        assert.ok(paragraphs.length >= MIN_PARAGRAPHS && paragraphs.length <= MAX_PARAGRAPHS);
        for (const paragraph of paragraphs) {
          assert.ok(paragraph.length <= PARAGRAPH_MAX_CHARS);
        }
      }
    }
    assert.notDeepEqual(VIBES[id].defaultMessages.en, VIBES[id].defaultMessages.my);
  }
  assert.notDeepEqual(ROMANTIC_DEFAULT_MESSAGES.en, BESTIE_DEFAULT_MESSAGES.en);
});

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const ROMANTIC_HEX_KEYS: Exclude<keyof VibeColors, "confetti" | "particles" | "flower">[] = [
  "cream",
  "blush",
  "rose",
  "gold",
  "mutedRose",
  "pageGradientEnd",
];

test("palettes: romantic matches the current site; bestie uses the warm launch palette", () => {
  assert.deepEqual(ROMANTIC_COLORS, {
    cream: "#fdf6ee",
    blush: "#e8a4b8",
    rose: "#8b4a5a",
    gold: "#c9a96e",
    mutedRose: "#d4a0b0",
    pageGradientEnd: "#faf0e6",
    confetti: ["#e8a4b8", "#c9a96e", "#8b4a5a", "#d4a0b0", "#fdf6ee"],
    particles: ["#e8a4b8", "#d4a0b0", "#c9a96e", "#fdf6ee", "#ecc5d0"],
    flower: {
      petals: ["#fff0f3", "#ffe4e9", "#ffd6e0", "#ffcad4", "#ffc0cb", "#ffe4e9"],
      petalStroke: "#f8bbd0",
      stem: "#4a704f",
      leaf: "#5d8a66",
      centerOuter: "#f4c38c",
      centerInner: "#c9a96e",
      stamen: "#e8c97a",
      stamenTip: "#d4a040",
    },
  });

  const bestieBase: Record<(typeof ROMANTIC_HEX_KEYS)[number], string> = {
    cream: "#fff8ee",
    blush: "#ff9f8a",
    rose: "#a1465f",
    gold: "#f2b84b",
    mutedRose: "#f6b9a6",
    pageGradientEnd: "#fff1dc",
  };
  for (const key of ROMANTIC_HEX_KEYS) {
    assert.equal(BESTIE_COLORS[key], bestieBase[key], `bestie.colors.${key}`);
  }
  assert.deepEqual(VIBES.romantic.colors, ROMANTIC_COLORS);
  assert.deepEqual(VIBES.bestie.colors, BESTIE_COLORS);

  for (const colors of [ROMANTIC_COLORS, BESTIE_COLORS]) {
    for (const key of ROMANTIC_HEX_KEYS) {
      assert.match(colors[key], HEX_COLOR, key);
    }
    assert.equal(colors.flower.petals.length, 6);
    assert.ok(colors.confetti.length >= 3);
    assert.ok(colors.particles.length >= 3);
    for (const color of [...colors.confetti, ...colors.particles]) {
      assert.match(color, HEX_COLOR);
    }
    for (const [key, value] of Object.entries(colors.flower)) {
      const values = Array.isArray(value) ? value : [value];
      assert.ok(values.length > 0, `flower.${key}`);
      for (const color of values) {
        assert.match(color, HEX_COLOR, `flower.${key}`);
      }
    }
  }
});
