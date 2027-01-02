import assert from "node:assert/strict";
import { test } from "node:test";
import { getCinematicCopy } from "../src/components/cinematic/copy";
import {
  albumDataFor,
  cinematicPhotos,
  letterBlocksFor,
  letterLabelsFor,
} from "../src/components/cinematic/wish-data";
import type { BoothSettings, WishPhoto } from "../src/lib/types";
import { getVibeCopy } from "../src/lib/vibes";

const PHOTOS: WishPhoto[] = [
  { url: "https://example.test/a.jpg", label: "First", side: "left" },
  { url: "https://example.test/b.jpg", label: "Second", side: "right" },
  { url: "https://example.test/c.jpg", label: "Third", side: "center" },
];
const BOOTH: BoothSettings = {
  style: "polaroid",
  paper: "rose",
  caption: "  Our little adventures  ",
  focus: [0.2, 0.5, 0.8],
  experience: "scrapbook",
};

test("cinematic photos keep the wish URLs, labels, localized alt and focus", () => {
  const copy = getVibeCopy("romantic", "en", "birthday");
  const photos = cinematicPhotos(PHOTOS, BOOTH, "en", copy);
  assert.deepEqual(
    photos.map((photo) => photo.src),
    PHOTOS.map((photo) => photo.url),
  );
  assert.deepEqual(
    photos.map((photo) => photo.caption),
    ["First", "Second", "Third"],
  );
  assert.deepEqual(
    photos.map((photo) => photo.focus),
    [0.2, 0.5, 0.8],
  );
  assert.equal(photos[1].alt, "Memory 2");
  assert.equal(photos[2].note, undefined);
});

test("album content uses the wish cover, recipient and caption in both locales", () => {
  for (const locale of ["en", "my"] as const) {
    const photos = cinematicPhotos(
      PHOTOS,
      BOOTH,
      locale,
      getVibeCopy("romantic", locale, "birthday"),
    );
    const album = albumDataFor(photos, BOOTH, locale, "Maya");
    assert.equal(album.content.photos.length, 3);
    assert.equal(album.content.closingTitle, BOOTH.caption.trim());
    assert.ok(album.content.coverSubtitle.includes("Maya"));
    assert.ok(album.content.coverTitle.length > 0);
    assert.doesNotMatch(album.content.coverSubtitle, /\{\w+\}/);
  }
  const noCaption = albumDataFor(
    cinematicPhotos(
      PHOTOS,
      { ...BOOTH, caption: "   " },
      "en",
      getVibeCopy("romantic", "en", "birthday"),
    ),
    { ...BOOTH, caption: "   " },
    "en",
    "",
  );
  assert.equal(
    noCaption.content.closingTitle,
    getCinematicCopy("en").album.defaultClosingTitle,
  );
  assert.ok(noCaption.content.coverSubtitle.includes("you"));
});

test("real message paragraphs keep every word and only style clear greetings/signatures", () => {
  const paragraphs = [
    "My dearest Maya,",
    "Happy birthday, my love.\nThis keeps its inner line break.",
    "With all my heart,\nAlex",
  ];
  const blocks = letterBlocksFor(paragraphs, "Alex");
  assert.deepEqual(
    blocks.map((block) => block.kind),
    ["salutation", "body", "signature"],
  );
  assert.deepEqual(
    blocks.map((block) => block.text),
    paragraphs,
  );
  assert.deepEqual(
    letterBlocksFor(["Just one paragraph."]).map((block) => block.kind),
    ["body"],
  );
  assert.deepEqual(letterBlocksFor(["", "  "]), []);
  assert.deepEqual(
    letterBlocksFor(["Hello.", "I cannot wait to see you soon"], "Alex").map(
      (block) => block.kind,
    ),
    ["body", "body"],
  );
});

test("letter labels localize the recipient without leaving placeholders", () => {
  for (const locale of ["en", "my"] as const) {
    const labels = letterLabelsFor(locale, "Maya");
    assert.ok(labels.documentTitle.includes("Maya"));
    assert.ok(labels.letterLabel.includes("Maya"));
    assert.doesNotMatch(JSON.stringify(labels), /\{\w+\}/);
    assert.ok(labels.skip.length > 0);
    assert.ok(labels.replay.length > 0);
    assert.ok(labels.back.length > 0);
    assert.ok(labels.next.length > 0);
  }
});
