# Phase 3 — A 15-second photo strip video

Proposed v2 extension to [Classic Booth](phase-2.md). Preparation only. The first question is whether creators can save a playable Story on their phone from the strip they already made.

## Creator experience

Keep Save strip as the primary PNG action in /booth. Once all three images and the caption are ready, offer Preview video. Preview starts on tap, plays once and stops on the completed strip. Offer Replay, Edit and Save video. Show “Silent · 15 seconds · MP4” before export. Edit returns to the same draft. No second photo picker, publication or account.

Use one motion design called Photo Reveal. Preserve the chosen paper, order, framing and caption. Full-screen portrait zooms would throw away the horizontal crops that users just adjusted.

| Seconds | Visible action |
| --- | --- |
| 0–3 | Start with the first photo visible on the paper. Leave the remaining area blank. |
| 3–6 | Fade the second photo into its frame over 0.5 s. Keep both visible. |
| 6–9 | Reveal the third photo the same way. |
| 9–12 | Fade in the complete caption over 0.5 s. Skip this action for a blank caption. |
| 12–15 | Hold the complete strip so the recipient can read it or take a screenshot. |

No autoplay, flashing or automatic looping. Use instant reveals for reduced motion. Include English and Burmese controls, errors, progress and cancel. Keep a complete Burmese caption together.

## Build order

1. **Start from the reviewed Phase 2 code.** Use the reviewed tip of feature/booth-phase2 until it lands on master. A worktree based on the earlier master commit lacks the editor. Verify src/app/booth/page.tsx and src/lib/booth/{classic,layout}.ts exist before assigning implementation. Include this brief in any worker handoff.
2. **Prove phone export first.** Record a representative strip in iPhone Safari and Android Chrome. Open the saved file in the phone gallery and try importing it into a Story draft without posting. If either fails, keep PNG available and investigate that failure before expanding the editor.
3. **Render from one source.** Snapshot the ready 1080 × 1920 strip after fonts load. Draw it scaled to a separate 720 × 1280 canvas. Use the existing frame rectangles and caption area to reveal regions over the selected paper. No second image decode or crop math. Drive preview and recording with the same elapsed-time function. At the end draw the entire snapshot once to avoid seams. Discard stale previews on edits.
4. **Record locally.** Try canvas.captureStream(24) and MediaRecorder with H.264 MP4 at a target 4 Mbps. Check API and MIME support, then handle constructor, recording and playback failures. Collect chunks through the final data event. Verify the Blob loads, has correct dimensions and a usable duration before offering a download and manual-open link. Never relabel WebM as MP4.
5. **Make interruption safe.** Show elapsed progress and a keep-open message. Cancel on user request, page hide or exit. Stop tracks, cancel animation callbacks, ignore stale completions and release object URLs. Keep the editor draft after cancel or error while on the page. Unsupported devices get an explanation and Save strip. Never send photos to a server as a fallback.

## Feasibility evidence

A headless desktop Chrome 159.0.8154.113 probe recorded a moving rectangle on a 720 × 1280 canvas for 15 seconds at a requested 24 fps. Chrome played the resulting H.264 MP4. It reported 14.85 seconds of media and 15.31 seconds elapsed through playback start. This supports a local recording experiment. It does not establish photo quality, actual frame rate, phone support, memory usage or share compatibility.

## Release checks

- Unit-test the timeline at 0, 3, 3.25, 6, 9, 12 and 15 seconds, with blank captions and reduced motion. Compare the final rendered frame before encoding with the scaled PNG.
- Use three distinct photos including one panorama and a portrait. Reorder and crop, test all paper colors and English and Burmese captions. Confirm no photo or video uploads. Reopen the downloaded file and check orientation, first and last frames, and a duration of 14.5–15.5 seconds.
- Exercise unsupported codecs, failed start, empty output, cancellation, backgrounding, return to editing and three consecutive exports. Check for active tracks and memory growth. Verify PNG still saves after each failure.
- Record OS, browser, time, file size, playback and gallery import for each phone. Proposed target is a usable file within 25 seconds. Run typecheck, lint, unit tests, build and local smoke before integration.

Defer audio until export rights are documented per track. Do not reuse wish-page audio automatically. Also defer server rendering, extra templates, custom timing, uploaded clips and paid features until the phone trial succeeds.
