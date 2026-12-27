import { decodeImage, scaledDimensions } from "../image-compress";
import { isAllowedContentType, PHOTO_MAX_EDGE } from "../media";
import type { BoothPaper } from "../types";
import { frames, layouts, sourceCrop, type StripStyle } from "./layout";

export const papers: Record<BoothPaper, string> = {
  cream: "#fff8e9",
  rose: "#ffd9dd",
  sage: "#d6e8dd",
};

export async function readPhoto(file: File) {
  if (!isAllowedContentType("photo", file.type)) throw new Error("unsupported_image");
  const decoded = await decodeImage(file);
  try {
    const image = document.createElement("canvas");
    Object.assign(image, scaledDimensions(decoded.width, decoded.height, PHOTO_MAX_EDGE));
    const ctx = image.getContext("2d");
    if (!ctx) throw new Error("canvas_unavailable");
    ctx.drawImage(decoded.source, 0, 0, image.width, image.height);
    const thumb = document.createElement("canvas");
    Object.assign(thumb, scaledDimensions(image.width, image.height, 200));
    thumb.getContext("2d")!.drawImage(image, 0, 0, thumb.width, thumb.height);
    return { image, thumb: thumb.toDataURL(), focus: 0.5 };
  } finally {
    decoded.close?.();
  }
}

export type Photo = Awaited<ReturnType<typeof readPhoto>>;

export function captionFont(caption: string, size: number) {
  return /\p{Script=Myanmar}/u.test(caption)
    ? `600 ${size}px Padauk, Georgia, serif`
    : `italic ${size}px Georgia, serif`;
}

export type StripPhoto = {
  image: HTMLImageElement | HTMLCanvasElement;
  focus: number;
};

const STRIP_IMAGE_TIMEOUT_MS = 10000;

/** Loads a photo for canvas drawing; remote storage images need CORS. */
export function loadStripImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      if (error) reject(error);
      else resolve(image);
    };
    const timer = window.setTimeout(
      () => finish(new Error("image_timeout")),
      STRIP_IMAGE_TIMEOUT_MS,
    );
    if (/^https?:\/\//i.test(src)) image.crossOrigin = "anonymous";
    image.onload = () => finish();
    image.onerror = () => finish(new Error("image_load_failed"));
    image.src = src;
  });
}

export function drawStrip(
  canvas: HTMLCanvasElement,
  photos: Array<StripPhoto | undefined>,
  paper: BoothPaper,
  caption: string,
  style: StripStyle,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_unavailable");
  const scale = canvas.width / 1080;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.fillStyle = papers[paper];
  ctx.fillRect(0, 0, 1080, 1920);
  if (style === "scrapbook") {
    ctx.fillStyle = "#86573524";
    for (let y = 18; y < 1920; y += 36) {
      for (let x = 18; x < 1080; x += 36) ctx.fillRect(x, y, 4, 4);
    }
  }
  layouts[style].forEach((frame, i) => {
    const { x, y, width, height } = frame;
    ctx.save();
    ctx.translate(x + width / 2, y + height / 2);
    if (style === "polaroid" || style === "scrapbook") {
      const instant = style === "polaroid";
      ctx.rotate((instant ? [-5, 5, -4] : [2, -4, 3])[i] * Math.PI / 180);
      const border = instant ? 26 : 14;
      ctx.fillStyle = "#fffefa";
      ctx.shadowColor = "#46241638";
      ctx.shadowBlur = 20 * scale;
      ctx.shadowOffsetY = 10 * scale;
      ctx.fillRect(-width / 2 - border, -height / 2 - border,
        width + 2 * border, height + border + (instant ? 94 : border));
      ctx.shadowColor = "transparent";
    }
    const photo = photos[i];
    if (photo) {
      const { image, focus } = photo;
      const crop = sourceCrop(image.width, image.height, focus, focus, frame);
      ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, -width / 2, -height / 2, width, height);
    } else {
      ctx.fillStyle = "#74223a15";
      ctx.fillRect(-width / 2, -height / 2, width, height);
    }
    if (style === "scrapbook") {
      ctx.translate(0, -height / 2);
      ctx.rotate(i === 1 ? 0.1 : -0.12);
      ctx.fillStyle = ["#e1b66dbd", "#cf838cab", "#95af90d4"][i];
      ctx.fillRect(-102, -31, 204, 62);
    }
    ctx.restore();
  });
  ctx.fillStyle = "#642b40";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const size of [84, 72, 60, 48]) {
    ctx.font = captionFont(caption, size);
    if (ctx.measureText(caption).width <= frames[0].width) {
      ctx.fillText(caption, 540, 1785);
      return true;
    }
  }
  return false;
}
