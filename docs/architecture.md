# WishBooth — Architecture & contracts

This is the technical contract for every ticket. If a ticket and this document
disagree, stop and report the conflict rather than guessing.

## 1. Pages & routes

| Route | Kind | Ticket | Responsibility |
| --- | --- | --- | --- |
| `/` | server page | T6 | Studio landing, bilingual (UI locale), CTA to `/create` |
| `/create` | server shell + client wizard | T4 (edit plumbing T5) | Creator wizard, 5 steps, preview overlay, publish → success screen |
| `/w/[slug]` | server page, `dynamic = "force-dynamic"` | T1 seed, T3b store+OG | Recipient experience; `notFound()` unknown slug; `robots noindex` |
| `/w/[slug]/opengraph-image` | `opengraph-image.tsx`, `force-dynamic` | T3b | 1200×630 PNG preview (cover photo or cream card) |
| `/manage/[token]` | server shell + client page | T5 | Load wish by manage token, edit/delete |
| `POST /api/uploads/sign` | route handler | T4 | Validate upload metadata, issue upload target |
| `PUT /api/uploads/local/[name]` | route handler | T4 | Local fallback upload sink (dev/local-store mode only) |
| `GET /api/media/[name]` | route handler | T4 | Local fallback media server, supports `Range` for video |
| `POST /api/wishes` | route handler | T4 | Validate, rate-limit, create wish → `{ slug, manageToken }` |
| `GET /api/manage/[token]` | route handler | T5 | Return `{ wish }` for management |
| `PUT /api/manage/[token]` | route handler | T5 | Validate + update; preserves slug, createdAt, friendsWishes |
| `DELETE /api/manage/[token]` | route handler | T5 | Delete wish + best-effort media cleanup |

All route handlers: `export const runtime = "nodejs"` where `node:crypto`/`fs`
is used; every response sets `Cache-Control: no-store`; errors are JSON
`{ "error": "<snake_case_code>" }` with the status codes below.

## 2. Data model (`src/lib/types.ts`)

```ts
export type VibeId = "romantic" | "bestie";
export type Locale = "en" | "my";
export type PhotoSide = "left" | "right" | "center";

export interface WishPhoto {
  url: string;
  label: string;      // vibe default label, saved at create time
  side: PhotoSide;    // assigned by index: left, right, center, left, right, center
}

export interface FriendWish {
  name: string;
  message: string;
  avatar?: string;
}

/** Public, render-ready wish — never contains secrets. */
export interface Wish {
  slug: string;
  vibe: VibeId;
  language: Locale;
  recipientName: string;
  senderName: string;            // "" when not provided
  messageParagraphs: string[];   // 1..6
  photos: WishPhoto[];           // 2..6
  videoUrl: string | null;
  coverUrl: string | null;       // render falls back to photos[0].url
  musicId: string | null;        // id in MUSIC_TRACKS or null
  musicUrl?: string | null;      // custom uploaded song URL (mutually exclusive with musicId)
  songUrl?: string | null;       // legacy/seed direct URL only (Myat Noe seed)
  friendsWishes?: FriendWish[];  // legacy/seed only, render-only
  createdAt: string;             // ISO 8601
  updatedAt: string;             // ISO 8601
}

/** Input accepted by POST /api/wishes and PUT /api/manage/[token]. */
export interface WishInput {
  vibe: VibeId;
  language: Locale;
  recipientName: string;   // trimmed, 1..60
  senderName?: string;     // trimmed, 0..60, default ""
  message: string;         // raw text, 1..2000; paragraphs split on blank lines
  photoUrls: string[];     // 2..6 allowed media URLs, unique, order preserved
  videoUrl?: string | null;
  coverUrl?: string | null; // must be one of photoUrls or null/omitted → photos[0]
  musicId?: string | null;  // MUSIC_TRACKS id or null/omitted
  musicUrl?: string | null; // custom audio media URL; mutually exclusive with musicId
}

/** Server-only record — never send to a client. */
export interface WishRecord extends Wish {
  id: string;
  manageTokenHash: string;
  ipHash: string | null;
}
```

### Normalization (`src/lib/validation.ts`)

`wishInputSchema` (zod) + `normalizeWishInput(input): NormalizedWishInput` where

```ts
export interface NormalizedWishInput {
  vibe: VibeId;
  language: Locale;
  recipientName: string;
  senderName: string;
  messageParagraphs: string[];
  photos: WishPhoto[];        // label from vibe.copy[language].photoLabels[i % len], side pattern
  videoUrl: string | null;
  coverUrl: string | null;    // provided (must be in photoUrls) or photoUrls[0]
  musicId: string | null;
  musicUrl: string | null;    // custom uploaded song URL, or null
}
```

