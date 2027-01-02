/**
 * Canvas painting for the instant print face. The Three shader samples this
 * developed texture and reveals it through the chemistry mask, so the canvas
 * only needs to draw the finished print (paper, photo, caption, ornament).
 * Textures stay in sRGB/NoColorSpace so the shader can blend in display space.
 */

const SCRIPT = '"Dancing Script", "Masterpiece Uni Serif", "Segoe Script", cursive';
const SERIF = '"Playfair Display", "Masterpiece Uni Serif", Georgia, serif';

export const PRINT_TEX_W = 512;
export const PRINT_TEX_H = 614;

const INK = "#6a3a47";
const INK_SOFT = "rgba(96, 52, 64, 0.76)";
const GOLD = "rgba(197, 161, 106, 0.88)";

export interface PrintFaceCopy {
  caption: string;
  note?: string;
  focus?: number;
}

function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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

interface FittedTextOptions {
  size: number;
  weight: number;
  family: string;
  color: string;
  maxWidth: number;
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  options: FittedTextOptions,
): void {
  let size = options.size;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${options.weight} ${size}px ${options.family}`;
  while (size > 16 && ctx.measureText(text).width > options.maxWidth) {
    size -= 1;
    ctx.font = `${options.weight} ${size}px ${options.family}`;
  }
  ctx.fillStyle = options.color;
  ctx.fillText(text, cx, cy);
}

export function drawPrintFace(
  photo: PrintFaceCopy,
  image: HTMLImageElement | null,
  imageReady: boolean,
): HTMLCanvasElement {
  const W = PRINT_TEX_W;
  const H = PRINT_TEX_H;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  // Warm instant-film paper.
  const paper = ctx.createLinearGradient(0, 0, W * 0.35, H);
  paper.addColorStop(0, "#fffefb");
  paper.addColorStop(0.52, "#fffaf3");
  paper.addColorStop(1, "#f7eee1");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  // Soft paper fibres, seeded so the print never shimmers between rebuilds.
  const rnd = seededRandom(0x51f15e + photo.caption.length * 97);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    ctx.fillStyle =
      rnd() > 0.5 ? "rgba(96, 52, 64, 0.022)" : "rgba(197, 161, 106, 0.045)";
    ctx.fillRect(x, y, 1 + rnd() * 2, 1);
  }

  const edge = ctx.createLinearGradient(0, 0, 0, H);
  edge.addColorStop(0, "rgba(96, 52, 64, 0.055)");
  edge.addColorStop(0.035, "rgba(96, 52, 64, 0)");
  edge.addColorStop(0.965, "rgba(96, 52, 64, 0)");
  edge.addColorStop(1, "rgba(96, 52, 64, 0.07)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, W, H);

  // Square photo window.
  const pad = 40;
  const size = W - pad * 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(pad, pad, size, size);
  ctx.clip();
  if (image && imageReady && image.naturalWidth > 0) {
    const iw = image.naturalWidth;
    const ih = image.naturalHeight;
    const scale = Math.max(size / iw, size / ih);
    const sw = size / scale;
    const sh = size / scale;
    const focus = Math.min(1, Math.max(0, photo.focus ?? 0.5));
    ctx.drawImage(image, (iw - sw) * focus, (ih - sh) * focus, sw, sh, pad, pad, size, size);
  } else {
    const placeholder = ctx.createLinearGradient(pad, pad, pad + size, pad + size);
    placeholder.addColorStop(0, "#fbe7e3");
    placeholder.addColorStop(0.55, "#f1c9cb");
    placeholder.addColorStop(1, "#e2aab5");
    ctx.fillStyle = placeholder;
    ctx.fillRect(pad, pad, size, size);
    traceHeart(ctx, W / 2, pad + size / 2, 44);
    ctx.fillStyle = "rgba(255, 250, 243, 0.8)";
    ctx.fill();
  }
  // Emulsion warmth, vignette and a diagonal sheen.
  const warmth = ctx.createLinearGradient(0, pad, 0, pad + size);
  warmth.addColorStop(0, "rgba(255, 246, 234, 0.14)");
  warmth.addColorStop(0.5, "rgba(255, 246, 234, 0)");
  warmth.addColorStop(1, "rgba(74, 30, 41, 0.14)");
  ctx.fillStyle = warmth;
  ctx.fillRect(pad, pad, size, size);
  const vignette = ctx.createRadialGradient(
    W / 2,
    pad + size / 2,
    size * 0.34,
    W / 2,
    pad + size / 2,
    size * 0.74,
  );
  vignette.addColorStop(0, "rgba(60, 24, 32, 0)");
  vignette.addColorStop(1, "rgba(60, 24, 32, 0.17)");
  ctx.fillStyle = vignette;
  ctx.fillRect(pad, pad, size, size);
  const sheen = ctx.createLinearGradient(pad, pad, pad + size * 0.75, pad + size * 0.7);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.16)");
  sheen.addColorStop(0.45, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(pad, pad, size, size);
  ctx.restore();

  ctx.strokeStyle = "rgba(96, 52, 64, 0.18)";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(pad + 0.8, pad + 0.8, size - 1.6, size - 1.6);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = 1;
  ctx.strokeRect(pad + 2.8, pad + 2.8, size - 5.6, size - 5.6);

  // Handwritten caption and note.
  if (photo.caption) {
    drawFittedText(ctx, photo.caption, W / 2, 516, {
      size: 46,
      weight: 700,
      family: SCRIPT,
      color: INK,
      maxWidth: 372,
    });
  }
  if (photo.note) {
    drawFittedText(ctx, photo.note, W / 2, 559, {
      size: 30,
      weight: 400,
      family: SCRIPT,
      color: INK_SOFT,
      maxWidth: 332,
    });
  }

  // Tiny gold rule with a rose heart.
  const oy = 590;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 54, oy);
  ctx.lineTo(W / 2 - 15, oy);
  ctx.moveTo(W / 2 + 15, oy);
  ctx.lineTo(W / 2 + 54, oy);
  ctx.stroke();
  traceHeart(ctx, W / 2, oy, 6.2);
  ctx.fillStyle = "#c98a96";
  ctx.fill();

  return canvas;
}

/** Small embossed wordmark for the camera's front lip. */
export function drawBrandMark(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const text = "wishbooth";
  const spacing = 3;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = `600 34px ${SERIF}`;
  let total = 0;
  for (const char of text) {
    total += ctx.measureText(char).width + spacing;
  }
  total -= spacing;
  let x = (canvas.width - total) / 2;
  ctx.fillStyle = "rgba(122, 63, 79, 0.72)";
  for (const char of text) {
    ctx.fillText(char, x, canvas.height / 2 + 2);
    x += ctx.measureText(char).width + spacing;
  }
  return canvas;
}
