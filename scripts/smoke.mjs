#!/usr/bin/env node
// WishBooth smoke test — part 1 (T3b): wish lookup, metadata + OG image, fixture store read.
// Upload / create / manage checks arrive with T4 and T5.
//
// Run against a built server in local-store mode. The server needs
// ALLOW_LOCAL_STORE=true (production build) and the SAME WISH_DATA_DIR that
// this script uses:
//
//   npm run build
//   DATA_DIR="$(mktemp -d)"
//   ALLOW_LOCAL_STORE=true WISH_DATA_DIR="$DATA_DIR" npx next start -p 3100 &
//   BASE_URL=http://localhost:3100 WISH_DATA_DIR="$DATA_DIR" npm run smoke
//
// Env: BASE_URL (default http://localhost:3000), WISH_DATA_DIR (default ./.data).
//
// Note: NEXT_PUBLIC_SITE_URL is baked in at build time, so the real seed-cover
// OG image only renders when the build's site URL matches this server's origin.

import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const baseUrl = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
const dataDir = path.resolve(process.env.WISH_DATA_DIR ?? "./.data");
const fixtureSlug = "smokefixture";
const fixtureName = "Smoke Fixture";
const fixtureFile = path.join(dataDir, "wishes", `${fixtureSlug}.json`);
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

let passed = 0;
let failed = 0;