Rules:

- `message`: trim; split on blank lines (`/\n\s*\n/`); trim each; drop empties; require 1–6 paragraphs; each ≤ 600 chars; total raw input ≤ 2000 chars.
- `photoUrls`: 2–6 unique strings, each `isAllowedMediaUrl(url)`; order = display order.
- `videoUrl`: empty string → `null`; otherwise must pass `isAllowedMediaUrl`.
- `coverUrl`: empty/omitted → `photoUrls[0]`; if present it must be one of `photoUrls` (else 400 `invalid_cover`).
- `musicId`: empty/omitted → `null`; otherwise must exist in `MUSIC_TRACKS` (else 400).
- `musicUrl`: empty/omitted → `null`; otherwise must pass `isAllowedMediaUrl` (audio extensions included). Supplying both `musicId` and `musicUrl` → 400 `invalid_input`; when `musicUrl` is set the normalized `musicId` becomes `null`.
- `senderName`: omitted/empty → `""`.
- On update, `vibe`/`language`/`photoUrls` may change; `friendsWishes` and `songUrl` are never accepted from input and are preserved from the existing record by the store update.

### Tokens & IP (`src/lib/tokens.ts`, `src/lib/request.ts`)

- `newSlug()`: 12 chars from alphabet `abcdefghijkmnpqrstuvwxyz23456789` using `crypto.randomInt` (no ambiguous chars).
- `newManageToken()`: 32 URL-safe characters derived from 24 random bytes (base64url encoding).
- `hashToken(value)`: sha256 hex (`node:crypto`).
- `hashIp(ip)`: sha256 hex of the IP joined with the `IP_HASH_SALT` env value (dev default `wishbooth-dev-salt`).
- `getClientIp(req: Request)`: first entry of `x-forwarded-for`, else `x-real-ip`, else `"0.0.0.0"`.

### Media caps (`src/lib/media.ts`)

```ts
export const MIN_PHOTOS = 2;
export const MAX_PHOTOS = 6;
export const PHOTO_MAX_EDGE = 1600;          // browser compression target
export const PHOTO_TARGET_BYTES = 500_000;   // browser compression target
export const PHOTO_MAX_BYTES = 1_500_000;    // accepted upload hard limit
export const VIDEO_MAX_BYTES = 20 * 1024 * 1024;
export const VIDEO_MAX_SECONDS = 15;
export const AUDIO_MAX_BYTES = 5 * 1024 * 1024;   // custom song hard limit
export const AUDIO_MAX_SECONDS = 30;             // enforced in the browser (duration metadata); server checks type + size
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"] as const;
export const AUDIO_TYPES = ["audio/mpeg", "audio/mp4", "audio/wav", "audio/ogg"] as const;
export type UploadKind = "photo" | "video" | "audio";
export function isAllowedMediaUrl(url: string): boolean;
```

`isAllowedMediaUrl` accepts exactly:

1. Local fallback: `/api/media/<name>` where `<name>` matches `/^[a-z0-9-]+\.(jpg|jpeg|png|webp|mp4|webm|mov|mp3|m4a|wav|ogg)$/` (content-type aliases like `audio/x-m4a`, `audio/x-wav`, `audio/mp3` fold to the canonical `AUDIO_TYPES` values).
2. Supabase Storage (when `NEXT_PUBLIC_SUPABASE_URL` is set): prefix `${NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/wish-media/` followed by a safe path (no `..`, no whitespace/newlines).

## 3. Store & upload adapters

`src/lib/store/index.ts` (server-only) chooses the adapter:

- **Supabase mode** when `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are both non-empty.
- **Local mode** otherwise, but only when `process.env.NODE_ENV !== "production"` (or `ALLOW_LOCAL_STORE === "true"`). In production without Supabase env → `getWishStore()` throws; route handlers catch and return **503** `{ error: "store_unconfigured" }`.

Local data lives in `process.env.WISH_DATA_DIR ?? path.join(process.cwd(), ".data")`:

```
.data/wishes/<slug>.json      one WishRecord per file
.data/uploads/<name>          uploaded media bytes (served by GET /api/media/[name])
```

### Interfaces (`src/lib/store/types.ts`)

```ts
export interface CreateWishData {
  slug: string;
  vibe: VibeId;
  language: Locale;
  recipientName: string;
  senderName: string;
  messageParagraphs: string[];
  photos: WishPhoto[];
  videoUrl: string | null;
  coverUrl: string | null;
  musicId: string | null;
  songUrl?: string | null;
  friendsWishes?: FriendWish[] | null;
  manageTokenHash: string;
  ipHash: string | null;
}

