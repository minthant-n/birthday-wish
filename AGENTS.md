<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# WishBooth (`birthday-wish`)

WishBooth turns a one-person birthday letter site into a public, self-serve **birthday wish studio**: a creator fills a short wizard (names, message, 2–6 photos, optional short clip, built-in song, vibe + language) and gets an unlisted link `/w/<slug>` that plays an animated wish experience. No accounts; a secret manage link edits or deletes the wish.

## Read first (every ticket)

1. `docs/product-spec.md` — locked product decisions, scope, out of scope.
2. `docs/architecture.md` — routes, data model, API contract, storage adapters, limits.
3. Your DoneWhen ticket (description + done-when checklist) and the spec document in DoneWhen.

## Stack

- Next.js 16.5 (App Router) + React 19 + TypeScript (strict) + SCSS, deployed on Vercel.
- Supabase (Postgres + Storage) in production. A filesystem fallback in `.data/` (gitignored) is used automatically for local dev when Supabase env vars are absent — this is how the smoke test runs.
- framer-motion 12, three, canvas-confetti for the ported animations; zod for validation.
- **Next 16 notes:** `params` and `searchParams` are Promises (`const { slug } = await params`). Route handlers live in `src/app/api/**/route.ts` and export `GET`/`POST`/`PUT`/`DELETE`. Interactive components need `'use client'`. `next.config.ts` keeps `cacheComponents` off, so dynamic pages render per request. Use plain `<img>` (the `no-img-element` rule is off). When unsure about an API, read `node_modules/next/dist/docs/`.

## Commands (run from the repo root)

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on http://localhost:3000 |
| `npm run build` | Production build — must pass |
| `npm run start` | Serve the production build (used by smoke test) |
| `npm run typecheck` | `next typegen && tsc --noEmit` — must pass |
| `npm run lint` | ESLint — must pass with no errors |
| `npm test` | Unit tests: `tests/*.test.ts` via node test runner + tsx |
| `npm run smoke` | E2E HTTP smoke test (`scripts/smoke.mjs`) against `BASE_URL` (default `http://localhost:3000`) in local-store mode |

## Folder map (target)

```
src/app/                     App Router
  layout.tsx, globals.css    Root layout, fonts, base styles
  page.tsx                   /            studio landing (T6)
  create/page.tsx            /create      creator wizard (T4, edit plumbing T5)
  w/[slug]/page.tsx          /w/<slug>    recipient experience (T1 seed, T3 store/OG)
  w/[slug]/opengraph-image.tsx            per-wish 1200x630 preview (T3)
  manage/[token]/page.tsx    /manage/<t>  edit/delete a wish (T5)
  api/uploads/sign/route.ts  POST         validate + issue upload target
  api/uploads/local/[name]/route.ts  PUT  local-fallback upload sink
  api/media/[name]/route.ts  GET          local-fallback media server (Range ok)
  api/wishes/route.ts        POST         create wish
  api/manage/[token]/route.ts GET/PUT/DELETE  load/update/delete by manage token
  icon.svg                   favicon
src/components/              Client experience components ported from Vite (.tsx) + WishExperience
src/components/create/       Wizard / manage-form pieces (T3, T5)
src/lib/
  types.ts                   Wish, WishInput, WishRecord, VibeId, Locale ...
  vibes.ts                   VIBES config: colors + copy (en/my) + default messages
  music.ts                   MUSIC_TRACKS built-in library (metadata)
  i18n.ts, use-ui-locale.ts  UI copy for landing/create/manage + locale hook
  validation.ts              zod schemas + normalize helpers (message, photos, cover)
  tokens.ts                  slug, manage token, sha256 helpers
  media.ts                   caps, content types, isAllowedMediaUrl
  site.ts                    getSiteUrl()
  request.ts                 getClientIp(), hashIp()
  rate-limit.ts              publish limiter (store count) + in-memory upload signer limiter
  image-compress.ts          browser image resize/compress to JPEG
  upload-client.ts           uploadMedia(file, kind) -> public URL
  wishes.ts                  getWishForSlug(), toPublicWish(), seed fallback
  examples.ts                LIVE_EXAMPLE_PATH — sample wish linked from "See live example"
  seed.ts                    SEED_WISHES (sample-wish + Myat Noe fallbacks)
  store/types.ts             WishStore + UploadSigner interfaces
  store/local.ts             filesystem adapter (.data/)
  store/supabase.ts          Supabase adapter (server-only, service role key)
  store/index.ts             getWishStore(), getUploadSigner() (env-based selection)
supabase/migrations/         SQL migrations (wishes table, indexes, bucket)
scripts/smoke.mjs            E2E smoke test (local mode)
scripts/seed-myat-noe.mjs    seeds the myat-noe wish into Supabase Storage + public.wishes
scripts/seed-sample-wish.mjs seeds the public sample wish (Sofia/Alex) + public/images/sample photos
tests/                       Unit tests (node --test via tsx)
public/
  images/                    static UI art (lily-bg.jpg, hero.png, cd-cover.jpg ...) + sample/ wish photos
  music/                     built-in tracks: <track-id>.mp3
  fonts/                     self-hosted Myanmar WOFF2 (Padauk + Masterpiece Uni Serif, OFL) + licenses
docs/                        product-spec.md, architecture.md
```

