import assert from "node:assert/strict";
import { test } from "node:test";
import {
  PHOTO_EXPERIENCE_CHOICES,
  parseExperienceQuery,
  parseOccasionQuery,
  parseVibeQuery,
} from "../src/lib/create-query";
import { LANDING_COPY } from "../src/lib/landing-copy";
import { OCCASION_IDS } from "../src/lib/occasions";
import { VIBE_IDS } from "../src/lib/vibes";

const MYANMAR_SCRIPT = /[\u1000-\u109F]/;
const EN = LANDING_COPY.en;
const MY = LANDING_COPY.my;

function leafEntries(value: unknown, prefix = ""): Array<[string, string]> {
  if (typeof value === "string") return [[prefix, value]];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      leafEntries(item, `${prefix}[${index}]`),
    );
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) =>
      leafEntries(child, prefix ? `${prefix}.${key}` : key),
    );
  }
  return [];
}

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, child]) => [key, shape(child)]),
    );
  }
  return typeof value;
}

test("create query parsers accept only the approved preselect values", () => {
  assert.equal(parseVibeQuery("romantic"), "romantic");
  assert.equal(parseVibeQuery("bestie"), "bestie");
  assert.equal(parseVibeQuery("other"), undefined);
  assert.equal(parseVibeQuery(undefined), undefined);
  assert.equal(parseVibeQuery(["romantic", "bestie"]), undefined);
  assert.equal(parseVibeQuery("Romantic"), undefined);

  for (const occasion of OCCASION_IDS) {
    assert.equal(parseOccasionQuery(occasion), occasion);
    assert.equal(parseOccasionQuery([occasion]), undefined);
  }
  assert.equal(parseOccasionQuery("birthday "), undefined);
  assert.equal(parseOccasionQuery(""), undefined);
  assert.equal(parseOccasionQuery(undefined), undefined);

  for (const experience of PHOTO_EXPERIENCE_CHOICES) {
    assert.equal(parseExperienceQuery(experience), experience);
    assert.equal(parseExperienceQuery([experience]), undefined);
  }
  assert.equal(parseExperienceQuery("booth"), undefined);
  assert.equal(parseExperienceQuery(""), undefined);
  assert.equal(parseExperienceQuery(undefined), undefined);
});

test("landing copy has the same shape in English and Burmese with complete strings", () => {
  assert.deepEqual(shape(MY), shape(EN));

  for (const [locale, copy] of [
    ["en", EN],
    ["my", MY],
  ] as const) {
    for (const [path, value] of leafEntries(copy)) {
      assert.ok(value.trim().length > 0, `${locale}.${path} is non-empty`);
      assert.equal(value, value.trim(), `${locale}.${path} has no outer whitespace`);
    }
  }

  for (const [path, value] of leafEntries(MY)) {
    if (
      path === "appName" ||
      path === "nav.languageEnglish" ||
      path.startsWith("decor.") ||
      path.endsWith(".id")
    ) {
      continue;
    }
    assert.match(value, MYANMAR_SCRIPT, `my.${path} is written in Burmese`);
  }

  assert.deepEqual(MY.decor, EN.decor);
});

test("landing sections cover every occasion and photo experience exactly once", () => {
  assert.equal(EN.how.steps.length, 3);
  assert.equal(MY.how.steps.length, 3);
  assert.equal(EN.occasions.items.length, OCCASION_IDS.length);
  assert.equal(MY.occasions.items.length, OCCASION_IDS.length);
  assert.equal(EN.experiences.items.length, PHOTO_EXPERIENCE_CHOICES.length);
  assert.equal(MY.experiences.items.length, PHOTO_EXPERIENCE_CHOICES.length);
  assert.equal(EN.faq.items.length, 4);
  assert.equal(MY.faq.items.length, 4);

  for (const copy of [EN, MY]) {
    assert.deepEqual(
      copy.occasions.items.map((item) => item.id),
      [...OCCASION_IDS],
    );
    assert.deepEqual(
      copy.occasions.items.filter((item) => item.featured).map((item) => item.id),
      ["birthday"],
    );
    for (const item of copy.occasions.items) {
      assert.equal(parseOccasionQuery(item.id), item.id);
      assert.ok(item.title && item.subtitle && item.action);
    }

    assert.deepEqual(
      copy.experiences.items.map((item) => item.id),
      [...PHOTO_EXPERIENCE_CHOICES],
    );
    for (const item of copy.experiences.items) {
      assert.equal(parseExperienceQuery(item.id), item.id);
      assert.ok(
        item.title &&
          item.description &&
          item.descriptionCompact &&
          item.cta &&
          item.ctaCompact,
      );
    }

    assert.deepEqual(Object.keys(copy.vibes.starterNotes), [...VIBE_IDS]);
    assert.deepEqual(Object.keys(copy.vibes.notes), [...VIBE_IDS]);
    for (const vibeId of VIBE_IDS) {
      assert.ok(copy.vibes.starterNotes[vibeId].length > 0);
      assert.ok(copy.vibes.notes[vibeId].full.length > 0);
      assert.ok(copy.vibes.notes[vibeId].compact.length > 0);
    }
  }
});
