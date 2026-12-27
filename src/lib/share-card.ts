import { loadStripImage } from "./booth/classic";
import { createShareQrDataUrl } from "./share-qr";
import type { VibeColors } from "./vibes";

export type ShareCardFormat = "story" | "portrait";

export interface ShareCardSize {
  width: number;
  height: number;
}

export const SHARE_CARD_SIZES: Record<ShareCardFormat, ShareCardSize> = {
  story: { width: 1080, height: 1920 },
  portrait: { width: 1080, height: 1350 },
};

export function shareCardFileName(slug: string, format: ShareCardFormat): string {
  return `wishbooth-${slug}-${format}.png`;
}

export type ShareCardPalette = Pick<
  VibeColors,
  "cream" | "blush" | "rose" | "gold" | "pageGradientEnd"
>;

export interface ShareCardCopy {
  eyebrow: string;
  scan: string;
  brand: string;
}

export interface ShareCardImage {
  source: CanvasImageSource;
  width: number;
  height: number;
}

const MYANMAR_SCRIPT = /\p{Script=Myanmar}/u;

export function hasMyanmarScript(text: string): boolean {
  return MYANMAR_SCRIPT.test(text);
}

export function shareCardTextFont(
  text: string,
  size: number,
  weight = 500,
  style = "normal",
): string {
  return hasMyanmarScript(text)
    ? `${weight} ${size}px Padauk, Georgia, serif`
    : `${style} ${weight} ${size}px Georgia, "Times New Roman", serif`;
}

export function shareCardNameFont(text: string, size: number): string {
  return hasMyanmarScript(text)
    ? `700 ${size}px Padauk, Georgia, serif`
    : `italic 600 ${size}px Georgia, "Times New Roman", serif`;
}

export function withAlpha(color: string, alpha: number): string {
  const match = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (!match) return color;
  const value = Number.parseInt(match[1], 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

const graphemeSegmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;

function graphemes(text: string): string[] {
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(text), (part) => part.segment);
  }
  return Array.from(text);
}

interface WrapPiece {
  text: string;
  spaceBefore: boolean;
}

