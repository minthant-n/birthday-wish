# WishBooth

A public, self-serve **birthday wish studio** (born from the original personal
`birthday-wish` letter site). Anyone can make a lovely animated birthday-wish
page — names, a message, 2–6 photos, an optional short clip and a song — and
share the unlisted link on Messenger. The recipient opens an envelope, reveals
photos, reads a typed letter, watches the clip, sees a flower bloom and lands on
a song page.

- **Stack:** Next.js 16 (App Router) · React 19 · TypeScript · SCSS · Supabase (Postgres + Storage) · Vercel
- **Status:** Slice 0 (setup, docs, tracker) is in place; tickets `V7-*` in DoneWhen drive the build slice by slice.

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

No Supabase setup is needed for local dev: API routes automatically use a
filesystem store in `.data/` (gitignored). Production requires the Supabase
variables listed in `docs/architecture.md` §13 (put local values in `.env.local`).

```bash
npm run typecheck    # next typegen && tsc --noEmit
npm run lint
npm run build
npm test             # unit tests (tests/*.test.ts via tsx)
npm run smoke        # E2E HTTP smoke test against a running server (BASE_URL)
```

## Build slices (DoneWhen tickets)

| Ticket | Slice | Deliverable |
| --- | --- | --- |
| T1 | 1 | Next.js + TypeScript port of the Romantic wish experience, seeded at `/w/myat-noe` |
| T2 | 2 | Domain model, vibe configs (romantic + bestie, en + my), validation, local + Supabase store adapters, SQL migration |
| T3a | 3 | Recipient experience: Bestie palette/theming, Burmese copy wiring, optional sections, WebGL fallback (V7-69) |
| T3b | 3 | Store-backed `/w/[slug]`, wish lookup, per-wish metadata + OG image, smoke part 1 (V7-74) — parallel with T3a |
| T4a | 4 | Upload + create APIs and smoke part 2 (V7-70) — parallel with T4b |
| T4b | 4 | Creator wizard `/create` UI, browser helpers, English studio copy (V7-75) — parallel with T4a |
| T5a | 5 | Manage APIs (GET/PUT/DELETE by secret link) and smoke part 3 (V7-71) — parallel with T5b |
| T5b | 5 | Secret manage page `/manage/[token]` + edit-mode polish (V7-76) — parallel with T5a |
| T6a | 6 | Studio landing page (bilingual) + home metadata (V7-72) — parallel with T6b |
| T6b | 6 | Burmese studio UI copy + language toggles on `/create` and `/manage` (V7-77) — parallel with T6a |
| T7 | 7 | Seed Myat Noe wish into Supabase Storage, drop heavy media from git, deploy + production smoke |

## Credits

The original personal birthday page for Myat Noe lives on as the seeded wish at
`/w/myat-noe`; her photos, letter, clip, cover and friends' wishes are preserved.
