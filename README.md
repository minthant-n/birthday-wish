# WishBooth

A public, self-serve **birthday wish studio** (born from the original personal
`birthday-wish` letter site). Anyone can make a lovely animated birthday-wish
page — names, a message, 2–6 photos, an optional short clip and a song — and
share the unlisted link on Messenger. The recipient opens an envelope, reveals
photos, reads a typed letter, watches the clip, sees a flower bloom and lands on
a song page.

- **Live:** https://birthday-wish-flax-psi.vercel.app/ · example wish: https://birthday-wish-flax-psi.vercel.app/w/sample-wish
- **Stack:** Next.js 16 (App Router) · React 19 · TypeScript · SCSS · Supabase (Postgres + Storage, project `otthqjvkinnxswoftjtz`) · Vercel
- **Status:** v1 complete — all slices T1–T7 are implemented, tested, deployed and smoke-checked on production.

## Docs

| File | What it covers |
| --- | --- |
| [`docs/product-spec.md`](docs/product-spec.md) | Locked product decisions, scope, out-of-scope, success bar |
| [`docs/architecture.md`](docs/architecture.md) | Routes, data model, API contract, storage adapters, upload caps, env vars, verification |
| [`AGENTS.md`](AGENTS.md) | Instructions for coding agents working tickets in this repo |

## Quickstart

```bash
npm install
npm run dev          # http://localhost:3000
```

Local dev works with or without Supabase:

- **Local filesystem mode (no Supabase env):** API routes automatically use a gitignored `.data/` store (`.data/wishes/*.json`, `.data/uploads/*`), and `/w/sample-wish` + `/w/myat-noe` render from the metadata seed fallback.
- **Supabase mode:** set the variables below in `.env.local` (gitignored, never committed). The app then reads/writes `public.wishes` and the public `wish-media` Storage bucket.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://otthqjvkinnxswoftjtz.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key (`sb_publishable_…`) — used for signed uploads |
| `SUPABASE_SERVICE_ROLE_KEY` | Project secret key **or** legacy `service_role` JWT (server only, never exposed) |
| `NEXT_PUBLIC_SITE_URL` | Optional origin for link previews (defaults to the Vercel URL, then `http://localhost:3000`) |

```bash
npm run typecheck    # next typegen && tsc --noEmit
npm run lint
npm run build
npm test             # unit tests (tests/*.test.ts via tsx)
npm run smoke        # E2E HTTP smoke test against a running server (BASE_URL)
```

## Supabase (hosted project)

The CLI is a devDependency (`npx supabase …`). The project is linked under `supabase/.temp/` (gitignored); config lives in `supabase/config.jsonc`.

```bash
npx supabase login                                                 # once per machine
npx supabase link --project-ref otthqjvkinnxswoftjtz
npx supabase db push --dry-run --remote                            # preview
npx supabase db push --yes --remote                                # apply supabase/migrations/
node --env-file=.env.local scripts/seed-myat-noe.mjs               # seed the Myat Noe wish (Storage + wishes row)
node --env-file=.env.local scripts/seed-sample-wish.mjs           # seed the public sample wish (Storage + wishes row)
```

- `supabase/migrations/0001_init.sql` creates `public.wishes` (RLS on, no public policies — server-side service role only) and the public `wish-media` bucket. All app access goes through server route handlers with the service-role key; the browser only uses the publishable key for signed Storage uploads.
- `scripts/seed-myat-noe.mjs` uploads the original photos, clip, cover and avatars to `wish-media/seed/myat-noe/…`, upserts the `myat-noe` row, and prints the manage link only when the row is created for the first time. It is idempotent (missing local source files are skipped, existing Storage objects are kept).
- `scripts/seed-sample-wish.mjs` uploads the three sample photos (`public/images/sample/photo-{1,2,3}.jpg`) to `wish-media/sample/sample-wish/…` and upserts the `sample-wish` row behind the landing page's "See live example" link. It is idempotent, keeps an existing row's hash and prints no manage link.
- Vercel production env needs the three Supabase variables above (already configured for `min-thant/birthday-wish`).

## Build slices (DoneWhen tickets — all Done)

| Ticket | Slice | Deliverable |
| --- | --- | --- |
| T1 · V7-67 | 1 | Next.js + TypeScript port of the Romantic wish experience, seeded at `/w/myat-noe` |
| T2 · V7-68 | 2 | Domain model, vibe configs (romantic + bestie, en + my), validation, local + Supabase store adapters, SQL migration |
| T3a · V7-69 | 3 | Recipient experience: Bestie palette/theming, Burmese copy wiring, optional sections, WebGL fallback |
| T3b · V7-74 | 3 | Store-backed `/w/[slug]`, wish lookup, per-wish metadata + OG image, smoke part 1 |
| T4a · V7-70 | 4 | Upload + create APIs (`/api/uploads/sign`, local sink, media with Range, `POST /api/wishes`) and smoke part 2 |
| T4b · V7-75 | 4 | Creator wizard `/create` UI, browser helpers (compress, upload client, i18n, locale hook), English studio copy |
| T5a · V7-71 | 5 | Manage APIs (GET/PUT/DELETE by secret link) and smoke part 3 |
| T5b · V7-76 | 5 | Secret manage page `/manage/[token]` + edit-mode polish |
| T6a · V7-72 | 6 | Studio landing page (bilingual) + home metadata |
| T6b · V7-77 | 6 | Burmese studio UI copy + language toggles on `/create` and `/manage` |
| T7 · V7-73 | 7 | Seed Myat Noe wish into Supabase Storage, drop heavy media from git, deploy + production smoke |

## Music

The Music step offers built-in songs, **upload your own music** (MP3 / M4A / WAV / OGG, up to 30 seconds and 5 MB; duration checked in the browser, type/size on the server, stored in Supabase Storage `wish-media/audio/…`), or no music. Whichever is chosen plays on the recipient's "Memory of You" page and is removed with the wish on delete.

`src/lib/music.ts` defines four original, license-free instrumental loops in `public/music/` (each ~30–40 s, 128 kbps MP3, synthesized music-box / marimba arrangements for this project):

| Track | Vibe | File |
| --- | --- | --- |
| Blooming Heart (`romantic-bloom`) | Romantic | `public/music/romantic-bloom.mp3` |
| Lily Lullaby (`romantic-lullaby`) | Romantic | `public/music/romantic-lullaby.mp3` |
| Sunshine Squad (`bestie-sunshine`) | Bestie | `public/music/bestie-sunshine.mp3` |
| Confetti Party (`bestie-confetti`) | Bestie | `public/music/bestie-confetti.mp3` |

Each track has a round play/pause preview button in the wizard, and loops on the recipient's song page. The seeded Myat Noe wish keeps its original Cloudinary song.

## Known gaps

- No accounts/dashboard, no video export, no public gallery — by design for v1 (see `docs/product-spec.md`).

## Credits

The original personal birthday page for Myat Noe lives on as the seeded wish at
`/w/myat-noe`; her photos, letter, clip, cover and friends' wishes are preserved
in Supabase Storage + `public.wishes`. The public sample wish at `/w/sample-wish`
uses free-to-use Pexels photos (35224361, 37639104, 20362906). Myanmar text is set
in self-hosted Masterpiece Uni Serif and Padauk, both SIL OFL 1.1, from the
[font.saturngod.net](https://font.saturngod.net/) catalog (see `public/fonts/README.md`).
