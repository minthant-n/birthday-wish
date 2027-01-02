#!/usr/bin/env node
// WishBooth smoke test — part 3 (T5a): part 1 checks (wish lookup, metadata + OG
// image, fixture store read), part 2 create flow over HTTP (upload sign → local
// PUT sink → GET media with bytes/content-type/Range, upload-sign errors, create
// a wish from two uploaded photos, created-wish page + OG image, invalid
// creates), and part 3 manage flow on the created wish (GET manage view with no
// secret fields, PUT edit reflected on the live page, invalid PUTs, unknown
// token 404s, DELETE 204 + media cleanup + subsequent 404s).
//
// Run against a built server in local-store mode. The server needs
// ALLOW_LOCAL_STORE=true (production build) and the SAME WISH_DATA_DIR that
// this script uses:
//
//   NEXT_PUBLIC_SITE_URL=http://localhost:3100 npm run build
//   DATA_DIR="$(mktemp -d)"
//   ALLOW_LOCAL_STORE=true WISH_DATA_DIR="$DATA_DIR" npx next start -p 3100 &
//   BASE_URL=http://localhost:3100 WISH_DATA_DIR="$DATA_DIR" npm run smoke
//
// Env: BASE_URL (default http://localhost:3000), WISH_DATA_DIR (default ./.data).
//
// Note: NEXT_PUBLIC_SITE_URL is baked in at build time, so the real seed-cover
// and created-wish OG images only render when the build's site URL matches this
// server's origin.

import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const baseUrl = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
const dataDir = path.resolve(process.env.WISH_DATA_DIR ?? "./.data");
const fixtureSlug = "smokefixture";
const fixtureName = "Smoke Fixture";
const fixtureFile = path.join(dataDir, "wishes", `${fixtureSlug}.json`);
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const VIDEO_MAX_BYTES = 20 * 1024 * 1024;

