import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MUSIC_TRACKS,
  getMusicTrack,
  getTracksForVibe,
} from "../src/lib/music";
import type { Locale } from "../src/lib/types";

const MYANMAR_SCRIPT = /[\u1000-\u109F]/;
const LOCALES: Locale[] = ["en", "my"];

test("MUSIC_TRACKS lists the 4 planned built-in tracks with metadata only", () => {
  assert.deepEqual(
    MUSIC_TRACKS.map((track) => track.id),
    ["romantic-bloom", "romantic-lullaby", "bestie-sunshine", "bestie-confetti"],
  );
  const expectedVibes: Record<string, string[]> = {
    "romantic-bloom": ["romantic"],
    "romantic-lullaby": ["romantic"],
    "bestie-sunshine": ["bestie"],
    "bestie-confetti": ["bestie"],
  };

  for (const track of MUSIC_TRACKS) {
    assert.equal(track.url, `/music/${track.id}.mp3`);
    assert.equal(track.url.endsWith(".mp3"), true);
    assert.deepEqual(track.vibes, expectedVibes[track.id]);
    for (const locale of LOCALES) {
      assert.ok(track.title[locale].trim().length > 0, `${track.id}.${locale}`);
    }
    assert.match(track.title.my, MYANMAR_SCRIPT);
    assert.notEqual(track.title.en, track.title.my);
  }
});

test("getMusicTrack finds known ids and returns null otherwise", () => {
  assert.equal(getMusicTrack("romantic-bloom")?.id, "romantic-bloom");
  assert.equal(getMusicTrack("bestie-confetti")?.url, "/music/bestie-confetti.mp3");
  assert.equal(getMusicTrack("romantic-lullaby")?.id, "romantic-lullaby");
  assert.equal(getMusicTrack("bestie-sunshine")?.id, "bestie-sunshine");

  assert.equal(getMusicTrack(null), null);
  assert.equal(getMusicTrack(undefined), null);
  assert.equal(getMusicTrack(""), null);
  assert.equal(getMusicTrack("unknown-track"), null);
  assert.equal(getMusicTrack("../romantic-bloom"), null);
  assert.equal(getMusicTrack("/music/romantic-bloom.mp3"), null);
});

test("getTracksForVibe returns only tracks for that vibe", () => {
  assert.deepEqual(
    getTracksForVibe("romantic").map((track) => track.id),
    ["romantic-bloom", "romantic-lullaby"],
  );
  assert.deepEqual(
    getTracksForVibe("bestie").map((track) => track.id),
    ["bestie-sunshine", "bestie-confetti"],
  );
  for (const track of MUSIC_TRACKS) {
    assert.equal(track.vibes.length, 1);
  }
});
