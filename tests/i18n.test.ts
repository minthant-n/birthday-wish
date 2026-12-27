import assert from "node:assert/strict";
import { test } from "node:test";
import { UI_COPY, formatUiCopy, getUiCopy, type UiCopy } from "../src/lib/i18n";
import { LANDING_COPY } from "../src/lib/landing-copy";
import type { Locale } from "../src/lib/types";

const MYANMAR_SCRIPT = /[\u1000-\u109F]/;

/** Proper nouns and language names that are intentionally the same in both locales. */
const SAME_IN_BOTH: ReadonlySet<keyof UiCopy> = new Set([
  "appName",
  "languageEnglish",
  "languageBurmese",
]);

/** Keys whose placeholders are interpolated by components and must survive both locales. */
const REQUIRED_PLACEHOLDERS: Partial<Record<keyof UiCopy, string[]>> = {
  stepCounter: ["{current}", "{total}"],
  senderHint: ["{name}"],
  paragraphCount: ["{count}", "{max}"],
  starterButton: ["{n}"],
  photosSelected: ["{count}", "{max}"],
  photoCoverLabel: ["{n}"],
  uploadingPhoto: ["{current}", "{total}"],
  shareTitle: ["{name}"],
  shareTitleAnniversary: ["{name}"],
  shareTitleValentine: ["{name}"],
  shareTitleGraduation: ["{name}"],
  shareTitleFriendship: ["{name}"],
  shareTitleJustBecause: ["{name}"],
  successBody: ["{name}"],
  savedBody: ["{name}"],
  manageEditing: ["{name}"],
  errorPhotosMin: ["{min}"],
  errorPhotosMax: ["{max}"],
  shareCardPreviewAlt: ["{name}"],
};

const EN_KEYS = Object.keys(UI_COPY.en).sort() as (keyof UiCopy)[];
const EN = getUiCopy("en");

function placeholders(value: string): string[] {
  return [...new Set(value.match(/\{[a-z]+\}/g) ?? [])].sort();
}

function sampleVars(text: string): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const match of text.matchAll(/\{([a-z]+)\}/g)) {
    vars[match[1]] = "X";
  }
  return vars;
}

test("UI_COPY.my covers every UiCopy key with a non-empty Burmese string", () => {
  assert.ok(EN_KEYS.length > 0);
  assert.deepEqual(
    Object.keys(UI_COPY.my).sort(),
    EN_KEYS,
    "Burmese copy defines exactly the English key set",
  );

  for (const key of EN_KEYS) {
    const value = UI_COPY.my[key];
    assert.equal(typeof value, "string", `my.${key} type`);
    assert.ok((value ?? "").trim().length > 0, `my.${key} non-empty`);
    assert.equal(value, value?.trim(), `my.${key} has no outer whitespace`);

    if (!SAME_IN_BOTH.has(key)) {
      assert.match(value ?? "", MYANMAR_SCRIPT, `my.${key} is written in Burmese`);
      assert.notEqual(value, EN[key], `my.${key} differs from English`);
    }
  }

  // Every key in the merged Burmese copy is a real Burmese override.
  const mergedMy = getUiCopy("my");
  assert.deepEqual(Object.keys(mergedMy).sort(), EN_KEYS);
  for (const key of EN_KEYS) {
    assert.equal(mergedMy[key], UI_COPY.my[key], `getUiCopy("my").${key}`);
  }
});

test("Burmese copy keeps every placeholder from the English copy intact", () => {
  for (const key of EN_KEYS) {
    const en = EN[key];
    const my = UI_COPY.my[key] ?? "";
    assert.deepEqual(placeholders(my), placeholders(en), `${key} placeholders`);

    for (const [locale, value] of [
      ["en", en],
      ["my", my],
    ] as const) {
      const opens = (value.match(/\{/g) ?? []).length;
      const closes = (value.match(/\}/g) ?? []).length;
      const tokens = value.match(/\{[a-z]+\}/g) ?? [];
      assert.equal(opens, tokens.length, `${key} ${locale} uses only {name}-style placeholders`);
      assert.equal(closes, tokens.length, `${key} ${locale} has balanced braces`);

      const formatted = formatUiCopy(value, sampleVars(en));
      assert.doesNotMatch(
        formatted,
        /\{[a-z]+\}/,
        `${key} ${locale} formats cleanly with the English placeholder set`,
      );
    }
  }

  for (const [key, required] of Object.entries(REQUIRED_PLACEHOLDERS)) {
    const name = key as keyof UiCopy;
    for (const placeholder of required ?? []) {
      assert.ok(
        placeholders(EN[name]).includes(placeholder),
        `en.${name} keeps ${placeholder}`,
      );
      assert.ok(
        placeholders(UI_COPY.my[name] ?? "").includes(placeholder),
        `my.${name} keeps ${placeholder}`,
      );
    }
  }
});

test("getUiCopy falls back to English for unknown locales and missing keys", () => {
  assert.deepEqual(getUiCopy("en"), EN);
  assert.notDeepEqual(getUiCopy("my"), EN);

  // Unknown locale → complete English copy.
  assert.deepEqual(getUiCopy("fr" as Locale), EN);
  assert.deepEqual(getUiCopy("" as Locale), EN);

  // A locale with only some keys merges over English and keeps English for the rest.
  const copyTable = UI_COPY as unknown as Record<string, Partial<UiCopy>>;
  copyTable.xx = { createTitle: "Custom title" };
  try {
    const merged = getUiCopy("xx" as Locale);
    assert.equal(merged.createTitle, "Custom title");
    assert.equal(merged.appName, EN.appName);
    assert.equal(merged.publish, EN.publish);
    assert.equal(merged.errorGeneric, EN.errorGeneric);
    assert.deepEqual(Object.keys(merged).sort(), EN_KEYS);
  } finally {
    delete copyTable.xx;
  }
  assert.deepEqual(getUiCopy("xx" as Locale), EN);

  // The exported en table is complete and is the copy English users receive.
  assert.deepEqual(Object.keys(UI_COPY.en).sort(), EN_KEYS);
  assert.deepEqual(UI_COPY.en, EN);
});

test("formatUiCopy replaces known placeholders and leaves unknown ones untouched", () => {
  assert.equal(
    formatUiCopy("{current} / {total} paragraphs", { current: 2, total: 6 }),
    "2 / 6 paragraphs",
  );
  assert.equal(
    formatUiCopy(UI_COPY.my.errorPhotosMin ?? "", { min: 2 }),
    (UI_COPY.my.errorPhotosMin ?? "").replace("{min}", "2"),
  );
  assert.equal(formatUiCopy("Hello {name} {unknown}", { name: "Aung" }), "Hello Aung {unknown}");
  assert.equal(formatUiCopy("No placeholders"), "No placeholders");
});

test("landing nav copy defines the photo booth label in English and Burmese", () => {
  assert.deepEqual(Object.keys(LANDING_COPY.my.nav).sort(), Object.keys(LANDING_COPY.en.nav).sort());
  assert.equal(LANDING_COPY.en.nav.photoBooth, "Photo booth");
  assert.match(LANDING_COPY.my.nav.photoBooth, MYANMAR_SCRIPT);
  assert.ok(LANDING_COPY.my.nav.photoBooth.trim().length > 0);
});
