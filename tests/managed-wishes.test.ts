import assert from "node:assert/strict";
import { test } from "node:test";
import {
  browserStorage,
  MANAGED_WISHES_KEY,
  parseManagedWishes,
  publicWishPath,
  publicWishUrl,
  readManagedWishes,
  removeManagedWish,
  type StorageLike,
} from "../src/lib/managed-wishes";
import { MY_WISHES_COPY, type MyWishesCopy } from "../src/lib/my-wishes-copy";
import type { Locale } from "../src/lib/types";

const SLUG_A = "abc234def567";
const SLUG_B = "xyz789uvw012";
const SLUG_C = "myat-noe";
const TOKEN_A = "tok_A-1234567890abcdef0123456789";
const TOKEN_B = "tok_B-1234567890abcdef0123456789";
const TOKEN_C = "tok_C-1234567890abcdef0123456789";
const MYANMAR_SCRIPT = /[\u1000-\u109F]/;

function memoryStorage(initial: string | null, options: { throwRead?: boolean; throwWrite?: boolean } = {}) {
  let value = initial;
  const storage: StorageLike = {
    getItem(key: string) {
      assert.equal(key, MANAGED_WISHES_KEY);
      if (options.throwRead) throw new Error("blocked");
      return value;
    },
    setItem(key: string, next: string) {
      assert.equal(key, MANAGED_WISHES_KEY);
      if (options.throwWrite) throw new Error("blocked");
      value = next;
    },
  };
  return { storage, read: () => value };
}

test("parseManagedWishes rejects unreadable raw values", () => {
  assert.deepEqual(parseManagedWishes(null), []);
  assert.deepEqual(parseManagedWishes("[]"), []);
  assert.equal(parseManagedWishes("{not json"), null);
  assert.equal(parseManagedWishes('{"slug":"abc234def567"}'), null);
  assert.equal(parseManagedWishes('"text"'), null);
  assert.equal(parseManagedWishes("null"), null);
  assert.equal(parseManagedWishes("[1, null, \"junk\", {}]"), null);
});

test("parseManagedWishes keeps valid entries, drops junk and duplicates, newest first", () => {
  const raw = JSON.stringify([
    { slug: SLUG_A, manageToken: TOKEN_A, createdAt: "2026-01-01T00:00:00.000Z", extra: "kept out" },
    { slug: "BAD SLUG", manageToken: TOKEN_B, createdAt: "2026-02-01T00:00:00.000Z" },
    { slug: "../evil", manageToken: TOKEN_B, createdAt: "2026-02-01T00:00:00.000Z" },
    { slug: SLUG_B, manageToken: "", createdAt: "2026-02-01T00:00:00.000Z" },
    { slug: SLUG_B, manageToken: ".." },
    { slug: SLUG_B, manageToken: 42, createdAt: "2026-02-01T00:00:00.000Z" },
    { slug: SLUG_B, manageToken: TOKEN_B, createdAt: "2026-03-01T00:00:00.000Z" },
    { slug: SLUG_A, manageToken: TOKEN_A, createdAt: "2026-01-01T00:00:00.000Z" },
    { slug: SLUG_C, manageToken: TOKEN_C },
    { slug: SLUG_B, manageToken: TOKEN_B, createdAt: "not-a-date" },
  ]);

  assert.deepEqual(parseManagedWishes(raw), [
    { slug: SLUG_B, manageToken: TOKEN_B, createdAt: "2026-03-01T00:00:00.000Z" },
    { slug: SLUG_A, manageToken: TOKEN_A, createdAt: "2026-01-01T00:00:00.000Z" },
    { slug: SLUG_C, manageToken: TOKEN_C, createdAt: "" },
  ]);
});

