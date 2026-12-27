import { papers } from "./classic";
import { frames } from "./layout";

export const VIDEO_WIDTH = 720;
export const VIDEO_HEIGHT = 1280;
export const VIDEO_FPS = 24;
export const VIDEO_DURATION = 15;
export const VIDEO_BITRATE = 4_000_000;
export const FADE_SECONDS = 0.5;
export const REVEAL_STARTS = { second: 3, third: 6, caption: 9 } as const;
export const DURATION_MIN = 14.5;
export const DURATION_MAX = 15.5;
export const FINAL_FRAME_MS = 120;

const SOURCE_WIDTH = 1080;
const SOURCE_HEIGHT = 1920;
const CAPTION_TOP = frames[2].y + frames[2].height;
const CAPTION_REGION = {
  x: 0,
  y: CAPTION_TOP,
  width: SOURCE_WIDTH,
  height: SOURCE_HEIGHT - CAPTION_TOP,
};

const MP4_MIME_CANDIDATES = [
  "video/mp4;codecs=avc1.42E01F",
  "video/mp4;codecs=\"avc1.42E01F\"",
  "video/mp4;codecs=avc1.4D401F",
  "video/mp4;codecs=avc1.64001F",
];

export interface VideoSupport {
  supported: boolean;
  mimeType: string | null;
}

export type VideoErrorCode =
  | "unsupported"
  | "canvas"
  | "recording"
  | "empty"
  | "playback"
  | "cancelled";

export class VideoError extends Error {
  readonly code: VideoErrorCode;

  constructor(code: VideoErrorCode) {
    super(code);
    this.name = "VideoError";
    this.code = code;
  }
}

export interface RevealLevels {
  second: number;
  third: number;
  caption: number;
  complete: boolean;
}

export interface FrameOptions {
  hasCaption: boolean;
  reducedMotion: boolean;
}

export interface VideoRenderInput extends FrameOptions {
  canvas: HTMLCanvasElement;
  snapshot: HTMLCanvasElement;
  paper: keyof typeof papers;
  signal?: AbortSignal;
  onProgress?: (elapsed: number) => void;
}

export function revealLevels(
  elapsed: number,
  options: Pick<FrameOptions, "hasCaption" | "reducedMotion">,
): RevealLevels {
  const t = Math.max(0, Math.min(VIDEO_DURATION, elapsed));
  const fade = (start: number) => {
    if (t < start) return 0;
    if (options.reducedMotion || t >= start + FADE_SECONDS) return 1;
    return (t - start) / FADE_SECONDS;
  };
  return {
    second: fade(REVEAL_STARTS.second),
    third: fade(REVEAL_STARTS.third),
    caption: options.hasCaption ? fade(REVEAL_STARTS.caption) : 0,
    complete: t >= VIDEO_DURATION,
  };
}

