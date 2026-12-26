# WishBooth v1 — Product spec

> Locked decisions from the product grilling (Dec 2026). This file and
> `docs/architecture.md` are the contract; the same spec is stored in DoneWhen.

## One-liner

WishBooth is a public, self-serve **birthday wish studio**: anyone can make a
lovely animated birthday-wish page for someone in about a minute — add photos,
a message, an optional short clip and a song — and share the unlisted link on
Messenger. The recipient gets an experience like the original `birthday-wish`
site (envelope intro → photo reveals → typed letter → clip → blooming flower →
song page).

## Decisions

### Output (v1)

- **Link-first.** The deliverable is an unlisted shareable page `/w/<slug>`.
- Downloadable video export is **deferred (v2)**; keep the architecture friendly to it.
- The existing personal site (Myat Noe) becomes the first seeded wish at `/w/myat-noe` on the Romantic template.

### Audience & language

- Public self-serve, **Myanmar-first**, mobile-first.
- UI is **bilingual English + Burmese**; the creator picks the wish language (default = UI language).
- Wish chrome copy comes from the vibe template in the wish language (fallback English).

### Vibes (launch: 2)

| Vibe | Feel | Notes |
| --- | --- | --- |
| **Romantic** | Current lily / rose love-letter experience, visually as-is | Palette + flower colors match the current site |
| **Bestie / Friend** | Playful, confetti / balloons energy, warm palette | Same layout, different palette/flower/confetti colors and copy |

- Vibes are data-driven config (colors + copy + default messages); **no theme marketplace, no design editor**.

### Creator fields (v1)

- Recipient name, sender name (optional — shown as "from <name>" when set)
- Vibe (romantic / bestie) and wish language (en / my)
- Message: free text; paragraphs split on blank lines; **2–3 prewritten starter messages per vibe** to insert and edit
- Photos: **2–6**, each compressed in the browser
- Optional video clip (short)
- Music: a built-in library track (1–2 per vibe), a **custom uploaded song** (MP3/M4A/WAV/OGG, ≤30 s, ≤5 MB), or "no music"; the chosen song plays on the recipient's "Memory of You" page
- Cover: chosen among the uploaded photos (default = first photo); used for the song-page disc art and the link preview image
- Photo labels come from the vibe template (not user-editable in v1)

### Cut from v1 (explicitly out of scope)

- Friend-wishes in the creator form or wizard (render-only legacy data stays for the seeded Myat Noe wish)
- Full-length music uploads (custom songs are capped at 30 s and 5 MB; checked in-browser for duration and server-side for type/size)
- Custom themes / design editor
- Public gallery, explore, search
- User accounts / dashboards
- Video export / download
- Payments

### Publishing, privacy & trust

- **No accounts.** Create → publish → unlisted `/w/<slug>` with a random slug → success screen with copy link, native share (phone share sheet), and a **secret manage link** (`/manage/<token>`).
- Wish pages are `noindex` (unlisted). A wish exists only for someone who has the link.
- The manage token is shown once and saved in the creator's browser (localStorage convenience only; losing it means losing manage access — no recovery in v1). It is stored server-side only as a sha256 hash.
- Wishes stay live until deleted via the manage link.
- Every wish gets its **own link preview** in Messenger: title `Happy Birthday <name> ♥` and a 1200×630 image built from the cover photo (cream card fallback).

### Guardrails

- Publish rate limit: **10 wishes / hour / IP hash** (env `RATE_LIMIT_WISHES_PER_HOUR`).
- Upload-sign rate limit: **60 / hour / IP** (in-memory; env `RATE_LIMIT_UPLOADS_PER_HOUR`).
- Server-side validation of every input (zod) and media type/size.
- No CAPTCHA at launch; add Cloudflare Turnstile only if spam appears.
- No gallery → no content-moderation surface.
- IPs are stored only as a salted sha256 hash (`ipHash`), never raw.

### Upload caps

| Media | Cap |
| --- | --- |
| Photos | 2–6; compressed in-browser to long edge ~1600px, target ~≤500 KB; accepted upload ≤1.5 MB; JPEG/PNG/WebP only |
| Clip | ≤15 seconds, ≤20 MB; MP4/WebM/MOV; rejected (not transcoded) above caps |
| Music | built-in library tracks, or a custom upload: MP3/M4A/WAV/OGG, ≤30 s, ≤5 MB |

### Music

- Built-in library, free-cleared instrumental tracks, 1–2 per vibe + "Upload your own music" + "No music".
- Built-in audio files live in `public/music/<track-id>.mp3`; metadata in `src/lib/music.ts`.
- Custom songs upload to Supabase Storage `wish-media/audio/…` (local: `.data/uploads/`) and are stored in `wishes.music_url` (mutually exclusive with `music_id`); the song page plays `musicUrl` when set, else the built-in track / legacy seed URL. Custom songs are removed with the wish on delete.
- Missing/forbidden playback fails silently (never crashes the page).

### Seeded wish

- Myat Noe's existing wish = first real wish, slug `myat-noe`, Romantic vibe, English.
- Her original photos, clip, cover, avatars and 3 friends' wishes are preserved; friends' wishes are optional render-only data on her page.
- Media moves out of the repo bundle to Supabase Storage in the final slice; local dev keeps it under `public/seed/myat-noe/`.

### Name & hosting

- Product name: **WishBooth** (repo stays `birthday-wish`).
- v1 runs on a free `*.vercel.app` URL; custom domain later.

### Success bar (v1)

- 20 wishes created by people outside the founder's friend group.
- Several recipients open their wish on mobile without help.
- Free tiers only; no payments; architecture leaves room for paid extras later (HD video, themes, premium music).

## User journey (creator)

1. Landing `/` → "Create a wish".
2. `/create` wizard (mobile-first): Who → Message → Photos & clip → Music → Review & publish.
3. Publish uploads media, creates the wish, shows the link + share + manage link.
4. Recipient opens `/w/<slug>`: envelope intro → photo reveals → typed letter → optional clip → blooming flower → song page.

## User journey (recipient)

- Opens link on a phone (usually from Messenger); sees preview title + image.
- Taps the envelope → photos are revealed one by one → "Read the letter" typewriter paragraphs → optional friends' wishes (seed only) → optional clip → "Something Special..." → blooming flower → "Last Wish ♥" → song page with copy and music → "Go Back to Wishes".

## Out of scope for v1 roadmap notes

- v2 candidates: video export, friend-wishes creator flow, theme gallery, expiry options, accounts/dashboard, view counts, paid extras.
