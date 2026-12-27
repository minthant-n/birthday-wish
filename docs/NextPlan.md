# WishBooth roadmap

Help someone turn photos and a personal message into a gift they can share in about a minute.

Status reflects the combined app on integration/phases-1-3 at 8d543b1. Phases 1 and 2 work locally. Video Studio was removed. Build Phase 4, then Phase 5, then prototype new photo experiences in Phase 6. The v1 spec still governs existing published wishes.

## Phase 1 — Polish the birthday wish

- Make Back and Next lead to the previous and next available parts of the recipient journey. Keep progress accurate, avoid restarting the whole wish on Back and offer Replay at the end.
- Keep video and music independent. Show an uploaded clip even without music. Skip absent clips and empty optional sections. Without a song, finish at the flower with a personal closing and Replay. With music, keep the song finale.
- Smooth the letter and flower reveal. Keep Burmese characters intact, respect reduced motion and preserve the flower fallback on phones without WebGL.
- Let creators preview the same journey before publishing and return to their draft without losing edits.

Check all four combinations of clip and song, including Back and Replay. Check both vibes, English and Burmese, narrow phone screens, preview and a published wish. Watch for clipped text, overlapping controls and media continuing after exit.

## Phase 2 — Download a photo post

[Preparation and worktree plan](phase-2.md) · [Interactive sample](booth-prototype.html)

The standalone booth now exports three photos as a 1080 × 1920 PNG in Classic, Polaroid, Scrapbook or Minimal. Creators can reorder, crop, choose paper and add a caption. The linked prototype shows only the original Classic design.

Still to verify on physical phones: saving from Safari and Chrome and completing a strip without help. Square and 4:5 formats can wait.

## Phase 3 — Video Studio retired

The [video experiment](phase-3.md) remains on its own branch. Keep the optional personal clip in a wish. Leave downloadable video generation out of the combined app.

## Phase 4 — Anniversary wishes

- [ ] Add Birthday and Anniversary to the existing creator and manage forms. Default missing values to Birthday. Keep occasion separate from vibe and language.
- [ ] Provide English and Burmese starter messages, intro, letter and closing copy. Never overwrite a message the creator edited when switching occasions.
- [ ] Carry the occasion through preview, validation, create, edit, both stores and the recipient page. Include the database migration and update link titles and social preview images.
- [ ] Test both languages and vibes, old links, edit and reopen. Check that an anniversary wish has no birthday-only wording in generated text or sharing previews.

Start with one additional occasion. Defer a calendar, reminders and a large catalog.

## Phase 5 — Choose a bouquet

- [ ] Offer the current vibe bouquet by default, plus Rose, Tulip and Lily as featured flowers. Reuse the five flower drawings in BloomingFlower. Show a small preview and an optional short gift note.
- [ ] Validate and save the selection and note through the same create, manage, local and Supabase paths. Keep existing wishes visually unchanged.
- [ ] Verify that preview and published bouquets match for both occasions, with and without music, in English and Burmese, including reduced motion and narrow screens.

Defer the 3D shop, paid limits and large arrangement catalog until people use the simple picker.

## Phase 6 — Bring the strip into the wish

Only begin after Phases 4 and 5.

1. Compare three tappable prototypes with the same photos and caption. Try a vintage booth printing a strip, a Polaroid camera developing a photo and a scrapbook with turning pages. Use existing Motion and SVG first. Pick one based on ease of use, legibility and phone performance.
2. Let creators use their strip in a wish without picking the photos again. Keep standalone PNG saving local. Explain when photos will be uploaded for publication. Preserve order, crop, paper, layout and caption through preview, publishing and editing.
3. Offer the chosen experience for three-photo wishes first. Keep the original waterfall for older links and other photo counts. Never discard extra photos. Reuse the existing letter, optional clip, bouquet and music finale.
4. Verify Back, Next, Replay, reduced motion and strip download from the recipient view. Refine the letter and flower transitions after testing the full journey.

## Decisions to defer

Keep creation simple. Leave out a freeform editor, accounts, public feed and paid restrictions. If creators ask for premium designs, bouquets or higher-quality exports, test one-time purchases before subscriptions.