export type UpdateWishData = Omit<CreateWishData, "slug" | "manageTokenHash" | "ipHash">;

export interface WishStore {
  createWish(data: CreateWishData): Promise<WishRecord>;
  getWishBySlug(slug: string): Promise<WishRecord | null>;
  getWishByManageTokenHash(hash: string): Promise<WishRecord | null>;
  /** Returns null when slug does not exist. Preserves slug, createdAt, songUrl, friendsWishes. */
  updateWish(slug: string, data: UpdateWishData): Promise<WishRecord | null>;
  deleteWish(slug: string): Promise<boolean>;
  countWishesByIpSince(ipHash: string, since: Date): Promise<number>;
}
```

Upload targets returned by the upload signer (`UploadSigner` in the same file):

- Supabase: `{ mode: "supabase", bucket, path, uploadToken, publicUrl }` (bucket name, object path, the signed-upload token value, public URL).
- Local: `{ mode: "local", uploadUrl, publicUrl }`.

```ts
export interface UploadSigner {
  createUploadTarget(input: {
    kind: UploadKind;
    contentType: string;
    size: number;
  }): Promise<UploadTarget>;
  /** Best-effort removal of media owned by a wish. Ignores foreign/seed URLs. */
  deleteByUrls(urls: string[]): Promise<void>;
}
```

### Supabase adapter (`src/lib/store/supabase.ts`)

- `import "server-only"`; never imported by client components.
- Client: `createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })`.
- Table `public.wishes` (snake_case columns): `id, slug, vibe, language, recipient_name, sender_name, message_paragraphs (jsonb), photos (jsonb), video_url, cover_url, music_id, music_url, song_url, friends_wishes (jsonb), manage_token_hash, ip_hash, created_at, updated_at` (`music_url` added by `0002_music_url.sql`).
- Storage bucket `wish-media` (public). Upload path: `photos/<uuid>.<ext>`, `videos/<uuid>.<ext>` or `audio/<uuid>.<ext>`.
- `createUploadTarget`: validate kind/contentType/size against caps first (also done in route), then `supabase.storage.from("wish-media").createSignedUploadUrl(path)` and `getPublicUrl(path)`. Return the Supabase target shape above using the signed-upload data (path + uploadToken) and the public URL.
- `deleteByUrls`: derive storage paths from public URLs with the bucket prefix, then `storage.from("wish-media").remove(paths)`; ignore errors.
- Migration SQL in `supabase/migrations/0001_init.sql`:

```sql
create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  vibe text not null check (vibe in ('romantic','bestie')),
  language text not null check (language in ('en','my')),
  recipient_name text not null,
  sender_name text not null default '',
  message_paragraphs jsonb not null,
  photos jsonb not null,
  video_url text,
  cover_url text,
  music_id text,
  song_url text,
  friends_wishes jsonb,
  manage_token_hash text not null,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists wishes_manage_token_hash_idx on public.wishes (manage_token_hash);
create index if not exists wishes_ip_hash_created_at_idx on public.wishes (ip_hash, created_at desc);
alter table public.wishes enable row level security;  -- no policies: service role only
insert into storage.buckets (id, name, public) values ('wish-media', 'wish-media', true)
  on conflict (id) do nothing;
