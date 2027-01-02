import type { AlbumContent, CinematicPhoto } from "../types";

export const ALBUM_PALETTE = {
  ivory: "#FFF8ED",
  rose: "#C78391",
  ink: "#713D46",
  gold: "#C5A16A",
} as const;

export const PAGE_TEX_W = 900;
export const PAGE_TEX_H = 1228;

export const ALBUM_PHOTOS = [
  {
    src: "/images/sample/photo-1.jpg",
    caption: "Make a wish, my love",
    note: "sweeter every year",
    alt: "A pink birthday cake topped with gold candles and a glittering silver star",
  },
  {
    src: "/images/sample/photo-2.jpg",
    caption: "For you, always in bloom",
    note: "soft & bright, like you",
    alt: "A bouquet of blush peonies and coral roses in a glass vase",
  },
  {
    src: "/images/sample/photo-3.jpg",
    caption: "Let's celebrate you",
    note: "today & every day",
    alt: "Shiny pink and gold balloons clustered together",
  },
] as const satisfies readonly CinematicPhoto[];

export const SAMPLE_ALBUM_CONTENT: AlbumContent = {
  photos: ALBUM_PHOTOS,
  coverTitle: "For You",
  coverSubtitle: "a little album of us",
  closingTitle: "Always,\nalways you.",
  closingNote: "Here's to more moments worth keeping.",
};

const SERIF = '"Playfair Display", "Masterpiece Uni Serif", Georgia, serif';
const SCRIPT = '"Dancing Script", "Masterpiece Uni Serif", "Segoe Script", cursive';
const GOLD_DEEP = "#8A6C3D";
const INK_SOFT = "rgba(113, 61, 70, 0.82)";

