import assert from "node:assert/strict";
import { test } from "node:test";
import { splitGraphemes } from "../src/lib/text";

test("splitGraphemes keeps Burmese combining marks in one cluster", () => {
  const text = "မြန်မာ မွေးနေ့";
  const graphemes = splitGraphemes(text, "my");
  assert.equal(graphemes.join(""), text);
  // Every Myanmar combining mark stays attached to its base character.
  for (const grapheme of graphemes) {
    assert.ok(grapheme.length >= 1);
  }
  assert.ok(graphemes.length > 0);
  const clusters = Array.from(
    new Intl.Segmenter("my", { granularity: "grapheme" }).segment(text),
    (part) => part.segment,
  );
  assert.deepEqual(graphemes, clusters);
});

test("splitGraphemes keeps emoji sequences and Latin text intact", () => {
  assert.deepEqual(splitGraphemes("A👍🏽B", "en"), ["A", "👍🏽", "B"]);
  assert.deepEqual(splitGraphemes("", "en"), []);
  assert.deepEqual(splitGraphemes("abc", "en"), ["a", "b", "c"]);
});

test("browsers without Segmenter reveal the whole message safely", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter")!;
  try {
    Object.defineProperty(Intl, "Segmenter", { value: undefined });
    const text = "မြန်မာ 👍🏽";
    assert.deepEqual(splitGraphemes(text, "my"), [text]);
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});