/** Draw the scaled ready snapshot with time-based reveals over the chosen paper. */
export function drawVideoFrame(
  ctx: CanvasRenderingContext2D,
  snapshot: HTMLCanvasElement,
  paper: keyof typeof papers,
  elapsed: number,
  options: FrameOptions,
): void {
  const scale = VIDEO_WIDTH / SOURCE_WIDTH;
  const levels = revealLevels(elapsed, options);
  ctx.globalAlpha = 1;
  if (levels.complete) {
    ctx.drawImage(snapshot, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
    return;
  }
  ctx.fillStyle = papers[paper];
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
  const region = (
    rect: { x: number; y: number; width: number; height: number },
    alpha: number,
  ) => {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(
      snapshot,
      rect.x,
      rect.y,
      rect.width,
      rect.height,
      rect.x * scale,
      rect.y * scale,
      rect.width * scale,
      rect.height * scale,
    );
  };
  region(frames[0], 1);
  region(frames[1], levels.second);
  region(frames[2], levels.third);
  region(CAPTION_REGION, levels.caption);
  ctx.globalAlpha = 1;
}

export function isMp4MimeType(type: string): boolean {
  return type.split(";")[0].trim().toLowerCase() === "video/mp4";
}

/** Only H.264-in-MP4 containers qualify; WebM is never treated as MP4. */
export function pickMp4MimeType(
  isSupported: (type: string) => boolean,
): string | null {
  for (const type of MP4_MIME_CANDIDATES) {
    if (isMp4MimeType(type) && isSupported(type)) return type;
  }
  return null;
}

export function detectVideoSupport(): VideoSupport {
  const canCapture =
    typeof window !== "undefined" &&
    typeof window.MediaRecorder === "function" &&
    typeof HTMLCanvasElement !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function" &&
    typeof window.MediaRecorder.isTypeSupported === "function";
  if (!canCapture) return { supported: false, mimeType: null };
  const mimeType = pickMp4MimeType(type => window.MediaRecorder.isTypeSupported(type));
  return { supported: mimeType !== null, mimeType };
}

export function isUsableVideoMetadata(meta: {
  duration: number;
  width: number;
  height: number;
}): boolean {
  return (
    Number.isFinite(meta.duration) &&
    meta.duration >= DURATION_MIN &&
    meta.duration <= DURATION_MAX &&
    meta.width === VIDEO_WIDTH &&
    meta.height === VIDEO_HEIGHT
  );
}

/** Drives both preview playback and recording from real elapsed time. */
export function runTimeline(
  callbacks: {
    onFrame: (elapsed: number) => void;
    onDone: () => void;
    onCancel: () => void;
  },
  signal?: AbortSignal,
): () => void {
  let raf = 0;
  let timer = 0;
  let stopped = false;
  const finish = (cancelled: boolean) => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
    if (cancelled) callbacks.onCancel();
  };
  const onAbort = () => finish(true);
  if (signal?.aborted) {
    finish(true);
    return () => {};
  }
  signal?.addEventListener("abort", onAbort, { once: true });
  const startedAt = performance.now();
  const tick = () => {
    if (stopped) return;
    const elapsed = Math.min(VIDEO_DURATION, (performance.now() - startedAt) / 1000);
    callbacks.onFrame(elapsed);
    if (elapsed >= VIDEO_DURATION) {
      timer = window.setTimeout(() => {
        if (stopped) return;
        stopped = true;
        signal?.removeEventListener("abort", onAbort);
        callbacks.onDone();
      }, FINAL_FRAME_MS);
      return;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => finish(true);
}

function targetContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new VideoError("canvas");
  return ctx;
}

/** Plays the 15-second reveal once on the 720 × 1280 canvas. */
export function runVideoTimeline(input: VideoRenderInput): Promise<void> {
  const ctx = targetContext(input.canvas);
  const options: FrameOptions = {
    hasCaption: input.hasCaption,
    reducedMotion: input.reducedMotion,
  };
  drawVideoFrame(ctx, input.snapshot, input.paper, 0, options);
  return new Promise((resolve, reject) => {
    runTimeline(
      {
        onFrame: elapsed => {
          drawVideoFrame(ctx, input.snapshot, input.paper, elapsed, options);
          input.onProgress?.(elapsed);
        },
        onDone: () => resolve(),
        onCancel: () => reject(new VideoError("cancelled")),
      },
      input.signal,
    );
  });
}

/** Records the same elapsed-time reveal locally as an H.264 MP4 Blob. */
export function recordStripVideo(input: VideoRenderInput): Promise<Blob> {
  const support = detectVideoSupport();
  if (!support.supported || !support.mimeType) {
    return Promise.reject(new VideoError("unsupported"));
  }
  const mimeType = support.mimeType;
  const ctx = targetContext(input.canvas);
  const options: FrameOptions = {
    hasCaption: input.hasCaption,
    reducedMotion: input.reducedMotion,
  };
  drawVideoFrame(ctx, input.snapshot, input.paper, 0, options);

  let stream: MediaStream | undefined;
  let recorder: MediaRecorder;
  try {
    stream = input.canvas.captureStream(VIDEO_FPS);
    recorder = new window.MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: VIDEO_BITRATE,
    });
  } catch {
    stream?.getTracks().forEach(track => track.stop());
    return Promise.reject(new VideoError("unsupported"));
  }

  return new Promise((resolve, reject) => {
    const chunks: Blob[] = [];
    let settled = false;
    let cancelTimeline = () => {};
    const cleanup = () => {
      cancelTimeline();
      stream?.getTracks().forEach(track => track.stop());
    };
    const fail = (code: VideoErrorCode) => {
      if (settled) return;
      settled = true;
      input.signal?.removeEventListener("abort", onAbort);
      cleanup();
      if (recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // Recorder may already be stopping after an error.
        }
      }
      reject(new VideoError(code));
    };
    const onAbort = () => fail("cancelled");
    const finish = () => {
      if (settled) return;
      settled = true;
      input.signal?.removeEventListener("abort", onAbort);
      cleanup();
      const blob = new Blob(chunks, { type: mimeType });
      if (
        !blob.size ||
        !isMp4MimeType(blob.type) ||
        (chunks[0]?.type && !isMp4MimeType(chunks[0].type))
      ) {
        reject(new VideoError("empty"));
      } else {
        resolve(blob);
      }
    };
    recorder.ondataavailable = event => {
      if (event.data?.size) chunks.push(event.data);
    };
    recorder.onerror = () => fail("recording");
    recorder.onstop = finish;
    if (input.signal?.aborted) {
      fail("cancelled");
      return;
    }
    input.signal?.addEventListener("abort", onAbort, { once: true });
    try {
      recorder.start();
    } catch {
      fail("recording");
      return;
    }
    cancelTimeline = runTimeline(
      {
        onFrame: elapsed => {
          drawVideoFrame(ctx, input.snapshot, input.paper, elapsed, options);
          input.onProgress?.(elapsed);
        },
        onDone: () => {
          if (recorder.state !== "inactive") recorder.stop();
          else finish();
        },
        onCancel: () => fail("cancelled"),
      },
      input.signal,
    );
  });
}

