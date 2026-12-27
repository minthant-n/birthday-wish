import assert from "node:assert/strict";
import { test } from "node:test";
import type { Wish } from "../src/lib/types";
import {
  initialJourneyState,
  journeyBack,
  journeyNext,
  journeyParts,
  resolveSongUrl,
  type JourneyState,
} from "../src/lib/journey";
import { getVibeCopy, VIBE_IDS } from "../src/lib/vibes";
import type { Locale } from "../src/lib/types";

const PHOTO_A = "/api/media/aaaa1111-1111-4111-8111-111111111111-photo.jpg";
const PHOTO_B = "/api/media/bbbb2222-2222-4222-8222-222222222222-photo.jpg";
const VIDEO = "/api/media/cccc3333-3333-4333-8333-333333333333-video.mp4";
const CUSTOM_AUDIO = "/api/media/dddd4444-4444-4444-8444-444444444444-audio.mp3";

function makeWish(overrides: Partial<Wish> = {}): Wish {
  return {
    slug: "test-wish",
    vibe: "romantic",
    language: "en",
    recipientName: "Maya",
    senderName: "",
    messageParagraphs: ["First paragraph.", "Second paragraph."],
    photos: [
      { url: PHOTO_A, label: "our memory", side: "left" },
      { url: PHOTO_B, label: "sweet moments", side: "right" },
    ],
    videoUrl: null,
    coverUrl: PHOTO_A,
    musicId: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function walkNext(wish: Wish, state = initialJourneyState(wish)): JourneyState[] {
  const visited: JourneyState[] = [state];
  for (let guard = 0; guard < 30; guard++) {
    const next = journeyNext(wish, state);
    if (next === state) break;
    visited.push(next);
    state = next;
  }
  return visited;
}

test("resolveSongUrl supports custom, built-in and legacy seed songs", () => {
  assert.equal(resolveSongUrl(makeWish()), null);
  assert.equal(resolveSongUrl(makeWish({ musicUrl: CUSTOM_AUDIO })), CUSTOM_AUDIO);
  assert.equal(
    resolveSongUrl(makeWish({ musicId: "romantic-bloom" })),
    "/music/romantic-bloom.mp3",
  );
  assert.equal(
    resolveSongUrl(makeWish({ songUrl: "https://example.com/seed.mp3" })),
    "https://example.com/seed.mp3",
  );
});

test("all four clip/song combinations keep video and music independent", () => {
  const cases: Array<{
    clip: boolean;
    song: boolean;
    expected: string[];
  }> = [
    { clip: false, song: false, expected: ["photos", "letter", "flower"] },
    { clip: false, song: true, expected: ["photos", "letter", "flower", "song"] },
    { clip: true, song: false, expected: ["photos", "letter", "clip", "flower"] },
    {
      clip: true,
      song: true,
      expected: ["photos", "letter", "clip", "flower", "song"],
    },
  ];

  for (const testCase of cases) {
    for (const vibe of VIBE_IDS) {
      for (const language of ["en", "my"] as Locale[]) {
        const wish = makeWish({
          vibe,
          language,
          videoUrl: testCase.clip ? VIDEO : null,
          musicId: testCase.song ? "romantic-bloom" : null,
        });
        assert.deepEqual(
          journeyParts(wish),
          testCase.expected,
          `${vibe}/${language}/clip=${testCase.clip}/song=${testCase.song}`,
        );
      }
    }
  }
});

test("empty optional sections are skipped", () => {
  const wish = makeWish({
    friendsWishes: [],
    videoUrl: null,
    musicUrl: "",
    musicId: null,
    songUrl: null,
  });
  assert.deepEqual(journeyParts(wish), ["photos", "letter", "flower"]);

  const withFriends = makeWish({
    friendsWishes: [{ name: "Aung", message: "Happy birthday!" }],
  });
  assert.deepEqual(journeyParts(withFriends), ["photos", "letter", "friends", "flower"]);

  const noTextNoPhotos = makeWish({ photos: [], messageParagraphs: [] });
  assert.deepEqual(journeyParts(noTextNoPhotos), ["flower"]);
});

test("Next walks every available part and stops at the final part", () => {
  const withClipNoSong = makeWish({ videoUrl: VIDEO });
  const visited = walkNext(withClipNoSong);
  const parts = visited.map((state) => state.part);
  assert.deepEqual(parts, [
    "photos",
    "photos",
    "photos",
    "letter",
    "letter",
    "clip",
    "flower",
  ]);
  assert.equal(visited[0].photoRevealed, 0);
  assert.equal(visited[1].photoRevealed, 1);
  assert.equal(visited[2].photoRevealed, 2);
  assert.equal(visited[3].part, "letter");
  assert.equal(visited[3].photoRevealed, 2, "photos stay revealed on Next");
  assert.equal(visited[4].paragraph, 1);
  assert.equal(visited[5].part, "clip");
  assert.equal(visited[6].part, "flower");
  assert.equal(journeyNext(withClipNoSong, visited[visited.length - 1]), visited[visited.length - 1]);
});

test("Next includes the song finale only when a song is present", () => {
  const withSong = makeWish({ musicId: "romantic-bloom" });
  const visited = walkNext(withSong);
  assert.equal(visited[visited.length - 1].part, "song");

  const withoutSong = makeWish();
  const finalNoSong = walkNext(withoutSong).at(-1);
  assert.ok(finalNoSong);
  assert.equal(finalNoSong.part, "flower");
  assert.equal(journeyNext(withoutSong, finalNoSong), finalNoSong);
});

test("Back preserves progress instead of restarting the wish", () => {
  const wish = makeWish({
    friendsWishes: [{ name: "Aung", message: "Happy birthday!" }],
    videoUrl: VIDEO,
  });
  const steps = walkNext(wish);
  const end = steps[steps.length - 1];
  assert.equal(end.part, "flower");
  assert.equal(end.photoRevealed, 2);
  assert.equal(end.paragraph, 1);
  assert.equal(end.friendsVisible, 1);

  const backToClip = journeyBack(wish, end);
  assert.equal(backToClip.part, "clip");
  assert.equal(backToClip.photoRevealed, 2);
  assert.equal(backToClip.paragraph, 1);

  const backToFriends = journeyBack(wish, backToClip);
  assert.equal(backToFriends.part, "friends");
  assert.equal(backToFriends.friendsVisible, 1);

  const backToLetter = journeyBack(wish, backToFriends);
  assert.equal(backToLetter.part, "letter");
  assert.equal(backToLetter.paragraph, 1);
  assert.equal(backToLetter.photoRevealed, 2);

  const backToFirstParagraph = journeyBack(wish, backToLetter);
  assert.equal(backToFirstParagraph.part, "letter");
  assert.equal(backToFirstParagraph.paragraph, 0);

  const backToPhotos = journeyBack(wish, backToFirstParagraph);
  assert.equal(backToPhotos.part, "photos");
  assert.equal(backToPhotos.photoRevealed, 2, "returning to photos does not hide them");

  const backToSecondPhoto = journeyBack(wish, backToPhotos);
  assert.equal(backToSecondPhoto.photoRevealed, 1);

  const backToFirstPhoto = journeyBack(wish, backToSecondPhoto);
  assert.equal(backToFirstPhoto.photoRevealed, 0);
  assert.equal(journeyBack(wish, backToFirstPhoto), backToFirstPhoto);
});

test("Back skips absent optional sections and keeps the sequence symmetric", () => {
  const wish = makeWish({ videoUrl: VIDEO, musicId: "romantic-bloom" });
  const steps = walkNext(wish);
  let state = steps[steps.length - 1];
  assert.equal(state.part, "song");
  state = journeyBack(wish, state);
  assert.equal(state.part, "flower");
  state = journeyBack(wish, state);
  assert.equal(state.part, "clip");
  state = journeyBack(wish, state);
  assert.equal(state.part, "letter");
  assert.equal(state.paragraph, 1, "Back lands on the last paragraph visited");
});

test("every vibe and locale provides closing, replay and Back/Next copy", () => {
  for (const vibe of VIBE_IDS) {
    for (const locale of ["en", "my"] as Locale[]) {
      const copy = getVibeCopy(vibe, locale);
      assert.ok(copy.back.trim().length > 0);
      assert.ok(copy.next.trim().length > 0);
      assert.ok(copy.replay.trim().length > 0);
      assert.match(copy.closingTitle, /\{name\}/);
      assert.ok(copy.closingLines.length > 0);
      assert.equal(
        copy.closingTitle.replace("{name}", "Maya").includes("{name}"),
        false,
      );
    }
  }
});