## Ticket execution rules (OpenCode workers)

- Work only on the ticket key you were assigned. Read it, `docs/product-spec.md`, `docs/architecture.md` and `AGENTS.md` before editing.
- Use the DoneWhen MCP tools: fetch your ticket, move it to **In Progress** before edits, tick criteria with `check_criterion` only with observed evidence, and move to **In Review** when every criterion is ticked and checks pass. Never mark Done, never self-approve.
- **Never** `git add`, commit, push, create branches, or touch the index. Leave changes on disk for the parent to review.
- Stay inside the ticket's scope/owned paths; do not reformat or refactor unrelated files. Do not create files outside the documented folder map without a strong reason.
- No secrets in code, tickets, logs or test fixtures. `.env.local` is local-only; env variable names are documented in `docs/architecture.md` §13.
- Never commit `.data/`, uploaded media or `.env.local`.
- Keep copy in the i18n/vibe tables rather than hardcoding strings in components (once those tables exist for a surface).
- Run `npm run typecheck`, `npm run lint`, `npm run build` (plus `npm test` when tests exist) before reporting. Report files changed, commands + results, criteria evidence, and gaps.

## DoneWhen

- Workspace: `v7` (the only workspace reachable by this API token). Project (epic): **WishBooth** (`74cf41c5-f1db-4c3d-9574-45d519f123ff`).
- Spec document: **WishBooth v1 — product & architecture spec** in the project.
- Tickets in dependency order (T-numbers used across docs map to keys like this):

| Slice | Key | State | Blocked by | Title |
| --- | --- | --- | --- | --- |
| T1 | V7-67 | Done | — | Next.js + TypeScript port of the Romantic wish experience (seeded) |
| T2 | V7-68 | Done | V7-67 | Data layer: types, vibes (EN+MY), validation, store adapters, migration |
| T3a | V7-69 | Done | V7-68 | Recipient experience: vibe theming (Bestie), Burmese copy wiring, optional sections, WebGL fallback |
| T3b | V7-74 | Done | V7-68 | Store-backed `/w/[slug]`, wish lookup, metadata + OG image, smoke (part 1) — parallel with T3a |
| T4a | V7-70 | Done | V7-68, V7-69, V7-74 | Upload + create APIs and smoke part 2 — parallel with T4b |
| T4b | V7-75 | Done | V7-68, V7-69, V7-74 | Creator wizard `/create` UI, browser helpers, English studio copy — parallel with T4a |
| T5a | V7-71 | Done | V7-70, V7-75 | Manage APIs (GET/PUT/DELETE by secret link) and smoke part 3 — parallel with T5b |
| T5b | V7-76 | Done | V7-70, V7-75 | Secret manage page /manage/[token] + edit-mode polish — parallel with T5a |
| T6a | V7-72 | Done | V7-71, V7-76 | Studio landing page (bilingual) + home metadata — parallel with T6b |
| T6b | V7-77 | Done | V7-71, V7-76 | Burmese studio UI copy + language toggles on /create and /manage — parallel with T6a |
| T7 | V7-73 | Done | V7-72, V7-77 | Seed Myat Noe into Supabase, media cleanup, deploy + production smoke |

- Primary checkout for workers: `/Users/minthant/code/personal-project/birthday-wish` (run commands from there). A temporary symlink at the old scratch path points here while the V7-67 worker finishes; ignore it.
- T6a and T6b run in parallel in separate git worktrees; promote the next slice to Ready once its blockers are Done and reviewed by the owner.
- Mirrored in-repo: `docs/product-spec.md`, `docs/architecture.md`.

## Hard rules (never break)

- No accounts, no public gallery/search, no music uploads, no friend-wishes editing in the wizard (render-only legacy field for the seeded wish).
- Unlisted wishes: `/w/[slug]` has `robots: { index: false, follow: false }`.
- The Supabase **service role key** and `manageToken` hashes never reach client bundles. The manage token is high-entropy, stored only as sha256 hex, and returned once at creation.
- All API inputs are validated with zod; all API responses send `Cache-Control: no-store`.