function createCanvas(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_TEX_W;
  canvas.height = PAGE_TEX_H;
  return canvas;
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

interface TextOptions {
  size: number;
  weight: number;
  family: string;
  color: string;
  maxWidth: number;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: TextOptions,
): void {
  let size = options.size;
  ctx.textAlign = options.align ?? "center";
  ctx.textBaseline = options.baseline ?? "middle";
  ctx.font = `${options.weight} ${size}px ${options.family}`;
  while (size > 18 && ctx.measureText(text).width > options.maxWidth) {
    size -= 2;
    ctx.font = `${options.weight} ${size}px ${options.family}`;
  }
  ctx.fillStyle = options.color;
  ctx.fillText(text, x, y);
}

function paintPaper(ctx: CanvasRenderingContext2D): void {
  const W = PAGE_TEX_W;
  const H = PAGE_TEX_H;
  const base = ctx.createLinearGradient(0, 0, W * 0.35, H);
  base.addColorStop(0, "#fffaf2");
  base.addColorStop(0.5, ALBUM_PALETTE.ivory);
  base.addColorStop(1, "#faeedd");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(
    W * 0.5,
    H * 0.36,
    40,
    W * 0.5,
    H * 0.42,
    H * 0.72,
  );
  glow.addColorStop(0, "rgba(255, 255, 255, 0.55)");
  glow.addColorStop(0.62, "rgba(255, 255, 255, 0)");
  glow.addColorStop(1, "rgba(197, 161, 106, 0.10)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Fine paper fibres; seeded so the page does not shimmer between redraws.
  const rnd = seededRandom(20260717);
  for (let i = 0; i < 1900; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    ctx.fillStyle =
      rnd() > 0.5 ? "rgba(113, 61, 70, 0.024)" : "rgba(197, 161, 106, 0.045)";
    ctx.fillRect(x, y, 1 + rnd() * 2.4, 1);
  }
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const len = 8 + rnd() * 26;
    ctx.strokeStyle =
      rnd() > 0.5 ? "rgba(113, 61, 70, 0.026)" : "rgba(197, 161, 106, 0.05)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y + (rnd() - 0.5) * 4, x + len, y);
    ctx.stroke();
  }

  // Soft edge shading so the sheet reads as paper, not a flat card.
  const edge = ctx.createLinearGradient(0, 0, 0, H);
  edge.addColorStop(0, "rgba(113, 61, 70, 0.05)");
  edge.addColorStop(0.04, "rgba(113, 61, 70, 0)");
  edge.addColorStop(0.96, "rgba(113, 61, 70, 0)");
  edge.addColorStop(1, "rgba(113, 61, 70, 0.08)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, W, H);
}

function paintGutter(
  ctx: CanvasRenderingContext2D,
  side: "left" | "right",
): void {
  const W = PAGE_TEX_W;
  const H = PAGE_TEX_H;
  const depth = 165;
  const shade =
    side === "left"
      ? ctx.createLinearGradient(0, 0, depth, 0)
      : ctx.createLinearGradient(W, 0, W - depth, 0);
  shade.addColorStop(0, "rgba(74, 30, 41, 0.22)");
  shade.addColorStop(0.32, "rgba(74, 30, 41, 0.075)");
  shade.addColorStop(1, "rgba(74, 30, 41, 0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  const highlight =
    side === "left"
      ? ctx.createLinearGradient(26, 0, 84, 0)
      : ctx.createLinearGradient(W - 26, 0, W - 84, 0);
  highlight.addColorStop(0, "rgba(255, 255, 255, 0.25)");
  highlight.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = highlight;
  if (side === "left") ctx.fillRect(0, 0, 100, H);
  else ctx.fillRect(W - 100, 0, 100, H);
}

function rotatePoint(
  px: number,
  py: number,
  rotation: number,
  cx: number,
  cy: number,
): { x: number; y: number } {
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  return { x: cx + px * cos - py * sin, y: cy + px * sin + py * cos };
}

function drawTape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  width: number,
  height: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const hw = width / 2;
  const hh = height / 2;
  const teeth = 5;
  const tear = 5;

  ctx.shadowColor = "rgba(74, 30, 41, 0.20)";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-hw, -hh);
  ctx.lineTo(hw, -hh);
  for (let i = 1; i <= teeth; i++) {
    const ty = -hh + (height * i) / teeth;
    const dx = i === teeth ? 0 : i % 2 === 1 ? -tear : tear;
    ctx.lineTo(hw + dx, ty);
  }
  ctx.lineTo(-hw, hh);
  for (let i = teeth - 1; i >= 0; i--) {
    const ty = -hh + (height * i) / teeth;
    const dx = i === 0 ? 0 : i % 2 === 1 ? tear : -tear;
    ctx.lineTo(-hw + dx, ty);
  }
  ctx.closePath();
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.globalAlpha = 0.24;
  ctx.strokeStyle = ALBUM_PALETTE.ivory;
  ctx.lineWidth = 2.4;
  for (let i = -hw - 12; i < hw + 12; i += 17) {
    ctx.beginPath();
    ctx.moveTo(i, -hh);
    ctx.lineTo(i + hh * 0.85, hh);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPageNumber(
  ctx: CanvasRenderingContext2D,
  pageNumber: number,
): void {
  const cx = PAGE_TEX_W / 2;
  const y = PAGE_TEX_H * 0.922;
  ctx.save();
  ctx.strokeStyle = "rgba(197, 161, 106, 0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 78, y);
  ctx.lineTo(cx - 22, y);
  ctx.moveTo(cx + 22, y);
  ctx.lineTo(cx + 78, y);
  ctx.stroke();
  ctx.fillStyle = GOLD_DEEP;
  ctx.font = `500 30px ${SERIF}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(pageNumber), cx, y + 1);
  ctx.restore();
}

function drawPhotoPrint(
  ctx: CanvasRenderingContext2D,
  index: number,
  image: HTMLImageElement | null,
  photo: CinematicPhoto,
): void {
  const W = PAGE_TEX_W;
  const H = PAGE_TEX_H;
  const rotations = [-0.034, 0.028, -0.024];
  const rotation = rotations[index] ?? 0;
  const cx = W / 2;
  const cy = H * 0.4;
  const pw = 620;
  const ph = 684;
  const pad = 24;
  const size = 572;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  // Ivory print with a soft cast shadow.
  ctx.save();
  ctx.shadowColor = "rgba(74, 30, 41, 0.34)";
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 20;
  ctx.shadowOffsetX = 9;
  ctx.fillStyle = "#fffdf8";
  ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
  ctx.restore();
  ctx.strokeStyle = "rgba(113, 61, 70, 0.14)";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-pw / 2 + 0.8, -ph / 2 + 0.8, pw - 1.6, ph - 1.6);

  const ix = -size / 2;
  const iy = -ph / 2 + pad;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ix, iy, size, size);
  ctx.clip();
  if (image && image.complete && image.naturalWidth > 0) {
    const iw = image.naturalWidth;
    const ih = image.naturalHeight;
    const scale = Math.max(size / iw, size / ih);
    const sw = size / scale;
    const sh = size / scale;
    const focus = Math.min(1, Math.max(0, photo.focus ?? 0.5));
    ctx.drawImage(
      image,
      (iw - sw) * focus,
      (ih - sh) * focus,
      sw,
      sh,
      ix,
      iy,
      size,
      size,
    );
  } else {
    const placeholder = ctx.createLinearGradient(ix, iy, ix + size, iy + size);
    placeholder.addColorStop(0, "#f8e2e5");
    placeholder.addColorStop(0.55, "#ebc2c9");
    placeholder.addColorStop(1, "#dbaab5");
    ctx.fillStyle = placeholder;
    ctx.fillRect(ix, iy, size, size);
    traceHeart(ctx, ix + size / 2, iy + size / 2, 46);
    ctx.fillStyle = "rgba(255, 248, 237, 0.7)";
    ctx.fill();
  }
  const sheen = ctx.createLinearGradient(ix, iy, ix, iy + size);
  sheen.addColorStop(0, "rgba(255, 255, 255, 0.10)");
  sheen.addColorStop(0.5, "rgba(255, 255, 255, 0)");
  sheen.addColorStop(1, "rgba(113, 61, 70, 0.10)");
  ctx.fillStyle = sheen;
  ctx.fillRect(ix, iy, size, size);
  ctx.restore();
  ctx.strokeStyle = "rgba(113, 61, 70, 0.18)";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(ix + 0.7, iy + 0.7, size - 1.4, size - 1.4);

  drawFittedText(ctx, photo.caption, 0, ph / 2 - 54, {
    size: 50,
    weight: 700,
    family: SCRIPT,
    color: ALBUM_PALETTE.ink,
    maxWidth: pw - 56,
  });
  ctx.restore();

  // Washi tape sits over the corners in page space.
  const leftCorner = rotatePoint(-pw / 2 + 28, -ph / 2 + 12, rotation, cx, cy);
  const rightCorner = rotatePoint(pw / 2 - 28, -ph / 2 + 12, rotation, cx, cy);
  drawTape(
    ctx,
    leftCorner.x,
    leftCorner.y,
    rotation - 0.62,
    162,
    46,
    "rgba(197, 161, 106, 0.66)",
  );
  drawTape(
    ctx,
    rightCorner.x,
    rightCorner.y,
    rotation + 0.58,
    156,
    44,
    "rgba(199, 131, 145, 0.58)",
  );

  // Handwritten note below the print, plus a small gold flourish.
  drawFittedText(ctx, photo.note ?? "", cx, H * 0.744, {
    size: 44,
    weight: 400,
    family: SCRIPT,
    color: INK_SOFT,
    maxWidth: W - 200,
  });
  ctx.save();
  ctx.translate(cx, H * 0.792);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "rgba(197, 161, 106, 0.85)";
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();
  drawPageNumber(ctx, index + 1);
}

export function drawCoverTexture(
  content: AlbumContent = SAMPLE_ALBUM_CONTENT,
): HTMLCanvasElement {
  const canvas = createCanvas();
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const W = PAGE_TEX_W;
  const H = PAGE_TEX_H;

  const base = ctx.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, "#d2949f");
  base.addColorStop(0.46, ALBUM_PALETTE.rose);
  base.addColorStop(1, "#a96675");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);

  // Woven bookcloth.
  const rnd = seededRandom(771);
  for (let y = 8; y < H; y += 6) {
    ctx.fillStyle =
      y % 12 === 0 ? "rgba(255, 248, 237, 0.05)" : "rgba(74, 30, 41, 0.05)";
    ctx.fillRect(0, y, W, 1.5);
  }
  for (let x = 6; x < W; x += 7) {
    ctx.fillStyle =
      x % 14 === 0 ? "rgba(255, 248, 237, 0.04)" : "rgba(74, 30, 41, 0.04)";
    ctx.fillRect(x, 0, 1.3, H);
  }
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 160; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const len = 8 + rnd() * 26;
    ctx.strokeStyle =
      rnd() > 0.5 ? "rgba(255, 248, 237, 0.07)" : "rgba(74, 30, 41, 0.06)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (rnd() - 0.5) * 2);
    ctx.stroke();
  }

  // Edge vignette & rounded spine shading on the left edge.
  const vignette = ctx.createRadialGradient(
    W * 0.55,
    H * 0.42,
    W * 0.2,
    W * 0.5,
    H * 0.5,
    H * 0.8,
  );
  vignette.addColorStop(0, "rgba(74, 30, 41, 0)");
  vignette.addColorStop(1, "rgba(74, 30, 41, 0.26)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);

  const spine = ctx.createLinearGradient(0, 0, 102, 0);
  spine.addColorStop(0, "rgba(74, 30, 41, 0.42)");
  spine.addColorStop(0.42, "rgba(74, 30, 41, 0.16)");
  spine.addColorStop(0.72, "rgba(255, 248, 237, 0.15)");
  spine.addColorStop(1, "rgba(74, 30, 41, 0)");
  ctx.fillStyle = spine;
  ctx.fillRect(0, 0, 102, H);
  ctx.strokeStyle = "rgba(197, 161, 106, 0.86)";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(84, 0);
  ctx.lineTo(84, H);
  ctx.stroke();

  // Gold foil frame.
  ctx.strokeStyle = "rgba(197, 161, 106, 0.95)";
  ctx.lineWidth = 5;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.strokeStyle = "rgba(197, 161, 106, 0.68)";
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 60, W - 120, H - 120);
  const cornerDots: Array<[number, number]> = [
    [60, 60],
    [W - 60, 60],
    [60, H - 60],
    [W - 60, H - 60],
  ];
  for (const [dx, dy] of cornerDots) {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "rgba(197, 161, 106, 0.95)";
    ctx.fillRect(-8, -8, 16, 16);
    ctx.restore();
  }

  // Ivory title card.
  ctx.save();
  ctx.translate(W * 0.535, H * 0.47);
  ctx.rotate(-0.018);
  const lw = 570;
  const lh = 466;
  ctx.save();
  ctx.shadowColor = "rgba(58, 24, 32, 0.38)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;
  ctx.shadowOffsetX = 7;
  ctx.fillStyle = "#fffaf2";
  ctx.fillRect(-lw / 2, -lh / 2, lw, lh);
  ctx.restore();
  ctx.strokeStyle = "rgba(197, 161, 106, 0.9)";
  ctx.lineWidth = 2.8;
  ctx.strokeRect(-lw / 2 + 18, -lh / 2 + 18, lw - 36, lh - 36);
  ctx.strokeStyle = "rgba(197, 161, 106, 0.4)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-lw / 2 + 30, -lh / 2 + 30, lw - 60, lh - 60);

  traceHeart(ctx, 0, -lh / 2 + 92, 18);
  ctx.fillStyle = ALBUM_PALETTE.gold;
  ctx.fill();

  drawFittedText(ctx, content.coverTitle, 0, -28, {
    size: 126,
    weight: 600,
    family: SERIF,
    color: ALBUM_PALETTE.ink,
    maxWidth: lw - 92,
  });

  ctx.strokeStyle = ALBUM_PALETTE.gold;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-98, 44);
  ctx.lineTo(-16, 44);
  ctx.moveTo(16, 44);
  ctx.lineTo(98, 44);
  ctx.stroke();
  ctx.save();
  ctx.translate(0, 44);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = ALBUM_PALETTE.gold;
  ctx.fillRect(-5.5, -5.5, 11, 11);
  ctx.restore();

  drawFittedText(ctx, content.coverSubtitle, 0, 110, {
    size: 54,
    weight: 700,
    family: SCRIPT,
    color: "rgba(113, 61, 70, 0.92)",
    maxWidth: lw - 92,
  });

  ctx.fillStyle = "rgba(197, 161, 106, 0.75)";
  for (const dotX of [-18, 0, 18]) {
    ctx.beginPath();
    ctx.arc(dotX, lh / 2 - 72, dotX === 0 ? 4 : 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Small gold ornament below the label.
  ctx.save();
  ctx.translate(W * 0.535, H * 0.815);
  ctx.strokeStyle = "rgba(197, 161, 106, 0.86)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-70, 0);
  ctx.lineTo(-14, 0);
  ctx.moveTo(14, 0);
  ctx.lineTo(70, 0);
  ctx.stroke();
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "rgba(197, 161, 106, 0.9)";
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();

  const sheen = ctx.createRadialGradient(
    W * 0.24,
    H * 0.1,
    10,
    W * 0.24,
    H * 0.1,
    W * 0.95,
  );
  sheen.addColorStop(0, "rgba(255, 248, 237, 0.2)");
  sheen.addColorStop(0.5, "rgba(255, 248, 237, 0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  return canvas;
}

export function drawEndpaperTexture(
  gutter: "left" | "right",
): HTMLCanvasElement {
  const canvas = createCanvas();
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const W = PAGE_TEX_W;
  const H = PAGE_TEX_H;
  paintPaper(ctx);
  paintGutter(ctx, gutter);

  ctx.strokeStyle = "rgba(197, 161, 106, 0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(62, 62, W - 124, H - 124);

  const cx = W / 2;
  const cy = H * 0.48;
  ctx.strokeStyle = "rgba(197, 161, 106, 0.58)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 72, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(197, 161, 106, 0.32)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  traceHeart(ctx, cx, cy, 28);
  ctx.fillStyle = "rgba(199, 131, 145, 0.55)";
  ctx.fill();

  return canvas;
}

export function drawPhotoTexture(
  index: number,
  gutter: "left" | "right",
  image: HTMLImageElement | null,
  content: AlbumContent = SAMPLE_ALBUM_CONTENT,
): HTMLCanvasElement {
  const canvas = createCanvas();
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  paintPaper(ctx);
  paintGutter(ctx, gutter);
  const photo = content.photos[index] ?? content.photos[0];
  if (photo) drawPhotoPrint(ctx, index, image, photo);
  return canvas;
}

export function drawClosingTexture(
  gutter: "left" | "right",
  content: AlbumContent = SAMPLE_ALBUM_CONTENT,
): HTMLCanvasElement {
  const canvas = createCanvas();
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const W = PAGE_TEX_W;
  const H = PAGE_TEX_H;
  paintPaper(ctx);
  paintGutter(ctx, gutter);

  ctx.strokeStyle = "rgba(197, 161, 106, 0.55)";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(52, 52, W - 104, H - 104);
  ctx.strokeStyle = "rgba(197, 161, 106, 0.3)";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(66, 66, W - 132, H - 132);
  for (const [dx, dy] of [
    [66, 66],
    [W - 66, 66],
    [66, H - 66],
    [W - 66, H - 66],
  ] as Array<[number, number]>) {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "rgba(197, 161, 106, 0.8)";
    ctx.fillRect(-6, -6, 12, 12);
    ctx.restore();
  }

  const closingLines = content.closingTitle
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 3);
  const lineGap = H * 0.106;
  const firstLineY = H * 0.405 - ((closingLines.length - 1) * lineGap) / 2;
  closingLines.forEach((line, index) => {
    drawFittedText(ctx, line, W / 2, firstLineY + index * lineGap, {
      size: 118,
      weight: 700,
      family: SCRIPT,
      color: ALBUM_PALETTE.ink,
      maxWidth: W - 190,
    });
  });

  // Gold flourish with a small rose heart.
  const flourishY = H * 0.535;
  ctx.strokeStyle = "rgba(197, 161, 106, 0.8)";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 150, flourishY);
  ctx.lineTo(W / 2 - 44, flourishY);
  ctx.moveTo(W / 2 + 44, flourishY);
  ctx.lineTo(W / 2 + 150, flourishY);
  ctx.stroke();
  traceHeart(ctx, W / 2, flourishY, 13);
  ctx.fillStyle = ALBUM_PALETTE.rose;
  ctx.fill();

  if (content.closingNote) {
    drawFittedText(ctx, content.closingNote, W / 2, H * 0.615, {
      size: 42,
      weight: 400,
      family: SCRIPT,
      color: INK_SOFT,
      maxWidth: W - 190,
    });
  }

  // Dusty-rose wax seal with an embossed gold heart.
  const sealX = W / 2;
  const sealY = H * 0.78;
  const sealRadius = 78;
  ctx.save();
  ctx.translate(sealX, sealY);
  const points = 32;
  ctx.beginPath();
  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const wobble =
      sealRadius +
      Math.sin(angle * 5 + 0.6) * 3.4 +
      Math.sin(angle * 9 + 1.7) * 1.8;
    const px = Math.cos(angle) * wobble;
    const py = Math.sin(angle) * wobble;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.shadowColor = "rgba(74, 30, 41, 0.38)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 12;
  const wax = ctx.createRadialGradient(
    -24,
    -26,
    8,
    0,
    0,
    sealRadius + 8,
  );
  wax.addColorStop(0, "#da99a6");
  wax.addColorStop(0.55, "#bc7685");
  wax.addColorStop(1, "#8e4f5e");
  ctx.fillStyle = wax;
  ctx.fill();
  ctx.shadowColor = "transparent";

  ctx.strokeStyle = "rgba(60, 22, 32, 0.35)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, sealRadius - 22, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(197, 161, 106, 0.85)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, sealRadius - 30, Math.PI * 1.05, Math.PI * 1.55);
  ctx.strokeStyle = "rgba(255, 248, 237, 0.32)";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.stroke();

  traceHeart(ctx, 0, 2, 26);
  ctx.strokeStyle = "rgba(240, 214, 168, 0.95)";
  ctx.lineWidth = 4.5;
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();

  return canvas;
}
