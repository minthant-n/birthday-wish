#!/usr/bin/env node
// Seed the Myat Noe wish into the linked Supabase project (Storage bucket + public.wishes).
//
// Usage:
//   node --env-file=.env.local scripts/seed-myat-noe.mjs
//
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (server-only).
// Idempotent: re-running re-uploads the seed media (upsert) and updates the row's
// content while keeping an existing manage link hash untouched. The manage link is
// printed only when the row is created for the first time.
//
// Source media lives in public/seed/myat-noe/ until T7 removes it from the repo; this
// script is meant to be run before the removal (or from a checkout that still has it).

import { createHash, randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MEDIA_DIR = path.join(ROOT, "public/seed/myat-noe");
const BUCKET = "wish-media";
const PREFIX = "seed/myat-noe";
const SLUG = "myat-noe";
const SITE_URL = "https://birthday-wish-flax-psi.vercel.app";

const baseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
if (!baseUrl || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Run with: node --env-file=.env.local scripts/seed-myat-noe.mjs");
  process.exit(1);
}

const supabase = createClient(baseUrl, serviceKey, { auth: { persistSession: false } });

const FILES = [
  { local: "photo-1.jpg", remote: "photo-1.jpg", type: "image/jpeg" },
  { local: "photo-2.jpg", remote: "photo-2.jpg", type: "image/jpeg" },
  { local: "photo-3.jpg", remote: "photo-3.jpg", type: "image/jpeg" },
  { local: "cover.jpg", remote: "cover.jpg", type: "image/jpeg" },
  { local: "video.mp4", remote: "video.mp4", type: "video/mp4" },
  { local: "avatars/myint-mon.png", remote: "avatars/myint-mon.png", type: "image/png" },
  { local: "avatars/myat-aung.png", remote: "avatars/myat-aung.png", type: "image/png" },
  { local: "avatars/aye-moe-saw.png", remote: "avatars/aye-moe-saw.png", type: "image/png" },
];

function publicUrl(remote) {
  return `${baseUrl}/storage/v1/object/public/${BUCKET}/${PREFIX}/${remote}`;
}

async function uploadAll() {
  let skipped = 0;
  let uploaded = 0;
  for (const file of FILES) {
    let bytes;
    try {
      bytes = await readFile(path.join(MEDIA_DIR, file.local));
    } catch {
      skipped += 1;
      continue;
    }
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(`${PREFIX}/${file.remote}`, bytes, { upsert: true, contentType: file.type });
    if (error) throw new Error(`upload failed for ${file.remote}: ${error.message}`);
    uploaded += 1;
    console.log(`uploaded ${PREFIX}/${file.remote} (${bytes.byteLength} bytes)`);
  }
  if (skipped > 0) {
    console.log(`local source media not found for ${skipped} file(s) — skipped upload; existing Storage objects are expected to be in place.`);
  }
  return { uploaded, skipped };
}

function buildContent() {
  return {
    slug: SLUG,
    vibe: "romantic",
    language: "en",
    occasion: "birthday",
    recipient_name: "Myat Noe",
    sender_name: "",
    message_paragraphs: [
      "Happy Birthday, Myat Noe! ✨\n\nSoft eyes, an independent spirit, and a heart as deep as the ocean. May your day be as beautifully serene and strong as you are. Happy Birthday.",
      "Wishing you the most beautiful day filled with love, laughter, and everything that makes you truly smile. Every pain and struggle you’ve overcome has only refined your strength, making you the incredibly amazing person you are today. May this journey ahead bring you endless joy, success, and unforgettable moments.",
      "Let the world fade into the background today; don't worry about the things around you, and just focus on celebrating your special day to the absolute fullest.",
      "You are a remarkable soul with so much light to offer, and I hope you receive all the love and kindness you so selflessly give to others. You deserve every ounce of happiness this world has to offer. ✨",
    ],
    photos: [
      { url: publicUrl("photo-1.jpg"), label: "our memory", side: "left" },
      { url: publicUrl("photo-2.jpg"), label: "sweet moments", side: "right" },
      { url: publicUrl("photo-3.jpg"), label: "nostalgic", side: "center" },
    ],
    video_url: publicUrl("video.mp4"),
    cover_url: publicUrl("cover.jpg"),
    music_id: null,
    song_url:
      "https://res.cloudinary.com/dh3z96fyw/video/upload/v1781950890/2026-06-20_16-36-44_rxkrez.mp3",
    friends_wishes: [
      {
        name: "Myint Mon",
        message:
          "Happy Birthday, my dear. I’m really happy for all the memories we’ve made together. Some were amazing but as you know some are better kept as our little secrets. But honestly, those moments are what make our friendship special. Thanks for all the laughs and memories. Hope this year brings you lots of happiness and good things. Love you bby, yann chit tl nw 🫶",
        avatar: publicUrl("avatars/myint-mon.png"),
      },
      {
        name: "Myat Aung",
        message:
          "Happy Birthday , my dear Snow 🎂🎉🎊May your day be filled with joy, laughter, and all the things you love. Wishing you endless happiness today and always.Luv u 🤍",
        avatar: publicUrl("avatars/myat-aung.png"),
      },
      {
        name: "Aye Moe Saw",
        message:
          "Hapi birthday Sweetie🤍🎂I pray the best for you 💗I love you bby 😘🫶🏼",
        avatar: publicUrl("avatars/aye-moe-saw.png"),
      },
    ],
    updated_at: new Date().toISOString(),
  };
}

async function main() {
  await uploadAll();

  const existing = await supabase
    .from("wishes")
    .select("slug, manage_token_hash")
    .eq("slug", SLUG)
    .maybeSingle();
  if (existing.error) throw new Error(`lookup failed: ${existing.error.message}`);

  const content = buildContent();
  let manageUrl = null;
  let manageTokenHash;
  if (existing.data) {
    manageTokenHash = existing.data.manage_token_hash;
  } else {
    const manageToken = randomBytes(24).toString("base64url");
    manageTokenHash = createHash("sha256").update(manageToken).digest("hex");
    manageUrl = `${SITE_URL}/manage/${manageToken}`;
  }

  const { error } = await supabase
    .from("wishes")
    .upsert({ ...content, manage_token_hash: manageTokenHash }, { onConflict: "slug" });
  if (error) throw new Error(`upsert failed: ${error.message}`);

  const verify = await supabase.from("wishes").select("slug, recipient_name").eq("slug", SLUG).single();
  if (verify.error) throw new Error(`verify failed: ${verify.error.message}`);

  console.log(`\nseeded wish: ${SITE_URL}/w/${SLUG}`);
  console.log(`row: ${verify.data.slug} (${verify.data.recipient_name})`);
  if (manageUrl) {
    console.log(`manage link (shown once, keep it safe): ${manageUrl}`);
  } else {
    console.log("existing wish updated; manage link unchanged");
  }
}

main().catch((error) => {
  console.error("seed failed:", error instanceof Error ? error.message : String(error));
  process.exit(1);
});
