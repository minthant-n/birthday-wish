# Phase 2 • Classic Booth

The first implementation is on feature/booth-phase2. [Try the sample strip](booth-prototype.html) in a browser. The sample editor tests whether a crop follows its photo through a reorder. It has no upload flow. The choices below are proposals for the first release.

## What a creator can do

Open Photo Booth directly from the studio. Choose three pictures, see the finished strip immediately, add a short dedication and save it without publishing. Keep the existing wish wizard and its 2–6 photo rules unchanged. Three fixed frames simplify the first layout but can crop tall portraits. If testers often lack a third picture, try a two-frame layout before adding more styles.

1. On the proposed /booth page show an example and “Choose 3 photos”. Never mix sample images into a real export. Show how many slots remain, allow replacement and explain unsupported files.
2. Put the live strip above the controls on phones. Select a thumbnail, adjust the crop, or move it up or down. Selection follows the photo. Show visible focus, selected position and disabled end controls. Support touch and keyboard.
3. Offer Cream, Rose and Sage paper with text labels. A short caption is optional. Keep a long private letter out of a public post. Show a fit warning before saving if the caption overflows. Support English and Burmese controls and captions.
4. Save a 1080 × 1920 PNG. Keep the draft after save or failure. Offer an image preview for manual saving if download is unavailable. Explain that leaving discards edits. No accounts, upload, database, tracking or published link required.

## Shared decisions before branching

- Use a client-only draft with an ordered array of three photo records once ready. Each record has a stable local id, decoded image, normalized focusX and focusY from 0 to 1 (default 0.5). Store selectedId separately. A move changes order only. Replace resets that photo's focus. Paper and caption belong to the strip. Keep local files out of WishInput.
- Accept JPEG, PNG and WebP per src/lib/media.ts. Check the existing browser decoder in src/lib/image-compress.ts before extracting anything. Decode sequentially, bound dimensions, release replaced images and temporary URLs and recover from decode failure without clearing other slots. Avoid repeated JPEG compression.
- One canvas draws both preview and download. Scale its display with CSS. At 1080 × 1920 draw three 968 × 514 frames at x 56 and y 56, 596, 1136. Cover each frame without distortion. Offset the excess source width and height by the corresponding focus fraction. Only expose adjustments on axes with overflow.
- Reserve the bottom 270 px for a centered caption. Load the actual font including Padauk before measuring and drawing. Respect grapheme boundaries. Check fit by measured width, never squeeze or silently truncate production text. Export the ready canvas via toBlob and handle null. The prototype uses simplified text sizing and vertical crop only.
- Agree on the draft type, draw signature, component props and localized copy keys in one shared base before splitting. Use the same reviewed base for every worktree. Untracked docs and uncommitted changes do not follow a new worktree, so include the brief in each handoff.

## Original worktree proposal

Codex implemented the first version in one isolated worktree. The original proposal below describes how to split future changes. These are ownership boundaries, not five simultaneous launches.

| Branch | Owns | Independent check |
| --- | --- | --- |
| feature/booth-layout | src/lib/booth/layout.ts and layout tests | Exact frame coordinates and portrait, landscape and square cover math |
| feature/booth-editor | src/components/booth/PhotoEditor.tsx and editor tests | Move twice, replace, cancel selection and retain the other crops |
| feature/booth-templates | src/lib/booth/classic.ts and drawing tests | One Classic design, three paper colors, caption fitting and Burmese font readiness |
| feature/booth-export | src/lib/booth/export.ts and export tests | Encode a supplied canvas, handle failure and release URLs |
| feature/booth-ui | src/app/booth, studio entry, locale tables and integration tests | Compose the other modules and verify the whole journey |

Start layout, editor and export independently once the shared contract is available and worker calibration permits. Drawing consumes layout. Integrate UI last. If assignments are small, combine layout with drawing and export with UI to avoid extra coordination. Keep work sequential while required. Keep changes on their topic branch until reviewed.

## Release checks

- Verify on iPhone Safari and Android Chrome, narrow screens and keyboard. Test portrait orientation metadata, large photos, corrupt input, rapid replacement, empty caption, Burmese combining marks, and repeated saves.
- Confirm no photo bytes leave the device. Compare the saved PNG with the preview, including order, crop, caption and paper. Confirm the wish creation and manage flows still work. Run typecheck, lint, tests, production build and local-store smoke.
- Give five people the same task with their own photos. Ask them to make a birthday Story without instructions. Proposed target is four unassisted saves within a minute each. Record where they hesitate and whether they would share the result. Decide on extra layouts or video after this test.

## First handoff and review

The layout module is src/lib/booth/layout.ts. Export frames in display order and sourceCrop(width, height, focusX, focusY) for positive decoded dimensions and normalized focus. Each rectangle has x, y, width and height in pixels. Preserve fractional source coordinates for canvas drawing.

From the worker checkout with tsx installed, run `node --import tsx scripts/check-booth-layout.mjs`. The independent review checks all frame positions and eight crops, including off-center panoramas, small images and fractional coordinates. Also include unit tests in the worker checkout for ongoing regression coverage.
