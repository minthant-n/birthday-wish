import { decodeImage, scaledDimensions } from "../image-compress";
import { isAllowedContentType, PHOTO_MAX_EDGE } from "../media";
import { frames, sourceCrop } from "./layout";

export const papers = { cream: "#fff8e9", rose: "#ffd9dd", sage: "#d6e8dd" };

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

export function drawStrip(canvas: HTMLCanvasElement, photos: Photo[], paper: keyof typeof papers, caption: string) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_unavailable");
  ctx.fillStyle = papers[paper];
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  frames.forEach(({ x, y, width, height }, i) => {
    const photo = photos[i];
    if (!photo) {
      ctx.fillStyle = "#74223a15";
      ctx.fillRect(x, y, width, height);
      return;
    }
    const { image, focus } = photo;
    const crop = sourceCrop(image.width, image.height, focus, focus);
    ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, x, y, width, height);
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
