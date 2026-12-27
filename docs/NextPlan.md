# WishBooth roadmap

Help someone turn photos and a personal message into a gift they can share in about a minute. Aim to reuse the same photos and message for a wish link, a post or a short video.

Phase 1 is in implementation. Phase 2 has a separate implementation under review. Phase 3 is in preparation. Later phases are proposals to test with creators. The v1 product spec and architecture still govern published wishes.

## Phase 1 — Polish the birthday wish

- Make Back and Next lead to the previous and next available parts of the recipient journey. Keep progress accurate, avoid restarting the whole wish on Back and offer Replay at the end.
- Keep video and music independent. Show an uploaded clip even without music. Skip absent clips and empty optional sections. Without a song, finish at the flower with a personal closing and Replay. With music, keep the song finale.
- Smooth the letter and flower reveal. Keep Burmese characters intact, respect reduced motion and preserve the flower fallback on phones without WebGL.
- Let creators preview the same journey before publishing and return to their draft without losing edits.

Check all four combinations of clip and song, including Back and Replay. Check both vibes, English and Burmese, narrow phone screens, preview and a published wish. Watch for clipped text, overlapping controls and media continuing after exit.

## Phase 2 — Download a photo post

[Preparation and worktree plan](phase-2.md) · [Interactive sample](booth-prototype.html)

Start with one vertical Classic Booth photo strip. Let creators reorder and crop photos, choose a color and save a 9:16 image without publishing a link. Test whether people can make and save a post on their phone without help. Then consider Polaroid Memories, Scrapbook and Minimal designs, plus 4:5 and square exports.

## Phase 3 — Save a short video

[Video plan and export checks](phase-3.md)

Start with a silent 15-second reveal of the existing three photos, a caption, preview and MP4 download. Test export time and memory on phones before adding more effects. Only include music cleared for export.

## Phase 4 — Support more occasions

Try anniversaries first with the existing romantic design. Let demand guide further options such as friendship, graduation, Valentine's Day and everyday messages.

## Phase 5 — Try a flower shop

Offer a rose, tulip or lily with a short gift card. Keep a ready-made default so nobody has to design a bouquet. Test whether people choose flowers before investing in a Three.js shop, ten varieties or twenty arrangements.

## Decisions to defer

Keep creation simple. Leave out a freeform editor, accounts, public feed and paid restrictions. If creators ask for premium designs, bouquets or higher-quality exports, test one-time purchases before subscriptions.
