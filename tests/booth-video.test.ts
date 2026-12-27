import assert from "node:assert/strict";
import { test } from "node:test";
import { frames } from "../src/lib/booth/layout";
import {
  DURATION_MAX,
  DURATION_MIN,
  FADE_SECONDS,
  REVEAL_STARTS,
  VIDEO_DURATION,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  drawVideoFrame,
  isMp4MimeType,
  isUsableVideoMetadata,
  pickMp4MimeType,
  revealLevels,
  validateVideoBlob,
} from "../src/lib/booth/video";
import { copy } from "../src/app/booth/copy";

const withCaption = { hasCaption: true, reducedMotion: false };

test("Photo Reveal timeline reveals second, third and caption over 0.5s", () => {
  assert.deepEqual(revealLevels(0, withCaption), {
    second: 0, third: 0, caption: 0, complete: false,
  });
  assert.deepEqual(revealLevels(3, withCaption), {
    second: 0, third: 0, caption: 0, complete: false,
  });
  assert.equal(revealLevels(3.25, withCaption).second, 0.5);
  assert.equal(revealLevels(3.5, withCaption).second, 1);
  assert.deepEqual(revealLevels(6, withCaption), {
    second: 1, third: 0, caption: 0, complete: false,
  });
  assert.equal(revealLevels(6.25, withCaption).third, 0.5);
  assert.equal(revealLevels(9, withCaption).caption, 0);
  assert.equal(revealLevels(9.25, withCaption).caption, 0.5);
  assert.deepEqual(revealLevels(12, withCaption), {
    second: 1, third: 1, caption: 1, complete: false,
  });
  assert.deepEqual(revealLevels(15, withCaption), {
    second: 1, third: 1, caption: 1, complete: true,
  });
  assert.equal(REVEAL_STARTS.second, 3);
  assert.equal(REVEAL_STARTS.third, 6);
  assert.equal(REVEAL_STARTS.caption, 9);
  assert.equal(FADE_SECONDS, 0.5);
  assert.equal(VIDEO_DURATION, 15);
});

test("blank caption skips the caption reveal and reduced motion uses instant reveals", () => {
  const blank = { hasCaption: false, reducedMotion: false };
  assert.equal(revealLevels(9.25, blank).caption, 0);
  assert.equal(revealLevels(15, blank).complete, true);

  const instant = { hasCaption: true, reducedMotion: true };
  assert.equal(revealLevels(2.99, instant).second, 0);
  assert.equal(revealLevels(3, instant).second, 1);
  assert.equal(revealLevels(6, instant).third, 1);
  assert.equal(revealLevels(9, instant).caption, 1);
  assert.equal(revealLevels(12, instant).complete, false);
});

interface DrawCall {
  source: unknown;
  sx?: number; sy?: number; sw?: number; sh?: number;
  dx: number; dy: number; dw: number; dh: number;
  alpha: number;
  fill?: string;
}