// Small valid JPEG (128x96, colorful pattern) used as the uploaded smoke photo.
// Its detail keeps the rendered OG cover PNG comfortably above 5KB.
const JPEG_FIXTURE_B64 = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCABgAIADASIAAhEBAxEB/8QAGwABAAIDAQEAAAAAAAAAAAAAAwEEAgUGAAf/xAAwEAABAwMEAQEHBAIDAAAAAAABAAIRAyExBBJBUWEFEyJxgZGh4TKxwfAGI0LR8f/EABoBAQADAQEBAAAAAAAAAAAAAAQBAgMFBwb/xAAuEQABBAAEAwcEAwEAAAAAAAABAAIDEQQTITESQfAiYYGhscHhBRRR0SMy8XH/2gAMAwEAAhEDEQA/APnrWwBMkDjtWAyM2Shki4WApgNAMdRmV9OXGDvvw2R2PtE0DcHCTBVhrDe14StZ8FBaNzRe+VnZgFnW/D9pLH2ibTMyIJEWhWAyDi6QMEqNhBBMk/WQoLhAL369Ulj7RNbxaw57T7PCQMgLzW3mJ7EYWZdlAA8/JKY+0TWZO3qQrAaeAkDO8EqNlj7tz1hRx5QOvXn+Uhj7Q7DcbQ7+VY2W7nhK1skW+Cx9m7dk9wsnOybI1tKY+0YZuFwJx8U4ZfKUNmFAZIETunJHKguEeu99e6Sx9ogwAC5ki904Z/ZStZ9VhsJMn6xhZOkyBtd+CSx9rmwwE2EjkKwG2+KUMjpQGuPkxiU3iyO8nu65cl5q19o9nVwfCZrYhKGTwrfp2gbXZ7WrOwWaO1nLOMNqdb690yEGQ0Frg0SAJThkDytxV9OouZ/qGx3F5BWpFFwcQ4Rwb4RosYK7Avyr1S3Mcw9pYez97dEfKEwYYSspgLwbL4IJkrUuyhf5WjH2ha0SDEzxynDTylDPC8GGwBB7MqnE6HTe0lr7RNpQ2/uz3lMGjF5wma2ZCx9mQQeSLk8qrnCEW3Xr5SWPtG0EN3QM3TNZHzS7PPyUBovmP3Kzc/K3NpTH2hAPKsBnjCUM8RZQGAgSMLLiMINm7SWPtcy1hy1sQbq5SoPqfpAjBJUhqvUABQYB0nNJi0B3XnUAzDqqL9M+kJdBbGVstA8ewFPBbK8YIIOFUoUt1emAYBcAdpvlExNGMgp0cv27+LktqASYGVratN4qP3sLXEkwVvQAMABV9dTa+gXEDc02K5mExvBLVaHRFf8AWc+VrQ2m+drTBm4kwfEymaxMGA/hRsJgQYnHIXXd/EL36+V0mPtDtDnCD0rAbZI1vKhrZEyL3wsePJ1uyUpr7RbABaL57WFbVezeWU2gkWJK3lDRs2B1WSSMYha/1P0mnSour6bcA27mZt2FQHgJDSrulNaKnpq4qPDXCHZnIP8AQtgGz+61Oipuq6umGjDgT4AW6DLgWEnKoH5Q059dFJw8rnDtItvu8QDYhOGWKVrJ4Xgz3zeZvlQXGOjveiex9rmQ28uJngq1TlgiLdLIMhQGxgC4lLvJvi168V5tHKQbaoc7ezoEQk2QUoZxCgNj3uu1JfljU3ft/qSJS82VYZrIZ/saZAyOVFaoasCIaCoDf7CxDAIkQPpdBMMUD8wD49fhTFDGHcQGqNrecx4sna3wlDBxwqXqGsboaAeGh1R1mtJ+/cfhJYHh4YNS7rvXQa9O2nDTEyMzhOG28LmG+t65tXfvYRP6CwR/3910ehrs1ulbWpyB/wAmzO09W/sQrz4WTAsDjqNlvHKHGltqbw9gcP8AxY1w11FzHXDwWx8UTAQZmFiGXLuYySUOV+XRISI5Gv2KCjpqVJpbTpwCer/n8q0KYskay68xkz1zJyVUyZe4u/ZMY5CKcRGTwcqwGJWtAWLWRcx88YWNiHvvySmvtc4AJ4t3cpmtShsX6WLWhrg4GOxldB0uURfPw68l5ox9o9ktxnu/zlOGR38kmwflWqNBjGDc0F0Xm6LiMU3CanUn26/S6OFidOabyVBrC4zwe00Boc57gABck4CtVKTSCQIPhcp69qHv1poXDKQFpySJn7qMHiGyi2+KQ+J0buEreUX0qziKL2VNpF2EGOv5VH/JdHUraSnXptLhRncAMA8/KFoKNWpQqtq0nFr2mQQu407jqNPTrQW72B22ZiRMStopTgnZg18uvVXDrXz5dp6Do6uj9MArNLX1HF5aRBbNgPoPutlT0WnFb2rdPSbVMneGAOk5ulDAZaZPXhOxv1USBrQ2ha0riaQEKWiJDvCyGleXQCP5Tt0z6bbtnzKFicQxja5lZ4SNzJLOiEN4jHhMGZ4ShhJsCoYzm4aeygOkyzprf+LtsfaJrLiBEZMpwzKVrOxheDOdojlUBy++0lr7XMbC1pIkjtWAzox8krWGwWGyZ/UR3CU9/wBvtrfLbZebMfawDcxH0VsGRfKltPlYhsNMgxGETFwBze2fyulgsaYHEgWCpcREX8xwtR616I/WuGo0pb7UCHNNt8Y+fF/tC3wYeVi1vvWkDi3wVoQMGK3tIkxbp38Wy5DR/wCO6urVB1QFGkM+8C4jxE/fvldiykGNa1rQ1oEAAQAOEu2y82mGgnntbSzuB12r/leqlsnEiayQdonhO1mZ/ZKGWWIYGkBt3eVgX5Op1tJY+1lQaPedybJVLWdKdvvQZt0iyscDZ5q/9igLIJDeeLJtsx5S+z/KjZMBotzCs5xgBG/XVp0btAibTkAESPjCsBnwS7O7LEN3AD9QJm3xUWINBqev33pTH2v/2Q==";
const JPEG_BYTES = Buffer.from(JPEG_FIXTURE_B64, "base64");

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

async function fetchBinary(route, headers = {}) {
  const response = await fetch(new URL(route, baseUrl), { redirect: "manual", headers });
  const contentType = response.headers.get("content-type") ?? "";
  const contentRange = response.headers.get("content-range");
  const acceptRanges = response.headers.get("accept-ranges");
  const bytes = new Uint8Array(await response.arrayBuffer());
  return { status: response.status, contentType, contentRange, acceptRanges, bytes };
}

async function postJson(route, body) {
  const response = await fetch(new URL(route, baseUrl), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    redirect: "manual",
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: response.status, json, text };
}

