# Myanmar fonts

Self-hosted WOFF2 fallbacks for Burmese text, chosen from the [font.saturngod.net](https://font.saturngod.net/) catalog (`saturngod/myanmar-unicode-fonts`):

- **Masterpiece Uni Serif** — serif fallback for headings and cursive accents, paired with Playfair Display.
- **Padauk** (regular / medium / semibold / bold) — clean UI and body fallback, paired with Inter.

Both are SIL Open Font License 1.1; see [OFL.txt](./OFL.txt). The `@font-face` rules in `src/app/globals.css` scope them to the Myanmar Unicode blocks, so English pages never download them.