function fakeContext() {
  const calls: DrawCall[] = [];
  let alpha = 1;
  const ctx = {
    globalAlpha: 1,
    fillStyle: "",
    fillRect(x: number, y: number, w: number, h: number) {
      calls.push({ source: "paper", dx: x, dy: y, dw: w, dh: h, alpha, fill: this.fillStyle });
    },
    drawImage(
      source: unknown,
      sx?: number, sy?: number, sw?: number, sh?: number,
      dx?: number, dy?: number, dw?: number, dh?: number,
    ) {
      if (dx === undefined || dy === undefined || dw === undefined || dh === undefined) {
        calls.push({ source, dx: 0, dy: 0, dw: VIDEO_WIDTH, dh: VIDEO_HEIGHT, alpha });
      } else {
        calls.push({ source, sx, sy, sw, sh, dx, dy, dw, dh, alpha });
      }
    },
  };
  Object.defineProperty(ctx, "globalAlpha", {
    get: () => alpha,
    set: (value: number) => { alpha = value; },
    enumerable: true,
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}

test("drawVideoFrame paints paper then scaled snapshot regions, and full snapshot at 15s", () => {
  const snapshot = { width: 1080, height: 1920 } as HTMLCanvasElement;
  const scale = VIDEO_WIDTH / 1080;

  const initial = fakeContext();
  drawVideoFrame(initial.ctx, snapshot, "cream", 0, withCaption);
  assert.equal(initial.calls[0].fill, "#fff8e9");
  assert.deepEqual(
    initial.calls.slice(1).map(c => [c.sx, c.sy, c.dx, c.dy, c.dw, c.dh, c.alpha]),
    [[frames[0].x, frames[0].y, frames[0].x * scale, frames[0].y * scale, frames[0].width * scale, frames[0].height * scale, 1]],
  );

  const mid = fakeContext();
  drawVideoFrame(mid.ctx, snapshot, "sage", 9.25, withCaption);
  assert.equal(mid.calls[0].fill, "#d6e8dd");
  assert.deepEqual(mid.calls.slice(1).map(c => c.alpha), [1, 1, 1, 0.5]);
  assert.equal(mid.ctx.globalAlpha, 1);

  const end = fakeContext();
  drawVideoFrame(end.ctx, snapshot, "rose", VIDEO_DURATION, withCaption);
  assert.equal(end.calls.length, 1);
  assert.deepEqual(end.calls[0], {
    source: snapshot, dx: 0, dy: 0, dw: VIDEO_WIDTH, dh: VIDEO_HEIGHT, alpha: 1,
  });
});

test("MP4 capability detection never accepts WebM and validates duration and dimensions", () => {
  assert.equal(isMp4MimeType("video/mp4;codecs=avc1.42E01F"), true);
  assert.equal(isMp4MimeType("video/webm;codecs=vp9"), false);
  assert.equal(pickMp4MimeType(() => false), null);
  assert.equal(pickMp4MimeType(() => true), "video/mp4;codecs=avc1.42E01F");
  assert.equal(pickMp4MimeType(type => type === "video/mp4"), null);

  const valid = { duration: 14.85, width: VIDEO_WIDTH, height: VIDEO_HEIGHT };
  assert.equal(isUsableVideoMetadata(valid), true);
  assert.equal(isUsableVideoMetadata({ ...valid, duration: 14.4 }), false);
  assert.equal(isUsableVideoMetadata({ ...valid, duration: 15.6 }), false);
  assert.equal(isUsableVideoMetadata({ ...valid, duration: DURATION_MIN - 0.1 }), false);
  assert.equal(isUsableVideoMetadata({ ...valid, duration: DURATION_MAX + 0.1 }), false);
  assert.equal(isUsableVideoMetadata({ ...valid, duration: Infinity }), false);
  assert.equal(isUsableVideoMetadata({ ...valid, width: 1080 }), false);
});

test("both locales have preview, replay, edit, save, progress and cancel copy", () => {
  for (const locale of ["en", "my"] as const) {
    const text = copy[locale];
    for (const key of [
      "previewVideo", "videoMeta", "videoPlaying", "videoExporting", "videoKeepOpen",
      "replay", "edit", "saveVideo", "downloadVideo", "cancel", "openVideo",
      "videoDone", "videoUnsupported", "videoFailed", "videoInterrupted",
    ] as const) {
      assert.ok(text[key].length > 0, `${locale}.${key}`);
    }
  }
});

test("validation reads decoded metadata before releasing the video", async () => {
  const video = {
    duration: 15, videoWidth: 720, videoHeight: 1280,
    onloadeddata: () => {},
    set src(url: string) { assert.ok(url); queueMicrotask(() => this.onloadeddata()); },
    removeAttribute() {},
    load() { this.duration = NaN; this.videoWidth = this.videoHeight = 0; },
  };
  Object.assign(globalThis, { document: { createElement: () => video }, window: globalThis });
  try {
    const blob = new Blob(["0000ftypisom"], { type: "video/mp4" });
    const result = await validateVideoBlob(blob);
    URL.revokeObjectURL(result.url);
    assert.equal(result.duration, 15);
    assert.equal(result.width, 720);
    assert.equal(result.height, 1280);
    assert.ok(Number.isNaN(video.duration));
  } finally {
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "window");
  }
});
