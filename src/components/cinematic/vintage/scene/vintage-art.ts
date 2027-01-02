import { ALBUM_PHOTOS } from "../../album/album-textures";
import type { CinematicPhoto } from "../../types";

/** Canvas textures shared by the WebGL booth and its DOM fallback styling. */
export const MEMORIES = ALBUM_PHOTOS;

export const STRIP_TEX_W = 384;
export const STRIP_TEX_H = 1176;
export const VIEW_TEX_W = 512;
export const VIEW_TEX_H = 384;
export const SIGN_TEX_W = 640;
export const SIGN_TEX_H = 220;

const SERIF = '"Playfair Display", Georgia, "Times New Roman", serif';
const SCRIPT = '"Dancing Script", "Segoe Script", cursive';

/** Marquee bulb positions on the crown front, in booth-local world units. */
export const BULB_POINTS: ReadonlyArray<readonly [number, number]> = [
  [-0.86, 1.07],
  [-0.83, 1.23],
  [-0.77, 1.38],
  [-0.68, 1.5],
  [-0.49, 1.57],
  [-0.25, 1.608],
  [0, 1.62],
  [0.25, 1.608],
  [0.49, 1.57],
  [0.68, 1.5],
  [0.77, 1.38],
  [0.83, 1.23],
  [0.86, 1.07],
];

/**
 * Portion of the strip that hangs out before the pull. The matching canvas row
 * (0.648 × 1176 ≈ 762) lands in the clean paper gap after the second caption,
 * so the free end reads as a cut paper edge and a clear grip.
 */
export const STRIP_READY_FRAC = 0.648;

function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pathRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

function traceHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.72);
  ctx.bezierCurveTo(
    cx - size * 1.14,
    cy - size * 0.08,
    cx - size * 0.62,
    cy - size * 0.96,
    cx,
    cy - size * 0.32,
  );
  ctx.bezierCurveTo(
    cx + size * 0.62,
    cy - size * 0.96,
    cx + size * 1.14,
    cy - size * 0.08,
    cx,
    cy + size * 0.72,
  );
  ctx.closePath();
}

function traceStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? radius : radius * 0.28;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  focus = 0.5,
): void {
  if (image && image.complete && image.naturalWidth > 0) {
    const srcAspect = image.naturalWidth / image.naturalHeight;
    const boxAspect = w / h;
    let sx = 0;
    let sy = 0;
    let sw = image.naturalWidth;
    let sh = image.naturalHeight;
    const f = Math.min(1, Math.max(0, focus));
    if (srcAspect > boxAspect) {
      sw = image.naturalHeight * boxAspect;
      sx = (image.naturalWidth - sw) * f;
    } else {
      sh = image.naturalWidth / boxAspect;
      sy = (image.naturalHeight - sh) * f;
    }
    ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
    return;
  }
  const placeholder = ctx.createLinearGradient(x, y, x + w, y + h);
  placeholder.addColorStop(0, "#e6bfa2");
  placeholder.addColorStop(0.55, "#c98f72");
  placeholder.addColorStop(1, "#a86c55");
  ctx.fillStyle = placeholder;
  ctx.fillRect(x, y, w, h);
  traceHeart(ctx, x + w / 2, y + h / 2, Math.min(w, h) * 0.14);
  ctx.fillStyle = "rgba(255, 247, 232, 0.72)";
  ctx.fill();
}