async function hasMp4Signature(blob: Blob): Promise<boolean> {
  if (blob.size < 12) return false;
  const bytes = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  return String.fromCharCode(...bytes.slice(4, 8)) === "ftyp";
}

/** Verify the encoded blob is a real MP4 that plays at 720 × 1280 for ~15 s. */
export function validateVideoBlob(
  blob: Blob,
  signal?: AbortSignal,
): Promise<{ url: string; duration: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const fail = (code: VideoErrorCode, url?: string) => {
      if (url) URL.revokeObjectURL(url);
      if (signal?.aborted) reject(new VideoError("cancelled"));
      else reject(new VideoError(code));
    };
    if (signal?.aborted) return fail("cancelled");
    if (!blob.size || (blob.type && !isMp4MimeType(blob.type))) {
      return fail(blob.size ? "unsupported" : "empty");
    }
    void hasMp4Signature(blob).then(ok => {
      if (!ok) return fail("unsupported");
      if (signal?.aborted) return fail("cancelled");
      const url = URL.createObjectURL(blob);
      const video = document.createElement("video");
      let settled = false;
      let timer = 0;
      const done = (code?: VideoErrorCode) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);
        const metadata = {
          duration: video.duration,
          width: video.videoWidth,
          height: video.videoHeight,
        };
        video.removeAttribute("src");
        video.load();
        if (code) fail(code, url);
        else if (!isUsableVideoMetadata(metadata)) fail("playback", url);
        else resolve({ url, ...metadata });
      };
      const onAbort = () => done("cancelled");
      signal?.addEventListener("abort", onAbort, { once: true });
      timer = window.setTimeout(() => done("playback"), 15000);
      video.muted = true;
      video.playsInline = true;
      video.preload = "auto";
      video.onloadeddata = () => done();
      video.onerror = () => done("playback");
      video.src = url;
    }).catch(() => fail("playback"));
  });
}

/** Capture the ready 1080 × 1920 strip without re-decoding or re-cropping photos. */
export function snapshotStrip(source: HTMLCanvasElement): HTMLCanvasElement | null {
  if (source.width !== SOURCE_WIDTH || source.height !== SOURCE_HEIGHT) return null;
  const snapshot = document.createElement("canvas");
  snapshot.width = SOURCE_WIDTH;
  snapshot.height = SOURCE_HEIGHT;
  const ctx = snapshot.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0);
  return snapshot;
}