function check(label, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${label}`);
  } else {
    failed += 1;
    console.log(`FAIL  ${label}${detail ? ` (${detail})` : ""}`);
  }
  return Boolean(condition);
}

async function fetchText(route) {
  const response = await fetch(new URL(route, baseUrl), { redirect: "manual" });
  return { status: response.status, body: await response.text() };
}

async function fetchBinary(route) {
  const response = await fetch(new URL(route, baseUrl), { redirect: "manual" });
  const contentType = response.headers.get("content-type") ?? "";
  const bytes = new Uint8Array(await response.arrayBuffer());
  return { status: response.status, contentType, bytes };
}

function decodeEntities(value) {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

/** Content of the first `<meta {attr}="{key}" ...>` tag in the HTML, or null. */
function metaContent(html, attr, key) {
  const wantedAttr = attr.toLowerCase();
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attrs = {};
    for (const match of tag.matchAll(/([a-zA-Z:_-]+)="([^"]*)"/g)) {
      attrs[match[1].toLowerCase()] = match[2];
    }
    if (attrs[wantedAttr] === key) return decodeEntities(attrs.content ?? "");
  }
  return null;
}

function isPng(bytes) {
  return PNG_MAGIC.every((byte, index) => bytes[index] === byte);
}

function buildFixture() {
  const now = "2026-12-26T00:00:00.000Z";
  return {
    id: "00000000-0000-4000-8000-000000000074",
    slug: fixtureSlug,
    vibe: "bestie",
    language: "my",
    recipientName: fixtureName,
    senderName: "WishBooth smoke",
    messageParagraphs: [
      "မွေးနေ့ မင်္ဂလာပါ သူငယ်ချင်းရေ!",
      "Second paragraph for the store-backed smoke fixture.",
    ],
    // Local media URLs that do not exist on disk: the wish page must still
    // render, and the OG route must fall back to the cream card.
    photos: [
      { url: "/api/media/smoke-missing-photo-1.jpg", label: "memory one", side: "left" },
      { url: "/api/media/smoke-missing-photo-2.jpg", label: "memory two", side: "right" },
    ],
    videoUrl: null,
    coverUrl: null,
    musicId: null,
    songUrl: null,
    createdAt: now,
    updatedAt: now,
    manageTokenHash: "0".repeat(64),
    ipHash: null,
  };
}

async function run() {
  console.log(`WishBooth smoke (part 1) — ${baseUrl}`);
  console.log(`WISH_DATA_DIR=${dataDir}`);

  // 1. Landing page
  const home = await fetchText("/");
  check("GET / -> 200", home.status === 200, `status ${home.status}`);
  check("GET / contains WishBooth", home.body.includes("WishBooth"));

  // 2. Seed wish (fallback when the store has no record)
  const seed = await fetchText("/w/myat-noe");
  check("GET /w/myat-noe -> 200", seed.status === 200, `status ${seed.status}`);
  check("seed page contains recipient name", seed.body.includes("Myat Noe"));

  const seedOgTitle = metaContent(seed.body, "property", "og:title");
  check(
    "seed og:title is \"Happy Birthday Myat Noe ♥\"",
    seedOgTitle === "Happy Birthday Myat Noe ♥",
    `got ${JSON.stringify(seedOgTitle)}`,
  );

  const seedOgImage = metaContent(seed.body, "property", "og:image");
  check(
    "seed page has og:image for /w/myat-noe/opengraph-image",
    typeof seedOgImage === "string" && seedOgImage.includes("/w/myat-noe/opengraph-image"),
    `got ${JSON.stringify(seedOgImage)}`,
  );

  const seedRobots = metaContent(seed.body, "name", "robots") ?? "";
  check(
    "seed page is noindex",
    seedRobots.includes("noindex"),
    `robots ${JSON.stringify(seedRobots)}`,
  );

  const missing = await fetchText("/w/doesnotexist");
  check("GET /w/doesnotexist -> 404", missing.status === 404, `status ${missing.status}`);

  // 2b. Seed OG image (real seed cover)
  const seedOg = await fetchBinary("/w/myat-noe/opengraph-image");
  check(
    "GET /w/myat-noe/opengraph-image -> 200",
    seedOg.status === 200,
    `status ${seedOg.status}`,
  );
  check(
    "seed OG image content-type is image/png",
    seedOg.contentType.startsWith("image/png"),
    `content-type ${seedOg.contentType}`,
  );
  check(
    "seed OG image is a non-trivial PNG (>5KB)",
    isPng(seedOg.bytes) && seedOg.bytes.byteLength > 5 * 1024,
    `${seedOg.bytes.byteLength} bytes, png=${isPng(seedOg.bytes)}`,
  );

  // 3. Store-backed fixture wish (bestie / my, no reachable cover)
  await mkdir(path.dirname(fixtureFile), { recursive: true });
  await writeFile(fixtureFile, `${JSON.stringify(buildFixture(), null, 2)}\n`, "utf8");
  try {
    const page = await fetchText(`/w/${fixtureSlug}`);
    check(`GET /w/${fixtureSlug} -> 200`, page.status === 200, `status ${page.status}`);
    check("fixture page contains recipient name", page.body.includes(fixtureName));

    const fixtureOgTitle = metaContent(page.body, "property", "og:title");
    check(
      `fixture og:title is "Happy Birthday ${fixtureName} ♥"`,
      fixtureOgTitle === `Happy Birthday ${fixtureName} ♥`,
      `got ${JSON.stringify(fixtureOgTitle)}`,
    );

    const fixtureOg = await fetchBinary(`/w/${fixtureSlug}/opengraph-image`);
    check(
      `GET /w/${fixtureSlug}/opengraph-image -> 200`,
      fixtureOg.status === 200,
      `status ${fixtureOg.status}`,
    );
    check(
      "fixture OG image content-type is image/png",
      fixtureOg.contentType.startsWith("image/png"),
      `content-type ${fixtureOg.contentType}`,
    );
    check(
      "fixture OG image is a PNG (cream fallback)",
      isPng(fixtureOg.bytes) && fixtureOg.bytes.byteLength > 0,
      `${fixtureOg.bytes.byteLength} bytes, png=${isPng(fixtureOg.bytes)}`,
    );
  } finally {
    await rm(fixtureFile, { force: true });
  }
}

run()
  .catch((error) => {
    failed += 1;
    console.log(`FAIL  smoke aborted: ${error instanceof Error ? error.message : String(error)}`);
  })
  .finally(() => {
    console.log(`\n${passed} passed, ${failed} failed`);
    if (failed > 0) process.exitCode = 1;
  });
