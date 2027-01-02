#!/usr/bin/env node
// Seed the public sample wish behind the landing page's "See live example" link.
//
// Usage:
//   node --env-file=.env.local scripts/seed-sample-wish.mjs
//
// Uploads public/images/sample/photo-{1,2,3}.jpg to wish-media/sample/sample-wish/
// and upserts the `sample-wish` row in public.wishes. Idempotent: re-running
// refreshes the content while keeping an existing row's hash.
//
// Sample photo sources (Pexels License, free to use):
//   photo-1: https://www.pexels.com/photo/35224361/
//   photo-2: https://www.pexels.com/photo/37639104/
//   photo-3: https://www.pexels.com/photo/20362906/

import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MEDIA_DIR = path.join(ROOT, "public/images/sample");
const BUCKET = "wish-media";
const PREFIX = "sample/sample-wish";
const SLUG = "sample-wish";
const SITE_URL = "https://birthday-wish-flax-psi.vercel.app";
const PHOTO_FILES = ["photo-1.jpg", "photo-2.jpg", "photo-3.jpg"];

const baseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
if (!baseUrl || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Run with: node --env-file=.env.local scripts/seed-sample-wish.mjs",
  );
  process.exit(1);
}

const supabase = createClient(baseUrl, serviceKey, { auth: { persistSession: false } });

function publicUrl(name) {
  return `${baseUrl}/storage/v1/object/public/${BUCKET}/${PREFIX}/${name}`;
}

async function uploadPhotos() {
  for (const name of PHOTO_FILES) {
    const bytes = await readFile(path.join(MEDIA_DIR, name));
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(`${PREFIX}/${name}`, bytes, { upsert: true, contentType: "image/jpeg" });
    if (error) throw new Error(`upload failed for ${name}: ${error.message}`);
    console.log(`uploaded ${PREFIX}/${name} (${bytes.byteLength} bytes)`);
  }
}

function buildContent() {
  return {
    slug: SLUG,
    vibe: "romantic",
    language: "en",
    occasion: "birthday",
    recipient_name: "Sofia",
    sender_name: "Alex",
    message_paragraphs: [
      "Happy Birthday, Sofia! 🎂\n\nAnother year of you — another year of big laughs, late-night talks and the kind of little moments I never want to forget. I'm so glad the world got you.",
      "I hope this year brings you everything that makes you smile: slow mornings, spontaneous adventures, and people who love you as much as you deserve. Make a wish, blow out the candles, and let today be all about you.",
      "You deserve every ounce of happiness this world has to offer. Happy birthday, always. ✨",
    ],
    photos: [
      { url: publicUrl("photo-1.jpg"), label: "make a wish", side: "left" },
      { url: publicUrl("photo-2.jpg"), label: "flowers for you", side: "right" },
      { url: publicUrl("photo-3.jpg"), label: "birthday magic", side: "center" },
    ],
    video_url: null,
    cover_url: publicUrl("photo-1.jpg"),
    music_id: "romantic-bloom",
    music_url: null,
    song_url: null,
    friends_wishes: null,
    booth: {
      style: "polaroid",
      paper: "rose",
      caption: "Our favorite memories",
      focus: [0.5, 0.5, 0.5],
      experience: "scrapbook",
    },
    updated_at: new Date().toISOString(),
  };
}

async function main() {
  await uploadPhotos();

  const existing = await supabase
    .from("wishes")
    .select("slug, manage_token_hash")
    .eq("slug", SLUG)
    .maybeSingle();
  if (existing.error) throw new Error(`lookup failed: ${existing.error.message}`);

  const rowHash = existing.data
    ? existing.data.manage_token_hash
    : createHash("sha256").update(randomBytes(24).toString("base64url")).digest("hex");

  const { error } = await supabase
    .from("wishes")
    .upsert({ ...buildContent(), manage_token_hash: rowHash }, { onConflict: "slug" });
  if (error) throw new Error(`upsert failed: ${error.message}`);

  const verify = await supabase
    .from("wishes")
    .select("slug, recipient_name")
    .eq("slug", SLUG)
    .single();
  if (verify.error) throw new Error(`verify failed: ${verify.error.message}`);

  console.log(`\nseeded sample wish: ${SITE_URL}/w/${SLUG}`);
  console.log(`row: ${verify.data.slug} (${verify.data.recipient_name})`);
}

main().catch((error) => {
  console.error("seed failed:", error instanceof Error ? error.message : String(error));
  process.exit(1);
});
