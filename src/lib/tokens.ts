import { createHash, randomBytes, randomInt } from "node:crypto";

/** Unambiguous lowercase alphabet: no `l`, `o`, `0` or `1`. */
export const SLUG_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
export const SLUG_LENGTH = 12;
export const MANAGE_TOKEN_BYTES = 24;
export const MANAGE_TOKEN_LENGTH = 32;

/** 12 characters from `SLUG_ALPHABET` using `crypto.randomInt`. */
export function newSlug(): string {
  let slug = "";
  for (let index = 0; index < SLUG_LENGTH; index += 1) {
    slug += SLUG_ALPHABET[randomInt(SLUG_ALPHABET.length)];
  }
  return slug;
}

/** 24 random bytes encoded as base64url: 32 URL-safe characters. */
export function newManageToken(): string {
  return randomBytes(MANAGE_TOKEN_BYTES).toString("base64url");
}

/** sha256 hex digest of a token or slug hash input. */
export function hashToken(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