/** JSON request for any method (GET/DELETE send no body unless rawBody is set). */
async function sendJson(method, route, body, options = {}) {
  const payload =
    options.rawBody !== undefined
      ? options.rawBody
      : body === undefined
        ? undefined
        : JSON.stringify(body);
  const response = await fetch(new URL(route, baseUrl), {
    method,
    headers: payload === undefined ? undefined : { "content-type": "application/json" },
    body: payload,
    redirect: "manual",
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return {
    status: response.status,
    json,
    text,
    cacheControl: response.headers.get("cache-control") ?? "",
  };
}

async function fileExists(filePath) {
  try {
    await stat(filePath);
    return true;
  } catch {
    return false;
  }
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
  console.log(`WishBooth smoke (part 3) — ${baseUrl}`);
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

  // 4. Upload flow: sign → local PUT sink → GET media (part 2)
  const uploadedNames = [];
  let createdWishFile = null;
  let anniversaryWishFile = null;
  let boothWishFile = null;
  try {
    const signResponse = await postJson("/api/uploads/sign", {
      kind: "photo",
      contentType: "image/jpeg",
      size: JPEG_BYTES.byteLength,
    });
    check(
      "POST /api/uploads/sign (photo) -> 200",
      signResponse.status === 200,
      `status ${signResponse.status} body ${signResponse.text}`,
    );
    const signTarget = signResponse.json ?? {};
    const hasLocalTarget =
      signTarget.mode === "local" &&
      typeof signTarget.uploadUrl === "string" &&
      signTarget.uploadUrl.startsWith("/api/uploads/local/") &&
      typeof signTarget.publicUrl === "string" &&
      signTarget.publicUrl.startsWith("/api/media/");
    check("sign returns a local upload target", hasLocalTarget, JSON.stringify(signTarget));

    if (hasLocalTarget) {
      uploadedNames.push(signTarget.publicUrl.slice("/api/media/".length));

      const putResponse = await fetch(new URL(signTarget.uploadUrl, baseUrl), {
        method: "PUT",
        headers: { "content-type": "image/jpeg" },
        body: JPEG_BYTES,
        redirect: "manual",
      });
      const putText = await putResponse.text();
      let putJson = null;
      try {
        putJson = putText ? JSON.parse(putText) : null;
      } catch {
        putJson = null;
      }
      check("PUT local upload sink -> 201", putResponse.status === 201, `status ${putResponse.status} body ${putText}`);
      check("PUT returns { url: publicUrl }", putJson?.url === signTarget.publicUrl, `body ${putText}`);

      const media = await fetchBinary(signTarget.publicUrl);
      check("GET media -> 200", media.status === 200, `status ${media.status}`);
      check(
        "GET media bytes identical to upload",
        Buffer.compare(Buffer.from(media.bytes), JPEG_BYTES) === 0,
        `${media.bytes.byteLength} bytes vs ${JPEG_BYTES.byteLength}`,
      );
      check(
        "GET media content-type is image/jpeg",
        media.contentType.split(";")[0].trim() === "image/jpeg",
        `content-type ${media.contentType}`,
      );
      check(
        "GET media Accept-Ranges is bytes",
        media.acceptRanges === "bytes",
        `accept-ranges ${JSON.stringify(media.acceptRanges)}`,
      );

      const range = await fetchBinary(signTarget.publicUrl, { Range: "bytes=0-3" });
      check("GET media Range bytes=0-3 -> 206", range.status === 206, `status ${range.status}`);
      check(
        `Range response Content-Range is bytes 0-3/${JPEG_BYTES.byteLength}`,
        range.contentRange === `bytes 0-3/${JPEG_BYTES.byteLength}`,
        `content-range ${JSON.stringify(range.contentRange)}`,
      );
      check(
        "Range response body is the first 4 bytes",
        Buffer.compare(Buffer.from(range.bytes), JPEG_BYTES.subarray(0, 4)) === 0,
        `${range.bytes.byteLength} bytes`,
      );
    }

    // 4b. Upload-sign errors
    const tooLarge = await postJson("/api/uploads/sign", {
      kind: "video",
      contentType: "video/mp4",
      size: VIDEO_MAX_BYTES + 1,
    });
    check(
      "sign video > 20MB -> 413 file_too_large",
      tooLarge.status === 413 && tooLarge.json?.error === "file_too_large",
      `status ${tooLarge.status} body ${tooLarge.text}`,
    );

    const unsupported = await postJson("/api/uploads/sign", {
      kind: "photo",
      contentType: "text/plain",
      size: JPEG_BYTES.byteLength,
    });
    check(
      "sign photo text/plain -> 415 unsupported_type",
      unsupported.status === 415 && unsupported.json?.error === "unsupported_type",
      `status ${unsupported.status} body ${unsupported.text}`,
    );

    const badKind = await postJson("/api/uploads/sign", {
      kind: "document",
      contentType: "application/pdf",
      size: 1024,
    });
    check(
      "sign unknown kind -> 400 invalid_upload",
      badKind.status === 400 && badKind.json?.error === "invalid_upload",
      `status ${badKind.status} body ${badKind.text}`,
    );

    const uploadPhoto = async (label) => {
      const sign = await postJson("/api/uploads/sign", {
        kind: "photo",
        contentType: "image/jpeg",
        size: JPEG_BYTES.byteLength,
      });
      const target = sign.json;
      if (
        sign.status !== 200 ||
        typeof target?.uploadUrl !== "string" ||
        typeof target?.publicUrl !== "string"
      ) {
        check(`${label} upload: sign -> 200`, false, `status ${sign.status} body ${sign.text}`);
        return null;
      }
      const put = await fetch(new URL(target.uploadUrl, baseUrl), {
        method: "PUT",
        headers: { "content-type": "image/jpeg" },
        body: JPEG_BYTES,
        redirect: "manual",
      });
      if (put.status !== 201) {
        check(`${label} upload: PUT -> 201`, false, `status ${put.status}`);
        return null;
      }
      uploadedNames.push(target.publicUrl.slice("/api/media/".length));
      check(`${label} uploaded via sign + PUT`, true);
      return target.publicUrl;
    };

    // 5. Create wish from two uploaded photos (part 2)
    const photoOne = await uploadPhoto("photo 1");
    const photoTwo = await uploadPhoto("photo 2");
    if (photoOne && photoTwo) {
      const created = await postJson("/api/wishes", {
        recipientName: "Smoke Created",
        vibe: "bestie",
        language: "en",
        message:
          "Happy birthday from the WishBooth smoke test!\n\nSecond paragraph for the created wish.",
        photoUrls: [photoOne, photoTwo],
        musicId: null,
      });
      check("POST /api/wishes -> 201", created.status === 201, `status ${created.status} body ${created.text}`);
      const createdSlug = created.json?.slug;
      const createdToken = created.json?.manageToken;
      const createdKeys =
        created.json && typeof created.json === "object"
          ? Object.keys(created.json).sort().join(",")
          : "";
      check(
        "created slug matches /^[a-z0-9]{12}$/",
        typeof createdSlug === "string" && /^[a-z0-9]{12}$/.test(createdSlug),
        `got ${JSON.stringify(createdSlug)}`,
      );
      check(
        "created manageToken is 32 chars",
        typeof createdToken === "string" && createdToken.length === 32,
        `got ${typeof createdToken === "string" ? `${createdToken.length} chars` : typeof createdToken}`,
      );
      check(
        "create response exposes only slug + manageToken",
        createdKeys === "manageToken,slug",
        `keys ${createdKeys}`,
      );

      if (typeof createdSlug === "string" && /^[a-z0-9]{12}$/.test(createdSlug)) {
        createdWishFile = path.join(dataDir, "wishes", `${createdSlug}.json`);

        const createdPage = await fetchText(`/w/${createdSlug}`);
        check(`GET /w/${createdSlug} -> 200`, createdPage.status === 200, `status ${createdPage.status}`);
        check("created wish page contains recipient name", createdPage.body.includes("Smoke Created"));
        const createdOgTitle = metaContent(createdPage.body, "property", "og:title");
        check(
          "created wish og:title is \"Happy Birthday Smoke Created ♥\"",
          createdOgTitle === "Happy Birthday Smoke Created ♥",
          `got ${JSON.stringify(createdOgTitle)}`,
        );

        const createdOg = await fetchBinary(`/w/${createdSlug}/opengraph-image`);
        check(
          `GET /w/${createdSlug}/opengraph-image -> 200`,
          createdOg.status === 200,
          `status ${createdOg.status}`,
        );
        check(
          "created wish OG image content-type is image/png",
          createdOg.contentType.startsWith("image/png"),
          `content-type ${createdOg.contentType}`,
        );
        check(
          "created wish OG image is a PNG > 5KB (uploaded photo is the cover)",
          isPng(createdOg.bytes) && createdOg.bytes.byteLength > 5 * 1024,
          `${createdOg.bytes.byteLength} bytes, png=${isPng(createdOg.bytes)}`,
        );
      }

      // 5b. Invalid creates -> 400
      const validBase = {
        recipientName: "Smoke Invalid",
        vibe: "bestie",
        language: "en",
        message: "One paragraph is enough for the invalid-create checks.",
        photoUrls: [photoOne, photoTwo],
        musicId: null,
      };

      const onePhoto = await postJson("/api/wishes", { ...validBase, photoUrls: [photoOne] });
      check(
        "POST /api/wishes with 1 photo -> 400 invalid_input",
        onePhoto.status === 400 && onePhoto.json?.error === "invalid_input",
        `status ${onePhoto.status} body ${onePhoto.text}`,
      );

      const badUrl = await postJson("/api/wishes", {
        ...validBase,
        photoUrls: [photoOne, "https://evil.example/photo.jpg"],
      });
      check(
        "POST /api/wishes with disallowed photo URL -> 400 invalid_input",
        badUrl.status === 400 && badUrl.json?.error === "invalid_input",
        `status ${badUrl.status} body ${badUrl.text}`,
      );

      const badMusic = await postJson("/api/wishes", {
        ...validBase,
        musicId: "not-a-real-track",
      });
      check(
        "POST /api/wishes with unknown musicId -> 400 invalid_input",
        badMusic.status === 400 && badMusic.json?.error === "invalid_input",
        `status ${badMusic.status} body ${badMusic.text}`,
      );

      const badCover = await postJson("/api/wishes", {
        ...validBase,
        coverUrl: "/api/media/not-in-photo-urls.jpg",
      });
      check(
        "POST /api/wishes with coverUrl not in photoUrls -> 400 invalid_cover",
        badCover.status === 400 && badCover.json?.error === "invalid_cover",
        `status ${badCover.status} body ${badCover.text}`,
      );

      const badOccasion = await postJson("/api/wishes", {
        ...validBase,
        occasion: "wedding",
      });
      check(
        "POST /api/wishes with invalid occasion -> 400 invalid_input",
        badOccasion.status === 400 && badOccasion.json?.error === "invalid_input",
        `status ${badOccasion.status} body ${badOccasion.text}`,
      );

      // 5c. Anniversary create, page metadata, meta description and OG image.
      const anniversaryCreated = await postJson("/api/wishes", {
        recipientName: "Smoke Anniversary",
        vibe: "romantic",
        language: "my",
        occasion: "anniversary",
        message:
          "နှစ်ပတ်လည် မင်္ဂလာပါ!\n\nဒီနေ့လေးက မင်းနဲ့ ငါ့အတွက်ပါ။",
        photoUrls: [photoOne, photoTwo],
        musicId: null,
      });
      check(
        "POST /api/wishes with occasion anniversary -> 201",
        anniversaryCreated.status === 201,
        `status ${anniversaryCreated.status} body ${anniversaryCreated.text}`,
      );
      const anniversarySlug = anniversaryCreated.json?.slug;
      if (
        typeof anniversarySlug === "string" &&
        /^[a-z0-9]{12}$/.test(anniversarySlug)
      ) {
        anniversaryWishFile = path.join(dataDir, "wishes", `${anniversarySlug}.json`);
        const anniversaryPage = await fetchText(`/w/${anniversarySlug}`);
        check(
          `GET /w/${anniversarySlug} (anniversary) -> 200`,
          anniversaryPage.status === 200,
          `status ${anniversaryPage.status}`,
        );
        const anniversaryOgTitle = metaContent(
          anniversaryPage.body,
          "property",
          "og:title",
        );
        check(
          "anniversary og:title is \"Happy Anniversary Smoke Anniversary ♥\"",
          anniversaryOgTitle === "Happy Anniversary Smoke Anniversary ♥",
          `got ${JSON.stringify(anniversaryOgTitle)}`,
        );
        const anniversaryDescription = metaContent(
          anniversaryPage.body,
          "name",
          "description",
        );
        check(
          "anniversary meta description uses Burmese anniversary copy",
          anniversaryDescription ===
            "မင်းအတွက် ဖန်တီးထားတဲ့ နှစ်ပတ်လည်စာတစ်စောင် ♥",
          `got ${JSON.stringify(anniversaryDescription)}`,
        );
        check(
          "anniversary page contains no birthday-only wording",
          !anniversaryPage.body.includes("Happy Birthday") &&
            !anniversaryPage.body.includes("မွေးနေ့"),
        );
        const anniversaryOg = await fetchBinary(
          `/w/${anniversarySlug}/opengraph-image`,
        );
        check(
          "anniversary OG image -> 200 image/png",
          anniversaryOg.status === 200 &&
            anniversaryOg.contentType.startsWith("image/png") &&
            isPng(anniversaryOg.bytes),
          `status ${anniversaryOg.status} type ${anniversaryOg.contentType}`,
        );
      }

      // 5d. Vintage booth create, page render, edit, reopen and delete.
      const boothPhotoOne = await uploadPhoto("booth photo 1");
      const boothPhotoTwo = await uploadPhoto("booth photo 2");
      const boothPhotoThree = await uploadPhoto("booth photo 3");
      if (boothPhotoOne && boothPhotoTwo && boothPhotoThree) {
        const boothSettings = {
          style: "polaroid",
          paper: "rose",
          caption: "Smoke booth strip",
          focus: [0.2, 0.5, 0.8],
        };
        const boothCreated = await postJson("/api/wishes", {
          recipientName: "Smoke Booth",
          vibe: "romantic",
          language: "en",
          message:
            "A vintage booth wish for the smoke test!\n\nSecond paragraph.",
          photoUrls: [boothPhotoOne, boothPhotoTwo, boothPhotoThree],
          musicId: null,
          booth: boothSettings,
        });
        check(
          "POST /api/wishes with vintage booth -> 201",
          boothCreated.status === 201,
          `status ${boothCreated.status} body ${boothCreated.text}`,
        );
        const boothSlug = boothCreated.json?.slug;
        const boothToken = boothCreated.json?.manageToken;
        if (typeof boothSlug === "string" && typeof boothToken === "string") {
          boothWishFile = path.join(dataDir, "wishes", `${boothSlug}.json`);
          const boothManage = `/api/manage/${boothToken}`;
          const boothView = await sendJson("GET", boothManage);
          const boothWish = boothView.json?.wish;
          check(
            "manage GET keeps booth settings, focus and photo order",
            boothView.status === 200 &&
              JSON.stringify(boothWish?.booth) === JSON.stringify(boothSettings) &&
              JSON.stringify(boothWish?.photos?.map((photo) => photo.url)) ===
                JSON.stringify([boothPhotoOne, boothPhotoTwo, boothPhotoThree]),
            `status ${boothView.status} body ${boothView.text}`,
          );
          const boothPage = await fetchText(`/w/${boothSlug}`);
          check(
            "booth wish page renders the cinematic photo journey",
            boothPage.status === 200 &&
              boothPage.body.includes("wish-page--cinematic") &&
              boothPage.body.includes("Vintage photo booth"),
            `status ${boothPage.status}`,
          );
          const badBooth = await sendJson("PUT", boothManage, {
            recipientName: "Smoke Booth",
            vibe: "romantic",
            language: "en",
            message: "A vintage booth wish for the smoke test!\n\nSecond paragraph.",
            photoUrls: [boothPhotoOne, boothPhotoTwo, boothPhotoThree],
            booth: { ...boothSettings, style: "vintage" },
          });
          check(
            "PUT manage with invalid booth style -> 400 invalid_input",
            badBooth.status === 400 && badBooth.json?.error === "invalid_input",
            `status ${badBooth.status} body ${badBooth.text}`,
          );
          const updatedBooth = {
            style: "minimal",
            paper: "sage",
            caption: "Updated booth strip",
            focus: [0.9, 0.1, 0.5],
          };
          const reorderedPhotos = [boothPhotoTwo, boothPhotoOne, boothPhotoThree];
          const editedBooth = await sendJson("PUT", boothManage, {
            recipientName: "Smoke Booth",
            vibe: "romantic",
            language: "en",
            message: "An edited vintage booth wish.\n\nSecond paragraph.",
            photoUrls: reorderedPhotos,
            booth: updatedBooth,
          });
          const reopenedBooth = await sendJson("GET", boothManage);
          const reopened = reopenedBooth.json?.wish;
          check(
            "rewritten booth settings and photo order persist on reopen",
            editedBooth.status === 200 &&
              reopenedBooth.status === 200 &&
              JSON.stringify(reopened?.booth) === JSON.stringify(updatedBooth) &&
              JSON.stringify(reopened?.photos?.map((photo) => photo.url)) ===
                JSON.stringify(reorderedPhotos),
            `put ${editedBooth.status} get ${reopenedBooth.status} body ${reopenedBooth.text}`,
          );
          const clearBooth = await sendJson("PUT", boothManage, {
            recipientName: "Smoke Booth",
            vibe: "romantic",
            language: "en",
            message: "An edited vintage booth wish.\n\nSecond paragraph.",
            photoUrls: reorderedPhotos,
            booth: null,
          });
          check(
            "PUT clearing booth falls back to the original waterfall",
            clearBooth.status === 200 && clearBooth.json?.wish?.booth === null,
            `status ${clearBooth.status} body ${clearBooth.text}`,
          );
          const deleteBooth = await sendJson("DELETE", boothManage);
          check(
            "DELETE booth wish -> 204",
            deleteBooth.status === 204,
            `status ${deleteBooth.status}`,
          );
        }
      }

      // 6. Manage APIs by secret link (part 3)
      if (typeof createdSlug === "string" && typeof createdToken === "string") {
        const manageRoute = `/api/manage/${createdToken}`;
        const uploadsDir = path.join(dataDir, "uploads");
        const mediaNames = [photoOne, photoTwo].map((url) =>
          url.slice("/api/media/".length),
        );

        // 6a. GET manage view: public wish payload only
        const view = await sendJson("GET", manageRoute);
        check(
          "GET /api/manage/<token> -> 200 { wish } for the created slug",
          view.status === 200 && view.json?.wish?.slug === createdSlug,
          `status ${view.status} body ${view.text}`,
        );
        check(
          "GET /api/manage/<token> returns the created wish fields",
          view.json?.wish?.recipientName === "Smoke Created" &&
            view.json?.wish?.senderName === "" &&
            Array.isArray(view.json?.wish?.photos) &&
            view.json.wish.photos.length === 2 &&
            Array.isArray(view.json?.wish?.messageParagraphs) &&
            view.json.wish.messageParagraphs.length === 2,
          `body ${view.text}`,
        );
        check(
          "manage GET response has Cache-Control no-store",
          view.cacheControl === "no-store",
          `cache-control ${JSON.stringify(view.cacheControl)}`,
        );
        check(
          "manage GET defaults absent occasion to birthday",
          view.json?.wish?.occasion === "birthday",
          `body ${view.text}`,
        );
        const viewWishKeys =
          view.json?.wish && typeof view.json.wish === "object"
            ? Object.keys(view.json.wish)
            : [];
        check(
          "manage GET exposes no manageTokenHash, ipHash, id or raw token",
          viewWishKeys.length > 0 &&
            !viewWishKeys.includes("manageTokenHash") &&
            !viewWishKeys.includes("ipHash") &&
            !viewWishKeys.includes("id") &&
            !view.text.includes("manageTokenHash") &&
            !view.text.includes("ipHash") &&
            !view.text.includes(createdToken),
          `keys ${viewWishKeys.join(",")}`,
        );

        const editBody = {
          recipientName: "Smoke Edited",
          senderName: "Edited",
          vibe: "bestie",
          language: "en",
          message:
            "An edited birthday message from the WishBooth smoke test!\n\nSecond paragraph after the edit.",
          photoUrls: [photoOne, photoTwo],
          musicId: null,
        };

        // 6b. Malformed JSON -> 400 invalid_input
        const badJson = await sendJson("PUT", manageRoute, undefined, {
          rawBody: "{not-json",
        });
        check(
          "PUT /api/manage/<token> with malformed JSON -> 400 invalid_input",
          badJson.status === 400 && badJson.json?.error === "invalid_input",
          `status ${badJson.status} body ${badJson.text}`,
        );

        // 6c. Valid edit -> 200, reflected on the live wish page
        const edited = await sendJson("PUT", manageRoute, editBody);
        check(
          "PUT /api/manage/<token> -> 200 { wish } with new recipientName + senderName",
          edited.status === 200 &&
            edited.json?.wish?.slug === createdSlug &&
            edited.json?.wish?.recipientName === "Smoke Edited" &&
            edited.json?.wish?.senderName === "Edited",
          `status ${edited.status} body ${edited.text}`,
        );
        check(
          "PUT preserves slug, createdAt and photo URLs; updates paragraphs",
          edited.json?.wish?.createdAt === view.json?.wish?.createdAt &&
            JSON.stringify(edited.json?.wish?.photos?.map((photo) => photo.url)) ===
              JSON.stringify([photoOne, photoTwo]) &&
            Array.isArray(edited.json?.wish?.messageParagraphs) &&
            edited.json.wish.messageParagraphs.length === 2 &&
            edited.json.wish.messageParagraphs[0] ===
              "An edited birthday message from the WishBooth smoke test!",
          `body ${edited.text}`,
        );

        const editedPage = await fetchText(`/w/${createdSlug}`);
        check(
          `GET /w/${createdSlug} after edit -> 200 containing "Smoke Edited"`,
          editedPage.status === 200 && editedPage.body.includes("Smoke Edited"),
          `status ${editedPage.status}`,
        );
        const editedOgTitle = metaContent(editedPage.body, "property", "og:title");
        check(
          "edited wish og:title is \"Happy Birthday Smoke Edited ♥\"",
          editedOgTitle === "Happy Birthday Smoke Edited ♥",
          `got ${JSON.stringify(editedOgTitle)}`,
        );

        const anniversaryEdit = await sendJson("PUT", manageRoute, {
          ...editBody,
          occasion: "anniversary",
        });
        check(
          "PUT /api/manage/<token> with occasion anniversary -> 200",
          anniversaryEdit.status === 200 &&
            anniversaryEdit.json?.wish?.occasion === "anniversary",
          `status ${anniversaryEdit.status} body ${anniversaryEdit.text}`,
        );
        const anniversaryEditedPage = await fetchText(`/w/${createdSlug}`);
        const anniversaryEditedTitle = metaContent(
          anniversaryEditedPage.body,
          "property",
          "og:title",
        );
        const anniversaryEditedDescription = metaContent(
          anniversaryEditedPage.body,
          "name",
          "description",
        );
        check(
          "anniversary edit updates og:title + description with no birthday wording",
          anniversaryEditedTitle === "Happy Anniversary Smoke Edited ♥" &&
            anniversaryEditedDescription ===
              "An anniversary surprise made for you ♥" &&
            !anniversaryEditedPage.body.includes("Happy Birthday") &&
            !anniversaryEditedPage.body.includes("မွေးနေ့"),
          `title ${JSON.stringify(anniversaryEditedTitle)} desc ${JSON.stringify(anniversaryEditedDescription)}`,
        );
        const reopenedAnniversary = await sendJson("GET", manageRoute);
        check(
          "reopened manage view keeps occasion anniversary",
          reopenedAnniversary.status === 200 &&
            reopenedAnniversary.json?.wish?.occasion === "anniversary",
          `status ${reopenedAnniversary.status} body ${reopenedAnniversary.text}`,
        );

        // 6d. Invalid edits -> 400 and no state change
        const onePhotoEdit = await sendJson("PUT", manageRoute, {
          ...editBody,
          photoUrls: [photoOne],
        });
        check(
          "PUT /api/manage/<token> with 1 photo -> 400 invalid_input",
          onePhotoEdit.status === 400 && onePhotoEdit.json?.error === "invalid_input",
          `status ${onePhotoEdit.status} body ${onePhotoEdit.text}`,
        );

        const badCoverEdit = await sendJson("PUT", manageRoute, {
          ...editBody,
          coverUrl: "/api/media/not-in-photo-urls.jpg",
        });
        check(
          "PUT /api/manage/<token> with coverUrl not in photoUrls -> 400 invalid_cover",
          badCoverEdit.status === 400 && badCoverEdit.json?.error === "invalid_cover",
          `status ${badCoverEdit.status} body ${badCoverEdit.text}`,
        );

        const badOccasionEdit = await sendJson("PUT", manageRoute, {
          ...editBody,
          occasion: "wedding",
        });
        check(
          "PUT /api/manage/<token> with invalid occasion -> 400 invalid_input",
          badOccasionEdit.status === 400 &&
            badOccasionEdit.json?.error === "invalid_input",
          `status ${badOccasionEdit.status} body ${badOccasionEdit.text}`,
        );

        const afterInvalidEdits = await sendJson("GET", manageRoute);
        check(
          "invalid PUTs leave the wish unchanged",
          afterInvalidEdits.status === 200 &&
            afterInvalidEdits.json?.wish?.recipientName === "Smoke Edited" &&
            afterInvalidEdits.json?.wish?.occasion === "anniversary" &&
            afterInvalidEdits.json?.wish?.photos?.length === 2,
          `status ${afterInvalidEdits.status} body ${afterInvalidEdits.text}`,
        );

        // 6e. Unknown 32-char token -> 404 on GET/PUT/DELETE
        const unknownManageRoute = `/api/manage/${"a".repeat(32)}`;
        const unknownGet = await sendJson("GET", unknownManageRoute);
        check(
          "GET /api/manage/<unknown 32-char token> -> 404 not_found",
          unknownGet.status === 404 && unknownGet.json?.error === "not_found",
          `status ${unknownGet.status} body ${unknownGet.text}`,
        );
        const unknownPut = await sendJson("PUT", unknownManageRoute, editBody);
        check(
          "PUT /api/manage/<unknown 32-char token> -> 404 not_found",
          unknownPut.status === 404 && unknownPut.json?.error === "not_found",
          `status ${unknownPut.status} body ${unknownPut.text}`,
        );
        const unknownDelete = await sendJson("DELETE", unknownManageRoute);
        check(
          "DELETE /api/manage/<unknown 32-char token> -> 404 not_found",
          unknownDelete.status === 404 && unknownDelete.json?.error === "not_found",
          `status ${unknownDelete.status} body ${unknownDelete.text}`,
        );

        // 6f. DELETE -> 204, then 404s and local media cleanup
        const mediaBeforeDelete = await Promise.all(
          mediaNames.map((name) => fileExists(path.join(uploadsDir, name))),
        );
        check(
          "uploaded media files exist before DELETE",
          mediaBeforeDelete.every(Boolean),
          mediaNames.join(","),
        );

        const deleted = await sendJson("DELETE", manageRoute);
        check(
          "DELETE /api/manage/<token> -> 204 empty body",
          deleted.status === 204 && deleted.text === "",
          `status ${deleted.status} body ${JSON.stringify(deleted.text)}`,
        );
        check(
          "manage DELETE response has Cache-Control no-store",
          deleted.cacheControl === "no-store",
          `cache-control ${JSON.stringify(deleted.cacheControl)}`,
        );

        const gonePage = await fetchText(`/w/${createdSlug}`);
        check(
          `GET /w/${createdSlug} after DELETE -> 404`,
          gonePage.status === 404,
          `status ${gonePage.status}`,
        );
        const goneManage = await sendJson("GET", manageRoute);
        check(
          "GET /api/manage/<token> after DELETE -> 404 not_found",
          goneManage.status === 404 && goneManage.json?.error === "not_found",
          `status ${goneManage.status} body ${goneManage.text}`,
        );
        const repeatPut = await sendJson("PUT", manageRoute, editBody);
        check(
          "repeated PUT /api/manage/<token> after DELETE -> 404 not_found",
          repeatPut.status === 404 && repeatPut.json?.error === "not_found",
          `status ${repeatPut.status} body ${repeatPut.text}`,
        );
        const repeatDelete = await sendJson("DELETE", manageRoute);
        check(
          "repeated DELETE /api/manage/<token> -> 404 not_found",
          repeatDelete.status === 404 && repeatDelete.json?.error === "not_found",
          `status ${repeatDelete.status} body ${repeatDelete.text}`,
        );

        const mediaRemaining = [];
        for (const name of mediaNames) {
          if (await fileExists(path.join(uploadsDir, name))) mediaRemaining.push(name);
        }
        check(
          "DELETE removed the uploaded media files from the local uploads dir",
          mediaRemaining.length === 0,
          `still present: ${mediaRemaining.join(",")}`,
        );
      }
    }
  } finally {
    if (createdWishFile) await rm(createdWishFile, { force: true });
    if (anniversaryWishFile) await rm(anniversaryWishFile, { force: true });
    if (boothWishFile) await rm(boothWishFile, { force: true });
    for (const name of uploadedNames) {
      await rm(path.join(dataDir, "uploads", name), { force: true });
    }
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