test("readManagedWishes separates empty, corrupt and blocked storage", () => {
  assert.deepEqual(readManagedWishes(browserStorage), { status: "unavailable" });
  assert.equal(removeManagedWish(browserStorage, TOKEN_A), false);
  assert.deepEqual(readManagedWishes(memoryStorage(null).storage), {
    status: "ok",
    entries: [],
  });

  const okRaw = JSON.stringify([{ slug: SLUG_A, manageToken: TOKEN_A, createdAt: "2026-01-01T00:00:00.000Z" }]);
  assert.deepEqual(readManagedWishes(memoryStorage(okRaw).storage), {
    status: "ok",
    entries: [{ slug: SLUG_A, manageToken: TOKEN_A, createdAt: "2026-01-01T00:00:00.000Z" }],
  });

  assert.deepEqual(readManagedWishes(memoryStorage("not-json").storage), {
    status: "invalid",
  });
  assert.deepEqual(readManagedWishes(memoryStorage("[{}, 5]").storage), {
    status: "invalid",
  });
  assert.deepEqual(
    readManagedWishes(memoryStorage(okRaw, { throwRead: true }).storage),
    { status: "unavailable" },
  );
});

test("removeManagedWish removes only the confirmed entry and preserves the rest", () => {
  const raw = JSON.stringify([
    { slug: SLUG_A, manageToken: TOKEN_A, createdAt: "2026-01-01T00:00:00.000Z", keep: { nested: true } },
    { slug: SLUG_B, manageToken: TOKEN_B, createdAt: "2026-02-01T00:00:00.000Z" },
    "untouched-junk",
  ]);
  const memory = memoryStorage(raw);
  assert.equal(removeManagedWish(memory.storage, TOKEN_A), true);
  const remaining = JSON.parse(memory.read() ?? "[]") as unknown[];
  assert.deepEqual(remaining, [
    { slug: SLUG_B, manageToken: TOKEN_B, createdAt: "2026-02-01T00:00:00.000Z" },
    "untouched-junk",
  ]);

  const missing = memoryStorage(null);
  assert.equal(removeManagedWish(missing.storage, TOKEN_A), true);
  assert.equal(missing.read(), null);

  const corrupt = memoryStorage("not-json");
  assert.equal(removeManagedWish(corrupt.storage, TOKEN_A), false);
  assert.equal(corrupt.read(), "not-json");

  const blockedRead = memoryStorage(raw, { throwRead: true });
  assert.equal(removeManagedWish(blockedRead.storage, TOKEN_A), false);

  const blockedWrite = memoryStorage(raw, { throwWrite: true });
  assert.equal(removeManagedWish(blockedWrite.storage, TOKEN_A), false);
  assert.equal(blockedWrite.read(), raw);
});

test("public wish links are absolute and never contain the manage token", () => {
  assert.equal(publicWishPath(SLUG_A), `/w/${SLUG_A}`);
  assert.equal(publicWishPath("a/b?c"), "/w/a%2Fb%3Fc");
  assert.equal(
    publicWishUrl(SLUG_A, "https://wishbooth.example"),
    `https://wishbooth.example/w/${SLUG_A}`,
  );
  assert.equal(
    publicWishUrl(SLUG_A, "https://wishbooth.example/"),
    `https://wishbooth.example/w/${SLUG_A}`,
  );
  const url = publicWishUrl(SLUG_A, "https://wishbooth.example");
  assert.equal(url.includes(TOKEN_A), false);
  assert.equal(url.includes("manage"), false);
});

test("My wishes copy is complete in English and Burmese with matching placeholders", () => {
  const keys = Object.keys(MY_WISHES_COPY.en).sort() as (keyof MyWishesCopy)[];
  assert.deepEqual(Object.keys(MY_WISHES_COPY.my).sort(), keys);
  const placeholders = (value: string) =>
    [...new Set(value.match(/\{[a-z]+\}/g) ?? [])].sort();

  for (const locale of ["en", "my"] as Locale[]) {
    for (const key of keys) {
      const value = MY_WISHES_COPY[locale][key];
      assert.equal(typeof value, "string", `${locale}.${key} type`);
      assert.ok(value.trim().length > 0, `${locale}.${key} non-empty`);
      assert.equal(value, value.trim(), `${locale}.${key} trimmed`);
      if (locale === "my") {
        assert.match(value, MYANMAR_SCRIPT, `my.${key} is Burmese`);
        assert.notEqual(value, MY_WISHES_COPY.en[key], `my.${key} differs from English`);
      }
      assert.deepEqual(
        placeholders(value),
        placeholders(MY_WISHES_COPY.en[key]),
        `${locale}.${key} placeholders`,
      );
    }
  }
});