```

### Local adapter (`src/lib/store/local.ts`)

- `import "server-only"`; uses `node:fs/promises`, `node:path`, `node:crypto`.
- `createWish`: ensure dirs, write `<slug>.json`, return record (`id` = randomUUID, timestamps ISO now).
- `getWishByManageTokenHash` / `countWishesByIpSince`: scan all `wishes/*.json` (fine at dev scale).
- `updateWish`: read → merge → set `updatedAt` → write; missing → null.
- Local upload: `createUploadTarget` returns `{ mode: "local", uploadUrl: "/api/uploads/local/<name>", publicUrl: "/api/media/<name>" }` where `<name>` = `<uuid>-photo.<ext>` or `<uuid>-video.<ext>` from contentType (`jpeg→jpg`, `png`, `webp`, `mp4`, `webm`, `mov`). `PUT /api/uploads/local/[name]` reads raw body, checks name pattern + size cap by extension, writes `.data/uploads/<name>`, returns 201 `{ url }`. `GET /api/media/[name]` serves with correct content-type, `Accept-Ranges: bytes`, `Range` → 206 + `Content-Range`, `Cache-Control: public, max-age=31536000, immutable`. Both return 404 in Supabase mode (local sink only) — `/api/media` never serves in Supabase mode.

### Client upload (`src/lib/upload-client.ts`)

```ts
export async function uploadMedia(file: File, kind: UploadKind): Promise<string>;
```

1. `POST /api/uploads/sign` `{ kind, contentType: file.type, size: file.size }` → `UploadTarget` (throws on non-2xx).
2. `mode === "supabase"`: `createClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY).storage.from(target.bucket).uploadToSignedUrl(target.path, target.uploadToken, file, { contentType: file.type })`; throw on `error`.
3. `mode === "local"`: `fetch(target.uploadUrl, { method: "PUT", headers: { "content-type": file.type }, body: file })`; throw on non-2xx.
4. Return `target.publicUrl`.

## 4. API contract

### `POST /api/uploads/sign`

- Body JSON `{ kind: "photo" | "video", contentType: string, size: number }`.
- Validate: kind; contentType in `PHOTO_TYPES`/`VIDEO_TYPES`; size ≤ `PHOTO_MAX_BYTES`/`VIDEO_MAX_BYTES` → 415 `unsupported_type`, 413 `file_too_large`, 400 `invalid_upload`.
- In-memory upload-sign limit: 60/hour per IP hash (env `RATE_LIMIT_UPLOADS_PER_HOUR`) → 429 `rate_limited`.
- 200 → `UploadTarget`.

### `POST /api/wishes`

- Body `WishInput`. Validate with zod → 400 `{ error: "invalid_input" }`.
- Rate limit: count wishes for this IP hash within the last hour via `store.countWishesByIpSince`; `>= RATE_LIMIT_WISHES_PER_HOUR` (default 10) → 429 `rate_limited`.
- Generate the slug, the raw manage token (returned only in this response), and its sha256 hash with `newSlug()`, `newManageToken()`, `hashToken()` from `src/lib/tokens.ts`.
- Create in store; if slug collision (rare) retry once with a new slug.
- **201** `{ slug, manageToken }` — the only time the raw token is returned.
- Store unconfigured → 503 `store_unconfigured`; unexpected errors → 500 `server_error` (log message server-side, never secrets).

### `GET /api/manage/[token]`

- `await params` → token; hash it with `hashToken(token)` → `store.getWishByManageTokenHash`.
- 200 `{ wish: toPublicWish(record) }`; 404 `{ error: "not_found" }`.

### `PUT /api/manage/[token]`

- Look up by token hash → 404 if missing.
- Validate body as `WishInput` → 400.
- `store.updateWish(slug, normalized + vibe/language/...)`; the adapter preserves `slug`, `createdAt`, `songUrl`, `friendsWishes`.
- 200 `{ wish: toPublicWish(updated) }`.

### `DELETE /api/manage/[token]`

- Look up by token hash → 404.
- Collect media URLs (photos, video, cover, not seed/foreign), `store.deleteWish(slug)`, then `signer.deleteByUrls(urls)` best-effort.
- 204 empty.

## 5. Vibe config (`src/lib/vibes.ts`)

```ts
export interface VibeColors {
  cream: string; blush: string; rose: string; gold: string; mutedRose: string;
  pageGradientEnd: string;   // soft bottom gradient tint (was #faf0e6)
  confetti: string[];
  particles: string[];
  flower: {
    petals: string[];        // 6 colors
    petalStroke: string;
    stem: string;
    leaf: string;
    centerOuter: string;
    centerInner: string;
    stamen: string;
    stamenTip: string;
  };
}

export interface VibeCopy {
  introTitle: string;        introSubtitle: string;
  introFrom: string;         // "from {name}" — shown only when senderName is non-empty
  envelopeWord: string;      openButton: string;     openingButton: string;
  openAria: string;
  memoriesUnit: string;      // "memories" → "1 / 3 memories"
  memoriesComplete: string;  letterWord: string;     // "Letter" → "Letter 2 / 4"
  friendsProgress: string;   almostThere: string;
  tapToOpen: string;         tapHint: string;        // "♥"
  readLetter: string;        continueReading: string;
  seeFriendsWishes: string;  oneMoreThing: string;   // last paragraph button when next is clip/bloom
  somethingSpecial: string;  photoAlt: string;       // "Memory {n}"
  photoLabels: string[];     // labels cycled for uploaded photos
  friendsHeading: string;    wishesCount: string;    // "{shown} / {total} wishes ♥"
  tapForNextWish: string;    nextWish: string;       // "Next wish ({shown}/{total}) →"
  continueToSurprise: string; friendsFooter: string;
  lastWish: string;          backToWish: string;
  songTitle: string;         songSubtitle: string;
  sentimentalLines: string[]; // 4 lines; "{name}" replaced with recipientName
  backToWishes: string;
  metaDescription: string;   // link-preview description
}

export interface Vibe {
  id: VibeId;
  name: Record<Locale, string>;
  tagline: Record<Locale, string>;
  colors: VibeColors;
  copy: Record<Locale, VibeCopy>;
  defaultMessages: Record<Locale, string[]>; // 3 starter messages per locale
}

export const VIBE_IDS = ["romantic", "bestie"] as const;
export const VIBES: Record<VibeId, Vibe>;
export function getVibe(id: VibeId): Vibe;
export function getVibeCopy(vibe: VibeId, locale: Locale): VibeCopy; // falls back to "en"
```

- **Romantic** colors = the current site palette: cream `#fdf6ee`, blush `#e8a4b8`, rose `#8b4a5a`, gold `#c9a96e`, mutedRose `#d4a0b0`, pageGradientEnd `#faf0e6`; confetti `["#e8a4b8","#c9a96e","#8b4a5a","#d4a0b0","#fdf6ee"]`; particles `["#e8a4b8","#d4a0b0","#c9a96e","#fdf6ee","#ecc5d0"]`; flower colors from the current `BloomingFlower.jsx` (`#fff0f3, #ffe4e9, #ffd6e0, #ffcad4, #ffc0cb, #ffe4e9`, stroke `#f8bbd0`, stem `#4a704f`, leaf `#5d8a66`, centerOuter `#f4c38c`, centerInner `#c9a96e`, stamen `#e8c97a`, stamenTip `#d4a040`).
- **Romantic EN copy** = the current strings: "A Letter", "For you ♥", "For you", "Click here...", "Opening...", "Open letter", "memories", "Memories complete ♥", "Letter", "Friends' wishes ♥", "Almost there...", "Tap to open", "♥", "Read the letter ♥", "Continue reading →", "See friends' wishes ♥", "Something Special...", "Memory {n}", labels `["our memory","sweet moments","nostalgic"]`, "Friends' Wishes for You", "{shown} / {total} wishes ♥", "Tap for the next wish ✿", "Next wish ({shown}/{total}) →", "Continue to surprise →", "So many people love you ♥", "Last Wish ♥", "← Back to Wish", "Memory of You", "A special song for you ♥", the 4 current sentimental lines (with `Myat Noe` → `{name}`), "Go Back to Wishes".
- **Bestie** palette (guidance, T2 finalizes): warm cream `#fff8ee`, coral blush `#ff9f8a`, raspberry rose `#a1465f`, sunny gold `#f2b84b`, muted `#f6b9a6`, gradient end `#fff1dc`; flower petals in sun-yellow/peach; playful copy.
- **Burmese copy**: every key present in `my`; natural, warm Burmese (not word-for-word English). Keep `{name}`, `{n}`, `{shown}`, `{total}` placeholders intact.
- Components set the vibe CSS custom properties (`--cream`, `--blush`, `--rose`, `--gold`, `--muted-rose`, `--page-gradient-end`) on the experience root and pass colors to `PetalParticles`, `BloomingFlower`, and confetti. No hardcoded romantic hex values in ported components after T3a.

## 6. Music library (`src/lib/music.ts`)

```ts
export interface MusicTrack {
  id: string;                    // e.g. "romantic-bloom"
  title: Record<Locale, string>;
  url: string;                   // "/music/<id>.mp3"
  vibes: VibeId[];
}
export const MUSIC_TRACKS: MusicTrack[];
export function getMusicTrack(id: string | null | undefined): MusicTrack | null;
export function getTracksForVibe(vibe: VibeId): MusicTrack[];
```

- Files: `public/music/<id>.mp3` — four original, license-free synthesized loops (romantic-bloom, romantic-lullaby, bestie-sunshine, bestie-confetti), ~30–40 s, 128 kbps MP3; served as static assets.
- Planned ids: `romantic-bloom`, `romantic-lullaby` (vibes: romantic), `bestie-sunshine`, `bestie-confetti` (vibes: bestie).
- The wizard offers `getTracksForVibe(vibe)` + "No music" (`musicId = null`) + **"Upload your own music"** (custom song, `musicUrl`), each built-in track and the custom item with a round play/pause preview button (`create-form__play-button`).
- Custom songs: `validateAudioFile(file)` (browser: canonical audio type via `isAllowedContentType("audio", …)`, size ≤ `AUDIO_MAX_BYTES`, duration via `<audio>` metadata ≤ `AUDIO_MAX_SECONDS`, returns `{ durationSeconds }`; error codes `unsupported_audio` / `audio_too_large` / `audio_too_long`), uploaded with `uploadMedia(file, "audio")`. Selecting a built-in track or "No music" clears the uploaded item; uploading a custom song clears `musicId`.
- The recipient song page resolves audio as `wish.musicUrl ?? getMusicTrack(wish.musicId)?.url ?? wish.songUrl ?? null`; `null` hides the CD player controls but still shows the page + lines.
- The manage DELETE route collects `musicUrl` among owned media so custom songs are removed from Storage/local uploads with the wish.

## 7. i18n for studio UI (`src/lib/i18n.ts`, `src/lib/use-ui-locale.ts`)

- `UI_COPY: Record<Locale, UiCopy>` owns all landing / create / manage copy (T4 adds the English `en` entries it needs; T6 completes Burmese `my` and the landing). No hardcoded UI strings in those components.
- `"use client"` hook `useUiLocale()`:
  - state `locale: Locale`, initial `"en"` (render-safe), then on mount read `localStorage["wishbooth:locale"]`; if absent use `navigator.language.toLowerCase().startsWith("my") ? "my" : "en"`.
  - `setLocale(locale)` persists to localStorage.
  - returns `{ locale, setLocale, t: UI_COPY[locale] }`.
- Wish pages never use `useUiLocale`; they use `wish.language` + `getVibeCopy(wish.vibe, wish.language)`.

## 8. Recipient experience (`src/components/WishExperience.tsx`)

The ported `App.jsx` becomes a client component:

```tsx
<WishExperience wish={wish} preview?: boolean />
```

- Three internal pages (`intro` → `wish` → `thinking`) with the existing `.page-wrapper` transition; `BgLilyPhotos` + `PetalParticles` background.
- All content comes from `wish` + `getVibeCopy(wish.vibe, wish.language)`.
- `Wish` (the view) flow:
  - photos one-by-one (`Tap to open`) → `Read the letter ♥`
  - paragraphs typewriter → `Continue reading →`; last paragraph button:
    - `hasFriends` → `copy.seeFriendsWishes` → FriendWishes
    - else `hasVideo` → `copy.oneMoreThing` → clip section
    - else → bloom trigger (`Something Special...` button)
  - friends' wishes (only when `wish.friendsWishes?.length`) → onDone → clip section if `hasVideo`, else bloom trigger
  - clip section (only when `hasVideo`): `<video controls playsInline preload="metadata">` + `Something Special...` button → `BloomingFlower`
  - `BloomingFlower` renders a **bouquet that pops up one flower at a time** (9 heads; stems draw just before their head, spring pop, leaves, ribbon at the tied base, sparks, gentle sway; `prefers-reduced-motion` shows it instantly). Bouquet recipe by vibe (`BloomingFlower` receives `vibeId`): **romantic** = 3 lilies + 4 roses + 2 tulips; **bestie** = 3 sunflowers + 4 daisies + 2 tulips. Colors still come from `vibe.colors.flower`. Buttons appear after the last pop (~3.4 s).
  - `BloomingFlower` onComplete → Thinking page; onBack → back to wish page
  - `ThinkingOfYou` page: CD disc + play/pause + `<audio loop src={songUrl}>` when `songUrl`; copy from vibe; recipient name interpolation; `Start from the beginning ♥` button (remounts the experience back to the intro envelope via a run key in `WishExperience`) and `Go Back to Wishes` (restarts the wish pages).
- `preview` mode: same visuals; disables analytics; nothing persisted.
- `PetalParticles` must not throw when WebGL is unavailable: try/catch around renderer creation, render nothing on failure (T3a).
- `senderName`: when non-empty, show `copy.introFrom.replace("{name}", senderName)` under the intro subtitle (small, subtle).
- CSS: the experience root is `.wish-experience` (`position: fixed; inset: 0; overflow: hidden`) — global `html/body` must stay scrollable for `/`, `/create`, `/manage`.
- Vibe theming: root sets the CSS custom properties from `vibe.colors`; SCSS uses those variables (hardcoded romantic rgba values may stay only where they are neutral).

## 9. Wizard (`src/components/create/`, T4 + T5)

- `CreateWizard` (client) renders `WishForm` with `mode="create"`.
- `WishForm` props: `{ mode: "create" } | { mode: "edit"; initialWish: Wish; manageToken: string }`. Shared 5-step form, mobile-first, single column:
  1. **Who** — recipientName*, senderName, vibe cards (name + tagline + palette dots), wish language (English / မြန်မာ, default = UI locale).
  2. **Message** — textarea (max 2000, shows paragraph count), 3 starter-message buttons from `vibe.defaultMessages[language]` (replace textarea content after confirm if non-empty).
  3. **Photos & clip** — photo file input (multiple, `image/jpeg,image/png,image/webp`), each compressed with `compressImage(file)` → preview thumbnails, remove, cover selector (default first). Clip input (`video/mp4,video/webm,video/quicktime`): if size > 20 MB or duration > 15 s reject with a clear message; preview + remove.
  4. **Music** — `getTracksForVibe(vibe)` + "No music" + "Upload your own music" dropzone (`data-testid="music-input"`, accepts MP3/M4A/WAV/OGG; shows name + duration chip + play/pause preview + remove once uploaded); one `<audio>` at a time; validation errors appear in the step alert.
  5. **Review & publish** — summary; "Preview wish" opens a full-screen overlay with `<WishExperience wish={draftWish} preview />` (draft photos = blob URLs for local files or existing URLs; labels/sides computed like the server); Publish button.
- Publish: `uploadMedia` sequentially for photos (in order), clip, and custom song (progress text; `musicId` is sent as `null` when `musicUrl` is uploaded), then `POST /api/wishes` with `WishInput`; on success show the **Success screen** (same page, state): share link `${origin}/w/${slug}`, Copy link, native share button when `navigator.share` exists, manage link `${origin}/manage/${manageToken}`, save `{ slug, manageToken }` to `localStorage["wishbooth:managed"]`, "Create another" resets. Errors keep the user's inputs and allow retry.
- Edit mode (T5): prefill from `initialWish`; existing media shown as URLs; adding new media compresses + uploads on save; removing existing media just drops the URL from the payload; cover falls back to first remaining photo; Save → `PUT /api/manage/[token]`; Delete → confirm → `DELETE /api/manage/[token]`.
- `compressImage(file)` (`src/lib/image-compress.ts`, browser-only): decode via `createImageBitmap` (fallback `Image`), scale so max edge ≤ 1600 px, encode JPEG (quality 0.82, step down to 0.75/0.65/0.55, then dims 1280/1024) until ≤ 500 KB; returns a new `File` named `*.jpg`. Decode failure → throw `Error("unsupported_image")`.
- `validateVideoFile(file)` (browser): size ≤ 20 MB, type allowed, duration via `<video>` metadata ≤ 15 s.

## 10. Metadata & link previews (T3b)

- `src/app/w/[slug]/page.tsx`: `export const dynamic = "force-dynamic"`; `generateMetadata` resolves the wish (`getWishForSlug`), returns `{}` when absent; title `Happy Birthday ${recipientName} ♥`; description = `copy.metaDescription`; `openGraph: { type: "website", url, title, description, images: [{ url: "${siteUrl}/w/${slug}/opengraph-image", width: 1200, height: 630 }] }`; `twitter: { card: "summary_large_image" }`; `robots: { index: false, follow: false }`.
- `src/app/w/[slug]/opengraph-image.tsx`: `size = { width: 1200, height: 630 }`, `contentType = "image/png"`, `export const dynamic = "force-dynamic"`; default `async function Image({ params })`: resolve wish → cover = `wish.coverUrl ?? wish.photos[0]?.url`; fetch absolute URL (`new URL(cover, getSiteUrl())`) → base64 data URI → `ImageResponse` with `<img>` covering 1200×630 (`objectFit: "cover"`). On missing/failed fetch: cream `#fdf6ee` card with centered `Happy Birthday ♥` using the built-in font.
- `getSiteUrl()` (`src/lib/site.ts`): `NEXT_PUBLIC_SITE_URL` → `VERCEL_PROJECT_PRODUCTION_URL` → `VERCEL_URL` → `http://localhost:3000`, no trailing slash.

## 11. Seed data (`src/lib/seed.ts`, `scripts/seed-myat-noe.mjs`, `scripts/seed-sample-wish.mjs`)

- The real Myat Noe wish lives in Supabase: row `slug = "myat-noe"` in `public.wishes` and media in `wish-media/seed/myat-noe/…` (3 photos, clip, cover, 3 avatars — uploaded by `scripts/seed-myat-noe.mjs`, which upserts the row idempotently and prints the manage link once on first creation). The original heavy media was removed from git in T7.
- The public sample wish lives in Supabase: row `slug = "sample-wish"` (vibe `romantic`, language `en`, recipient Sofia, sender Alex, 3 sample photos, built-in `romantic-bloom` song, no video/friends) and media in `wish-media/sample/sample-wish/…` uploaded from `public/images/sample/` by `scripts/seed-sample-wish.mjs` (idempotent, keeps an existing row's hash, prints no manage link). The landing page's "See live example" link targets it via `LIVE_EXAMPLE_PATH` in `src/lib/examples.ts`.
- `SEED_WISHES` also holds the matching metadata-only fallback for `sample-wish` (same 3 Storage photos, built-in `romantic-bloom` song) so the landing example works in local-store mode before Supabase is configured.
- `SEED_WISHES: Record<string, Wish>` in `src/lib/seed.ts` is a **metadata-only fallback** for `myat-noe`: vibe `romantic`, language `en`, recipientName `Myat Noe`, senderName `""`, the 4 original `messageParagraphs`, 3 photos with original labels/sides (`our memory`, `sweet moments`, `nostalgic`; left/right/center), `videoUrl`/`coverUrl`/avatars pointing at the public Supabase Storage URLs (`https://otthqjvkinnxswoftjtz.supabase.co/storage/v1/object/public/wish-media/seed/myat-noe/...`), `musicId: null`, `songUrl` = the original Cloudinary audio URL, the 3 original `friendsWishes`, fixed ISO timestamps.
- `getWishForSlug(slug)`: validate slug `/^[a-z0-9][a-z0-9-]{4,18}[a-z0-9]$/` (6–20 chars, lowercase alnum + hyphen, alnum at both ends — must accept the seeded `myat-noe`); `store.getWishBySlug` → if null, `SEED_WISHES[slug]` → public Wish or null. (The fallback keeps `/w/myat-noe` working in local-store mode and before Supabase is configured.)

## 12. Landing, manage & copy (T6, T5)

- Landing `/`: WishBooth hero + how-it-works (3 steps) + two vibe cards + CTA `/create` + short FAQ / privacy note; bilingual via `useUiLocale`; uses `/images/hero.png`, petals/flowers decor via CSS; static metadata with `metadataBase = getSiteUrl()`, OG `/og-cover.png` (or a new landing image).
- `/manage/[token]`: client page; on mount `GET /api/manage/<token>`; valid → `WishForm mode="edit"`; 404 → friendly "This manage link is invalid or the wish was deleted"; show link to view the wish after save; Delete is destructive (confirm step).

## 13. Environment variables

| Name | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | build/runtime | Absolute origin for OG/preview URLs |
| `NEXT_PUBLIC_SUPABASE_URL` | build/runtime | Supabase project URL (also enables Supabase media URL validation + client uploads) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser | Only used for `uploadToSignedUrl` in Supabase mode |
| `SUPABASE_SERVICE_ROLE_KEY` | server only | Store adapter; never exposed to client |
| `RATE_LIMIT_WISHES_PER_HOUR` | server | default 10 |
| `RATE_LIMIT_UPLOADS_PER_HOUR` | server | default 60 |
| `IP_HASH_SALT` | server | salt for IP hashing |
| `WISH_DATA_DIR` | server (local) | override `.data` directory |
| `ALLOW_LOCAL_STORE` | server | `"true"` to allow local store in a production build (smoke test) |

Put these names in a gitignored `.env.local` for local development; never commit real values.

## 14. Verification

- `npm run typecheck`, `npm run lint`, `npm run build` — every ticket.
- `npm test` — unit tests for pure logic (`tests/*.test.ts`, node test runner with `--import tsx`; use relative imports like `../src/lib/validation`).
- `npm run smoke` — `scripts/smoke.mjs` runs against a running server (`BASE_URL`, default `http://localhost:3000`) in local-store mode (`ALLOW_LOCAL_STORE=true`, temp `WISH_DATA_DIR`). Flow:
  1. `GET /` → 200 and contains `WishBooth`.
  2. `POST /api/uploads/sign` (photo) → target; local PUT bytes → public URL; `GET` media returns bytes.
  3. `POST /api/wishes` with valid input (2+ uploaded photos) → 201 `{ slug, manageToken }`.
  4. `GET /w/<slug>` → 200 HTML contains recipient name and `og:title`; unknown slug → 404.
  5. `GET /w/<slug>/opengraph-image` → 200, content-type `image/png`.
  6. `GET /api/manage/<token>` → 200; `PUT` rename + message → 200; `GET /w/<slug>` reflects change.
  7. Invalid `POST /api/wishes` (1 photo / bad url / bad musicId) → 400.
  8. `DELETE /api/manage/<token>` → 204; `GET /w/<slug>` → 404; `GET /api/manage/<token>` → 404.
  9. `GET /w/myat-noe` → 200 (seed fallback).
- Smoke must create isolated data: run the server with `WISH_DATA_DIR` pointing at a temp directory and `ALLOW_LOCAL_STORE=true` so production builds work without Supabase.