function drawFilmGrade(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  // Warm vintage print tint.
  ctx.fillStyle = "rgba(255, 190, 118, 0.10)";
  ctx.fillRect(x, y, w, h);

  // Soft lens vignette.
  const vignette = ctx.createRadialGradient(
    x + w * 0.5,
    y + h * 0.46,
    Math.min(w, h) * 0.18,
    x + w * 0.5,
    y + h * 0.5,
    Math.max(w, h) * 0.72,
  );
  vignette.addColorStop(0, "rgba(50, 20, 10, 0)");
  vignette.addColorStop(0.72, "rgba(50, 20, 10, 0.08)");
  vignette.addColorStop(1, "rgba(38, 14, 8, 0.36)");
  ctx.fillStyle = vignette;
  ctx.fillRect(x, y, w, h);

  // Glossy print sheen from the upper left.
  const sheen = ctx.createLinearGradient(x, y, x + w * 0.7, y + h);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  sheen.addColorStop(0.38, "rgba(255, 255, 255, 0)");
  sheen.addColorStop(1, "rgba(40, 16, 8, 0.08)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

function drawPhotoFrame(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  focus = 0.5,
): void {
  ctx.save();
  pathRoundRect(ctx, x, y, w, h, 7);
  ctx.clip();
  drawCover(ctx, image, x, y, w, h, focus);
  drawFilmGrade(ctx, x, y, w, h);
  const border = ctx.createLinearGradient(x, y, x, y + h);
  border.addColorStop(0, "rgba(50, 22, 12, 0.30)");
  border.addColorStop(0.12, "rgba(50, 22, 12, 0)");
  border.addColorStop(0.88, "rgba(50, 22, 12, 0)");
  border.addColorStop(1, "rgba(50, 22, 12, 0.26)");
  ctx.fillStyle = border;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  ctx.save();
  pathRoundRect(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, 6.5);
  ctx.strokeStyle = "rgba(72, 34, 20, 0.34)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  y: number,
  spacing: number,
): void {
  const widths: number[] = [];
  let total = 0;
  for (const char of text) {
    const w = ctx.measureText(char).width;
    widths.push(w);
    total += w;
  }
  total += spacing * Math.max(0, text.length - 1);
  let cursor = cx - total / 2;
  ctx.textAlign = "left";
  let index = 0;
  for (const char of text) {
    ctx.fillText(char, cursor, y);
    cursor += widths[index] + spacing;
    index++;
  }
  ctx.textAlign = "center";
}

function drawFitted(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  size: number,
  weight: number,
  family: string,
  color: string,
  maxWidth: number,
): void {
  let current = size;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${weight} ${current}px ${family}`;
  while (current > 14 && ctx.measureText(text).width > maxWidth) {
    current -= 1;
    ctx.font = `${weight} ${current}px ${family}`;
  }
  ctx.fillStyle = color;
  ctx.fillText(text, cx, cy);
}

/** Full printed strip: header, three captioned memories, footer. */
export function drawStripTexture(
  canvas: HTMLCanvasElement,
  images: ReadonlyArray<HTMLImageElement | null>,
  photos: readonly CinematicPhoto[] = MEMORIES,
  footer = "a little memory, kept forever",
): void {
  const W = STRIP_TEX_W;
  const H = STRIP_TEX_H;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";

  // Warm photo paper.
  const paper = ctx.createLinearGradient(0, 0, W * 0.28, H);
  paper.addColorStop(0, "#fffbf2");
  paper.addColorStop(0.5, "#fbf1df");
  paper.addColorStop(1, "#f2e2c8");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  const rnd = seededRandom(1962);
  for (let i = 0; i < 1700; i++) {
    const px = rnd() * W;
    const py = rnd() * H;
    ctx.fillStyle =
      rnd() > 0.5 ? "rgba(112, 72, 38, 0.026)" : "rgba(255, 255, 255, 0.06)";
    ctx.fillRect(px, py, 1 + rnd() * 2.6, 1);
  }

  // Header.
  ctx.fillStyle = "#b3212b";
  ctx.font = `700 23px ${SERIF}`;
  drawSpacedText(ctx, "WISHBOOTH", W / 2, 38, 5.5);
  ctx.fillStyle = "#c08a3c";
  traceStar(ctx, 58, 31, 11);
  ctx.fill();
  traceStar(ctx, W - 58, 31, 11);
  ctx.fill();

  // Three memory frames, with a clean paper gap between each block.
  for (let i = 0; i < 3; i++) {
    const top = 56 + i * 356;
    const photo = photos[i];
    drawPhotoFrame(ctx, images[i] ?? null, 26, top, 332, 296, photo?.focus);
    const caption = photo?.caption ?? "";
    if (caption) {
      drawFitted(ctx, caption, W / 2, top + 296 + 26, 31, 700, SCRIPT, "#5b3226", 318);
    }
  }

  // Footer flourish.
  ctx.strokeStyle = "rgba(192, 138, 60, 0.72)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 122, 1133);
  ctx.lineTo(W / 2 - 22, 1133);
  ctx.moveTo(W / 2 + 22, 1133);
  ctx.lineTo(W / 2 + 122, 1133);
  ctx.stroke();
  ctx.save();
  ctx.translate(W / 2, 1133);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "rgba(179, 33, 43, 0.9)";
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();
  drawFitted(
    ctx,
    footer,
    W / 2,
    1156,
    22,
    400,
    SCRIPT,
    "rgba(91, 50, 38, 0.86)",
    318,
  );

  // Paper edge shading.
  const left = ctx.createLinearGradient(0, 0, 16, 0);
  left.addColorStop(0, "rgba(86, 46, 24, 0.16)");
  left.addColorStop(1, "rgba(86, 46, 24, 0)");
  ctx.fillStyle = left;
  ctx.fillRect(0, 0, 16, H);
  const right = ctx.createLinearGradient(W, 0, W - 16, 0);
  right.addColorStop(0, "rgba(86, 46, 24, 0.16)");
  right.addColorStop(1, "rgba(86, 46, 24, 0)");
  ctx.fillStyle = right;
  ctx.fillRect(W - 16, 0, 16, H);
  const bottom = ctx.createLinearGradient(0, H, 0, H - 20);
  bottom.addColorStop(0, "rgba(86, 46, 24, 0.16)");
  bottom.addColorStop(1, "rgba(86, 46, 24, 0)");
  ctx.fillStyle = bottom;
  ctx.fillRect(0, H - 20, W, 20);
}

export interface ViewfinderState {
  aIndex: number;
  bIndex: number;
  mix: number;
  overlay: string | null;
  dotIndex: number;
  flash: number;
}

/** Viewfinder screen: crossfading memories, countdown overlay, memory dots. */
export function drawViewfinderTexture(
  canvas: HTMLCanvasElement,
  images: ReadonlyArray<HTMLImageElement | null>,
  state: ViewfinderState,
  photos: readonly CinematicPhoto[] = MEMORIES,
): void {
  const W = VIEW_TEX_W;
  const H = VIEW_TEX_H;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#231510";
  ctx.fillRect(0, 0, W, H);

  const imageA = images[state.aIndex] ?? null;
  const imageB = images[state.bIndex] ?? null;
  drawCover(ctx, imageA, 0, 0, W, H, photos[state.aIndex]?.focus);
  if (state.mix > 0.002 && state.bIndex !== state.aIndex) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.mix);
    drawCover(ctx, imageB, 0, 0, W, H, photos[state.bIndex]?.focus);
    ctx.restore();
  }
  drawFilmGrade(ctx, 0, 0, W, H);

  if (state.overlay) {
    ctx.fillStyle = "rgba(28, 14, 8, 0.44)";
    ctx.fillRect(0, 0, W, H);
    const vignette = ctx.createRadialGradient(
      W / 2,
      H / 2,
      60,
      W / 2,
      H / 2,
      W * 0.62,
    );
    vignette.addColorStop(0, "rgba(20, 8, 4, 0)");
    vignette.addColorStop(1, "rgba(20, 8, 4, 0.46)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);

    const isWord = state.overlay.length > 1;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 6;
    if (isWord) {
      ctx.font = `700 ${128}px ${SERIF}`;
      ctx.fillStyle = "#fff3d8";
      ctx.fillText(state.overlay, W / 2, H / 2 - 4);
    } else {
      ctx.strokeStyle = "rgba(255, 240, 214, 0.5)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2 - 8, 122, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = `700 214px ${SERIF}`;
      ctx.fillStyle = "#fff6e2";
      ctx.fillText(state.overlay, W / 2, H / 2 - 12);
    }
    ctx.restore();
  }

  if (state.flash > 0.002) {
    ctx.fillStyle = `rgba(255, 247, 228, ${Math.min(1, state.flash) * 0.82})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Memory indicator dots along the bottom edge.
  const dotY = H - 24;
  const gap = 20;
  const startX = W / 2 - gap;
  for (let i = 0; i < 3; i++) {
    const active = i === state.dotIndex;
    ctx.fillStyle = active ? "#ffd28c" : "rgba(255, 244, 225, 0.5)";
    pathRoundRect(ctx, startX + i * gap - (active ? 7 : 3), dotY - 3, active ? 14 : 6, 6, 3);
    ctx.fill();
  }
}

/** Cream enamel sign plaque with cherry lettering. */
export function drawSignTexture(canvas: HTMLCanvasElement): void {
  const W = SIGN_TEX_W;
  const H = SIGN_TEX_H;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);

  // Transparent corners outside the rounded plaque.
  ctx.save();
  pathRoundRect(ctx, 10, 10, W - 20, H - 20, 46);
  ctx.clip();
  const enamel = ctx.createLinearGradient(0, 10, 0, H - 10);
  enamel.addColorStop(0, "#fff9ec");
  enamel.addColorStop(0.55, "#f8ead2");
  enamel.addColorStop(1, "#ecd7b8");
  ctx.fillStyle = enamel;
  ctx.fillRect(0, 0, W, H);
  const sheen = ctx.createLinearGradient(0, 10, W * 0.4, H);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.55)");
  sheen.addColorStop(0.4, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Chrome bezel.
  ctx.save();
  pathRoundRect(ctx, 12, 12, W - 24, H - 24, 44);
  const chrome = ctx.createLinearGradient(0, 12, 0, H - 12);
  chrome.addColorStop(0, "#fbf8f0");
  chrome.addColorStop(0.35, "#c7c2b5");
  chrome.addColorStop(0.6, "#f6f1e5");
  chrome.addColorStop(1, "#a39c8e");
  ctx.strokeStyle = chrome;
  ctx.lineWidth = 14;
  ctx.stroke();
  ctx.strokeStyle = "rgba(92, 56, 34, 0.28)";
  ctx.lineWidth = 2;
  pathRoundRect(ctx, 20, 20, W - 40, H - 40, 38);
  ctx.stroke();
  ctx.restore();

  // Thin cherry inner rule.
  pathRoundRect(ctx, 42, 40, W - 84, H - 80, 28);
  ctx.strokeStyle = "rgba(179, 33, 43, 0.78)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
  ctx.font = `700 74px ${SERIF}`;
  drawSpacedText(ctx, "WISHBOOTH", W / 2, H / 2 + 24, 8);
  ctx.fillStyle = "#a81f28";
  drawSpacedText(ctx, "WISHBOOTH", W / 2, H / 2 + 26, 8);

  ctx.fillStyle = "#c08a3c";
  traceStar(ctx, 92, 108, 15);
  ctx.fill();
  traceStar(ctx, W - 92, 108, 15);
  ctx.fill();
}

/** Warm studio cyclorama for the WebGL backdrop. */
export function drawBackdropTexture(canvas: HTMLCanvasElement): void {
  const W = 512;
  const H = 512;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const base = ctx.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, "#f7dfc3");
  base.addColorStop(0.42, "#f0c9a8");
  base.addColorStop(0.78, "#e0aa8b");
  base.addColorStop(1, "#c98c74");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  const halo = ctx.createRadialGradient(
    W * 0.5,
    H * 0.42,
    20,
    W * 0.5,
    H * 0.45,
    W * 0.62,
  );
  halo.addColorStop(0, "rgba(255, 248, 234, 0.96)");
  halo.addColorStop(0.38, "rgba(255, 240, 216, 0.55)");
  halo.addColorStop(1, "rgba(255, 236, 208, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  const sun = ctx.createRadialGradient(
    W * 0.14,
    H * 0.1,
    10,
    W * 0.14,
    H * 0.1,
    W * 0.55,
  );
  sun.addColorStop(0, "rgba(255, 240, 214, 0.62)");
  sun.addColorStop(1, "rgba(255, 240, 214, 0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H);

  const low = ctx.createLinearGradient(0, H * 0.62, 0, H);
  low.addColorStop(0, "rgba(84, 40, 28, 0)");
  low.addColorStop(1, "rgba(84, 40, 28, 0.32)");
  ctx.fillStyle = low;
  ctx.fillRect(0, 0, W, H);

  const rnd = seededRandom(62);
  for (let i = 0; i < 1500; i++) {
    const px = rnd() * W;
    const py = rnd() * H;
    ctx.fillStyle =
      rnd() > 0.5 ? "rgba(255, 255, 255, 0.035)" : "rgba(84, 40, 28, 0.028)";
    ctx.fillRect(px, py, 1 + rnd() * 2, 1);
  }
}

/** Equirectangular studio reflections for chrome, brass and enamel. */
export function drawEnvTexture(canvas: HTMLCanvasElement): void {
  const W = 512;
  const H = 256;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#fff3df");
  sky.addColorStop(0.42, "#f6d3b0");
  sky.addColorStop(0.54, "#e5b28e");
  sky.addColorStop(0.64, "#7a5140");
  sky.addColorStop(1, "#38211a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const softBox = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    alpha: number,
  ) => {
    ctx.save();
    for (let i = 3; i >= 1; i--) {
      ctx.globalAlpha = (alpha * 0.3) / i;
      ctx.fillStyle = color;
      ctx.fillRect(x - i * 8, y - i * 6, w + i * 16, h + i * 12);
    }
    ctx.globalAlpha = alpha;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  };

  // Key softbox, tall fill strip, warm accent.
  softBox(84, 38, 112, 74, "#fffdf6", 0.95);
  softBox(330, 44, 34, 82, "#fff1d8", 0.8);
  softBox(232, 70, 54, 34, "#ffd9a4", 0.72);
  ctx.fillStyle = "rgba(255, 214, 154, 0.5)";
  ctx.fillRect(0, 128, W, 10);

  // A gentle warm bounce from the left side.
  const bounce = ctx.createRadialGradient(60, 150, 10, 60, 150, 120);
  bounce.addColorStop(0, "rgba(255, 206, 156, 0.45)");
  bounce.addColorStop(1, "rgba(255, 206, 156, 0)");
  ctx.fillStyle = bounce;
  ctx.fillRect(0, 60, 240, 160);
}

/** Soft radial glow used by marquee bulbs. */
export function drawGlowTexture(canvas: HTMLCanvasElement): void {
  const S = 128;
  if (canvas.width !== S) canvas.width = S;
  if (canvas.height !== S) canvas.height = S;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(255, 224, 164, 1)");
  g.addColorStop(0.28, "rgba(255, 184, 100, 0.55)");
  g.addColorStop(0.62, "rgba(255, 150, 70, 0.16)");
  g.addColorStop(1, "rgba(255, 140, 60, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
}

/** Soft contact shadow blob. */
export function drawShadowTexture(canvas: HTMLCanvasElement): void {
  const S = 256;
  if (canvas.width !== S) canvas.width = S;
  if (canvas.height !== S) canvas.height = S;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 12, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(54, 24, 14, 0.62)");
  g.addColorStop(0.5, "rgba(54, 24, 14, 0.36)");
  g.addColorStop(0.82, "rgba(54, 24, 14, 0.1)");
  g.addColorStop(1, "rgba(54, 24, 14, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(S / 2, S / 2, S / 2, S / 2, 0, 0, Math.PI * 2);
  ctx.fill();
}
