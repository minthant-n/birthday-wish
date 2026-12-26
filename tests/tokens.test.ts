import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import {
  MANAGE_TOKEN_LENGTH,
  SLUG_ALPHABET,
  SLUG_LENGTH,
  hashToken,
  newManageToken,
  newSlug,
} from "../src/lib/tokens";

test("SLUG_ALPHABET excludes ambiguous l, o, 0 and 1", () => {
  assert.equal(SLUG_ALPHABET.length, 32);
  assert.equal(SLUG_ALPHABET, "abcdefghijkmnpqrstuvwxyz23456789");
  assert.equal(/[lo01]/.test(SLUG_ALPHABET), false);
});

test("newSlug returns 12 chars from the unambiguous alphabet", () => {
  const slugPattern = /^[abcdefghijkmnpqrstuvwxyz23456789]{12}$/;
  const seen = new Set<string>();
  for (let index = 0; index < 200; index += 1) {
    const slug = newSlug();
    assert.equal(slug.length, SLUG_LENGTH);
    assert.match(slug, slugPattern);
    seen.add(slug);
  }
  assert.ok(seen.size > 190, `expected mostly unique slugs, got ${seen.size}/200`);
});

test("newManageToken is 32 URL-safe chars derived from 24 random bytes", () => {
  const seen = new Set<string>();
  for (let index = 0; index < 50; index += 1) {
    const value = newManageToken();
    assert.equal(value.length, MANAGE_TOKEN_LENGTH);
    assert.match(value, /^[A-Za-z0-9_-]{32}$/);
    const decoded = Buffer.from(value, "base64url");
    assert.equal(decoded.length, 24);
    assert.equal(decoded.toString("base64url"), value);
    seen.add(value);
  }
  assert.equal(seen.size, 50);
});

test("hashToken is deterministic sha256 hex", () => {
  const value = "manage-token-example";
  const expected = createHash("sha256").update(value).digest("hex");
  assert.equal(hashToken(value), expected);
  assert.match(hashToken(value), /^[0-9a-f]{64}$/);
  assert.equal(hashToken(value), hashToken(value));
  assert.notEqual(hashToken(value), hashToken(`${value}!`));
  assert.equal(hashToken(newManageToken()).length, 64);
});
