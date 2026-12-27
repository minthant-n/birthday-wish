import {
  AUDIO_MAX_BYTES,
  AUDIO_MAX_SECONDS,
  PHOTO_MAX_EDGE,
  PHOTO_TARGET_BYTES,
  PHOTO_TYPES,
  VIDEO_MAX_BYTES,
  VIDEO_MAX_SECONDS,
  VIDEO_TYPES,
  isAllowedContentType,
} from "./media";

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  close?: () => void;
}

const JPEG_QUALITIES = [0.82, 0.75, 0.65, 0.55] as const;
const DIMENSION_CAPS = [1280, 1024] as const;

function decodeWithImageElement(file: File): Promise<DecodedImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        source: image,
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("unsupported_image"));
    };
    image.src = objectUrl;
  });
}

export async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      };
    } catch {
      // Some browsers cannot decode certain formats with createImageBitmap; try <img>.
    }
  }
  return decodeWithImageElement(file);
}

export function scaledDimensions(
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function encodeJpeg(
  source: CanvasImageSource,
  width: number,
  height: number,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) {
      reject(new Error("unsupported_image"));
      return;
    }
    context.drawImage(source, 0, 0, width, height);
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("unsupported_image"));
      },
      "image/jpeg",
      quality,
    );
  });
}

function jpegFileName(originalName: string): string {
  const base = originalName.replace(/\.[^.]+$/, "").trim();
  return `${base || "photo"}.jpg`;
}

/** Resize and re-encode a browser photo File as a compact JPEG. */
export async function compressImage(file: File): Promise<File> {
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) {
    throw new Error("unsupported_image");
  }

  const decoded = await decodeImage(file);
  try {
    const initial = scaledDimensions(
      decoded.width,
      decoded.height,
      PHOTO_MAX_EDGE,
    );
    const dimensionSteps = [initial];
    for (const cap of DIMENSION_CAPS) {
      const dims = scaledDimensions(decoded.width, decoded.height, cap);
      const previous = dimensionSteps[dimensionSteps.length - 1];
      if (dims.width !== previous.width || dims.height !== previous.height) {
        dimensionSteps.push(dims);
      }
    }

    let smallest: Blob | null = null;
    for (const dims of dimensionSteps) {
      for (const quality of JPEG_QUALITIES) {
        const blob = await encodeJpeg(decoded.source, dims.width, dims.height, quality);
        if (blob.size <= PHOTO_TARGET_BYTES) {
          return new File([blob], jpegFileName(file.name), { type: "image/jpeg" });
        }
        if (!smallest || blob.size < smallest.size) smallest = blob;
      }
    }
    if (!smallest) throw new Error("unsupported_image");
    return new File([smallest], jpegFileName(file.name), { type: "image/jpeg" });
  } finally {
    decoded.close?.();
  }
}

/** Reject clip files above the size, type or duration caps with an error code. */
export async function validateVideoFile(file: File): Promise<void> {
  if (file.size > VIDEO_MAX_BYTES) throw new Error("video_too_large");
  if (!(VIDEO_TYPES as readonly string[]).includes(file.type)) {
    throw new Error("unsupported_video");
  }

  await new Promise<void>((resolve, reject) => {
    const video = document.createElement("video");
    const objectUrl = URL.createObjectURL(file);
    let settled = false;
    let timer = 0;

    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(objectUrl);
      if (error) reject(error);
      else resolve();
    };

    timer = window.setTimeout(() => finish(new Error("unsupported_video")), 15000);
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) {
        finish(new Error("unsupported_video"));
      } else if (duration > VIDEO_MAX_SECONDS) {
        finish(new Error("video_too_long"));
      } else {
        finish();
      }
    };
    video.onerror = () => finish(new Error("unsupported_video"));
    video.src = objectUrl;
  });
}

/** Read an audio file's duration in seconds via metadata (browser-only). */
function readAudioDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = document.createElement("audio");
    const objectUrl = URL.createObjectURL(file);
    let settled = false;
    let timer = 0;

    const finish = (value?: number, error?: Error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(objectUrl);
      if (error) reject(error);
      else resolve(value ?? 0);
    };

    timer = window.setTimeout(
      () => finish(undefined, new Error("unsupported_audio")),
      15000,
    );
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      const duration = audio.duration;
      if (!Number.isFinite(duration) || duration <= 0) {
        finish(undefined, new Error("unsupported_audio"));
      } else {
        finish(duration);
      }
    };
    audio.onerror = () => finish(undefined, new Error("unsupported_audio"));
    audio.src = objectUrl;
  });
}

/**
 * Validate a custom song upload (type, size and duration caps).
 * Returns the duration in seconds so the wizard can show it.
 */
export async function validateAudioFile(
  file: File,
): Promise<{ durationSeconds: number }> {
  if (!isAllowedContentType("audio", file.type)) {
    throw new Error("unsupported_audio");
  }
  if (file.size > AUDIO_MAX_BYTES) {
    throw new Error("audio_too_large");
  }
  const durationSeconds = await readAudioDuration(file);
  if (durationSeconds > AUDIO_MAX_SECONDS) {
    throw new Error("audio_too_long");
  }
  return { durationSeconds };
}