function splitOversizedWord(word: string, maxWidth: number, measure: (text: string) => number): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const unit of graphemes(word)) {
    if (current && measure(current + unit) > maxWidth) {
      chunks.push(current);
      current = unit;
    } else {
      current += unit;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export function wrapShareCardText(
  text: string,
  maxWidth: number,
  measure: (text: string) => number,
): string[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const pieces: WrapPiece[] = [];
  trimmed
    .split(/\s+/)
    .filter(Boolean)
    .forEach((word, wordIndex) => {
      const segments = word.match(/[^-]+-?/g) ?? [word];
      let first = true;
      for (const segment of segments) {
        const parts =
          measure(segment) > maxWidth
            ? splitOversizedWord(segment, maxWidth, measure)
            : [segment];
        for (const part of parts) {
          pieces.push({
            text: part,
            spaceBefore: wordIndex > 0 && first,
          });
          first = false;
        }
      }
    });

  const lines: string[] = [];
  let current = "";
  for (const piece of pieces) {
    const joiner = current && piece.spaceBefore ? " " : "";
    const next = current + joiner + piece.text;
    if (current && measure(next) > maxWidth) {
      lines.push(current);
      current = piece.text;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface FittedShareCardText {
  lines: string[];
  fontSize: number;
  lineHeight: number;
}

export function fitShareCardText(
  text: string,
  maxWidth: number,
  maxHeight: number,
  sizes: readonly number[],
  measure: (text: string, fontSize: number) => number,
  maxLines: number,
): FittedShareCardText {
  const trimmed = text.trim();
  const sorted = [...sizes].sort((a, b) => b - a);
  const largest = sorted[0] ?? 32;
  const smallest = sorted[sorted.length - 1] ?? largest;
  if (!trimmed) return { lines: [], fontSize: largest, lineHeight: 0 };

  for (const fontSize of sorted) {
    const lineHeight = Math.round(fontSize * 1.14);
    const lines = wrapShareCardText(trimmed, maxWidth, (line) =>
      measure(line, fontSize),
    );
    if (lines.length <= maxLines && lines.length * lineHeight <= maxHeight) {
      return { lines, fontSize, lineHeight };
    }
  }

  const fontSize = smallest;
  const lineHeight = Math.round(fontSize * 1.14);
  const measureLine = (line: string) => measure(line, fontSize);
  const fitLines = Math.max(
    1,
    Math.min(maxLines, Math.floor(maxHeight / lineHeight)),
  );
  let lines = wrapShareCardText(trimmed, maxWidth, measureLine);
  if (lines.length > fitLines) {
    lines = lines.slice(0, fitLines);
    const last = lines[fitLines - 1] ?? "";
    const chars = graphemes(last);
    while (chars.length > 1 && measureLine(`${chars.join("")}…`) > maxWidth) {
      chars.pop();
    }
    lines[fitLines - 1] = `${chars.join("")}…`;
  }
  return { lines, fontSize, lineHeight };
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ShareCardLayout {
  width: number;
  height: number;
  borderInset: number;
  brand: { x: number; y: number; size: number };
  eyebrow: { x: number; y: number; size: number };
  photo: Rect;
  photoFramePad: number;
  name: Rect & { sizes: readonly number[]; maxLines: number };
  qrPanel: Rect;
  qrInset: number;
  scan: Rect & {
    sizes: readonly number[];
    maxLines: number;
    align: "center" | "left";
  };
}

const STORY_LAYOUT: ShareCardLayout = {
  width: 1080,
  height: 1920,
  borderInset: 36,
  brand: { x: 540, y: 112, size: 26 },
  eyebrow: { x: 540, y: 178, size: 36 },
  photo: { x: 170, y: 240, width: 740, height: 780 },
  photoFramePad: 18,
  name: {
    x: 110,
    y: 1065,
    width: 860,
    height: 270,
    sizes: [116, 104, 92, 80, 70, 62, 54],
    maxLines: 3,
  },
  qrPanel: { x: 340, y: 1375, width: 400, height: 400 },
  qrInset: 55,
  scan: {
    x: 110,
    y: 1788,
    width: 860,
    height: 72,
    sizes: [38, 34, 30],
    maxLines: 1,
    align: "center",
  },
};

const PORTRAIT_LAYOUT: ShareCardLayout = {
  width: 1080,
  height: 1350,
  borderInset: 32,
  brand: { x: 540, y: 96, size: 24 },
  eyebrow: { x: 540, y: 152, size: 32 },
  photo: { x: 210, y: 205, width: 660, height: 500 },
  photoFramePad: 16,
  name: {
    x: 100,
    y: 735,
    width: 880,
    height: 210,
    sizes: [104, 92, 80, 70, 60, 52],
    maxLines: 3,
  },
  qrPanel: { x: 120, y: 975, width: 250, height: 250 },
  qrInset: 20,
  scan: {
    x: 420,
    y: 975,
    width: 540,
    height: 250,
    sizes: [46, 40, 35, 30],
    maxLines: 3,
    align: "left",
  },
};

export function shareCardLayout(format: ShareCardFormat): ShareCardLayout {
  return format === "portrait" ? PORTRAIT_LAYOUT : STORY_LAYOUT;
}

export interface ShareCardDrawInput {
  format: ShareCardFormat;
  recipientName: string;
  palette: ShareCardPalette;
  copy: ShareCardCopy;
  qr: ShareCardImage;
  cover: ShareCardImage | null;
}

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function archPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  bottomRadius: number,
): void {
  const r = Math.min(width / 2, height);
  const br = Math.min(bottomRadius, width / 2, Math.max(0, height - r));
  ctx.beginPath();
  ctx.moveTo(x, y + height - br);
  ctx.quadraticCurveTo(x, y + height, x + br, y + height);
  ctx.lineTo(x + width - br, y + height);
  ctx.quadraticCurveTo(x + width, y + height, x + width, y + height - br);
  ctx.lineTo(x + width, y + r);
  ctx.arc(x + r, y + r, r, 0, Math.PI, true);
  ctx.lineTo(x, y + height - br);
  ctx.closePath();
}

function heartPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
): void {
  const s = size;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.35);
  ctx.bezierCurveTo(
    cx - s * 0.9,
    cy - s * 0.25,
    cx - s * 0.45,
    cy - s * 0.75,
    cx,
    cy - s * 0.28,
  );
  ctx.bezierCurveTo(
    cx + s * 0.45,
    cy - s * 0.75,
    cx + s * 0.9,
    cy - s * 0.25,
    cx,
    cy + s * 0.35,
  );
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: ShareCardImage,
  rect: Rect,
): void {
  const imageRatio = image.width / image.height;
  const rectRatio = rect.width / rect.height;
  let sx = 0;
  let sy = 0;
  let sw = image.width;
  let sh = image.height;
  if (imageRatio > rectRatio) {
    sw = image.height * rectRatio;
    sx = (image.width - sw) / 2;
  } else {
    sh = image.width / rectRatio;
    sy = (image.height - sh) / 2;
  }
  ctx.drawImage(
    image.source,
    sx,
    sy,
    sw,
    sh,
    rect.x,
    rect.y,
    rect.width,
    rect.height,
  );
}

function drawPhotoFallback(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  palette: ShareCardPalette,
): void {
  const gradient = ctx.createLinearGradient(
    rect.x,
    rect.y,
    rect.x + rect.width,
    rect.y + rect.height,
  );
  gradient.addColorStop(0, withAlpha(palette.blush, 0.85));
  gradient.addColorStop(1, withAlpha(palette.gold, 0.75));
  ctx.fillStyle = gradient;
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  ctx.fillStyle = withAlpha(palette.cream, 0.45);
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2 + rect.height * 0.03;
  const size = Math.min(rect.width, rect.height) * 0.3;
  ctx.save();
  ctx.fillStyle = withAlpha(palette.rose, 0.55);
  heartPath(ctx, cx, cy, size);
  ctx.fill();
  ctx.restore();
}

/** Draws the 1080px social card locally. Returns whether the cover photo was drawn. */
export function drawShareCard(
  ctx: CanvasRenderingContext2D,
  input: ShareCardDrawInput,
): boolean {
  const layout = shareCardLayout(input.format);
  const { width, height } = layout;
  const { palette, copy } = input;

  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, palette.cream);
  background.addColorStop(1, palette.pageGradientEnd);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(
    width / 2,
    layout.photo.y + layout.photo.height * 0.35,
    20,
    width / 2,
    layout.photo.y + layout.photo.height * 0.35,
    layout.photo.width * 0.85,
  );
  glow.addColorStop(0, withAlpha(palette.blush, 0.32));
  glow.addColorStop(1, withAlpha(palette.blush, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.strokeStyle = withAlpha(palette.gold, 0.85);
  ctx.lineWidth = 3;
  roundedRectPath(
    ctx,
    layout.borderInset,
    layout.borderInset,
    width - layout.borderInset * 2,
    height - layout.borderInset * 2,
    30,
  );
  ctx.stroke();
  ctx.strokeStyle = withAlpha(palette.gold, 0.35);
  ctx.lineWidth = 1.5;
  roundedRectPath(
    ctx,
    layout.borderInset + 12,
    layout.borderInset + 12,
    width - (layout.borderInset + 12) * 2,
    height - (layout.borderInset + 12) * 2,
    22,
  );
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const brand = copy.brand.toUpperCase();
  ctx.fillStyle = withAlpha(palette.rose, 0.72);
  ctx.font = shareCardTextFont(brand, layout.brand.size, 600);
  ctx.fillText(brand, layout.brand.x, layout.brand.y);
  ctx.fillStyle = palette.rose;
  ctx.font = shareCardTextFont(
    copy.eyebrow,
    layout.eyebrow.size,
    500,
    hasMyanmarScript(copy.eyebrow) ? "normal" : "italic",
  );
  ctx.fillText(copy.eyebrow, layout.eyebrow.x, layout.eyebrow.y);
  ctx.restore();

  const photo = layout.photo;
  const pad = layout.photoFramePad;
  ctx.save();
  ctx.shadowColor = withAlpha(palette.rose, 0.2);
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = "#ffffff";
  archPath(
    ctx,
    photo.x - pad,
    photo.y - pad,
    photo.width + pad * 2,
    photo.height + pad * 2,
    44,
  );
  ctx.fill();
  ctx.restore();

  ctx.save();
  archPath(ctx, photo.x, photo.y, photo.width, photo.height, 26);
  ctx.clip();
  if (input.cover) drawCoverImage(ctx, input.cover, photo);
  else drawPhotoFallback(ctx, photo, palette);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = withAlpha(palette.rose, 0.14);
  ctx.lineWidth = 2;
  archPath(ctx, photo.x, photo.y, photo.width, photo.height, 26);
  ctx.stroke();
  ctx.restore();

  const nameBox = layout.name;
  const fittedName = fitShareCardText(
    input.recipientName,
    nameBox.width,
    nameBox.height,
    nameBox.sizes,
    (text, fontSize) => {
      ctx.font = shareCardNameFont(text, fontSize);
      return ctx.measureText(text).width;
    },
    nameBox.maxLines,
  );
  ctx.save();
  ctx.fillStyle = palette.rose;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const nameTotal = fittedName.lines.length * fittedName.lineHeight;
  let nameY =
    nameBox.y + (nameBox.height - nameTotal) / 2 + fittedName.lineHeight / 2;
  for (const line of fittedName.lines) {
    ctx.font = shareCardNameFont(line, fittedName.fontSize);
    ctx.fillText(line, nameBox.x + nameBox.width / 2, nameY);
    nameY += fittedName.lineHeight;
  }
  ctx.restore();

  const qrPanel = layout.qrPanel;
  ctx.save();
  ctx.shadowColor = withAlpha(palette.rose, 0.14);
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#ffffff";
  roundedRectPath(
    ctx,
    qrPanel.x,
    qrPanel.y,
    qrPanel.width,
    qrPanel.height,
    30,
  );
  ctx.fill();
  ctx.restore();

  const qrSize = Math.min(qrPanel.width, qrPanel.height) - layout.qrInset * 2;
  const qrX = qrPanel.x + (qrPanel.width - qrSize) / 2;
  const qrY = qrPanel.y + (qrPanel.height - qrSize) / 2;
  ctx.save();
  roundedRectPath(ctx, qrPanel.x, qrPanel.y, qrPanel.width, qrPanel.height, 30);
  ctx.clip();
  ctx.drawImage(input.qr.source, qrX, qrY, qrSize, qrSize);
  ctx.restore();

  const scan = layout.scan;
  const fittedScan = fitShareCardText(
    copy.scan,
    scan.width,
    scan.height,
    scan.sizes,
    (text, fontSize) => {
      ctx.font = shareCardTextFont(text, fontSize, 500);
      return ctx.measureText(text).width;
    },
    scan.maxLines,
  );
  ctx.save();
  ctx.fillStyle = withAlpha(palette.rose, 0.9);
  ctx.textBaseline = "middle";
  ctx.textAlign = scan.align;
  const scanX = scan.align === "center" ? scan.x + scan.width / 2 : scan.x;
  const scanTotal = fittedScan.lines.length * fittedScan.lineHeight;
  let scanY = scan.y + (scan.height - scanTotal) / 2 + fittedScan.lineHeight / 2;
  for (const line of fittedScan.lines) {
    ctx.font = shareCardTextFont(line, fittedScan.fontSize, 500);
    ctx.fillText(line, scanX, scanY);
    scanY += fittedScan.lineHeight;
  }
  ctx.restore();

  return Boolean(input.cover);
}

export interface RenderShareCardInput {
  format: ShareCardFormat;
  shareUrl: string;
  recipientName: string;
  coverUrl: string | null;
  palette: ShareCardPalette;
  copy: ShareCardCopy;
}

export interface RenderedShareCard {
  blob: Blob;
  photoIncluded: boolean;
}

export async function renderShareCard(
  input: RenderShareCardInput,
): Promise<RenderedShareCard> {
  const size = SHARE_CARD_SIZES[input.format];
  const [qrDataUrl, cover] = await Promise.all([
    createShareQrDataUrl(input.shareUrl),
    input.coverUrl
      ? loadStripImage(input.coverUrl).catch(() => null)
      : Promise.resolve(null),
  ]);
  const qr = await loadStripImage(qrDataUrl);

  const textSample = `${input.recipientName} ${input.copy.eyebrow} ${input.copy.scan}`;
  const fonts = [
    shareCardNameFont(input.recipientName, 64),
    shareCardTextFont(input.copy.eyebrow, 32),
    shareCardTextFont(input.copy.scan, 32),
  ];
  if (typeof document !== "undefined" && document.fonts) {
    await Promise.all(
      fonts.map((font) => document.fonts.load(font, textSample).catch(() => [])),
    );
  }

  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_unavailable");

  const photoIncluded = drawShareCard(ctx, {
    format: input.format,
    recipientName: input.recipientName,
    palette: input.palette,
    copy: input.copy,
    qr: {
      source: qr,
      width: qr.naturalWidth || qr.width,
      height: qr.naturalHeight || qr.height,
    },
    cover: cover
      ? {
          source: cover,
          width: cover.naturalWidth || cover.width,
          height: cover.naturalHeight || cover.height,
        }
      : null,
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    try {
      canvas.toBlob((result) => {
        if (result) resolve(result);
        else reject(new Error("card_export_failed"));
      }, "image/png");
    } catch (error) {
      reject(error);
    }
  });
  return { blob, photoIncluded };
}
