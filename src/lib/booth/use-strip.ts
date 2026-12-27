"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { BoothSettings, WishPhoto } from "../types";
import { captionFont, drawStrip, loadStripImage, type StripPhoto } from "./classic";

type StripLoad =
  | { key: string; status: "ready"; images: HTMLImageElement[] }
  | { key: string; status: "error" };

/** Loads and draws the keepsake strip canvas for booth experiences. */
export function useBoothStrip(photos: WishPhoto[], booth: BoothSettings) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadResult, setLoadResult] = useState<StripLoad | null>(null);
  const [drawn, setDrawn] = useState<{ key: string; ok: boolean } | null>(null);
  const [downloadError, setDownloadError] = useState(false);
  const photoKey = photos.map((photo) => photo.url).join("|");
  const loadKey = `${photoKey}#${attempt}`;
  const drawKey = `${loadKey}|${booth.style}|${booth.paper}|${booth.caption}|${booth.focus.join(",")}`;
  const loaded = loadResult?.key === loadKey ? loadResult : null;
  const drawState = drawn?.key === drawKey ? drawn.ok : null;
  const loadError = loaded?.status === "error" || drawState === false;
  const stripReady = loaded?.status === "ready" && drawState === true;

  useEffect(() => {
    let active = true;
    const key = `${photos.map((photo) => photo.url).join("|")}#${attempt}`;
    Promise.all(photos.map((photo) => loadStripImage(photo.url))).then(
      (images) => {
        if (active) setLoadResult({ key, status: "ready", images });
      },
      () => {
        if (active) setLoadResult({ key, status: "error" });
      },
    );
    return () => {
      active = false;
    };
  }, [photos, attempt]);

  useEffect(() => {
    if (!loaded || loaded.status !== "ready") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let active = true;
    const text = booth.caption;
    const pictures: StripPhoto[] = loaded.images.map((image, i) => ({
      image,
      focus: booth.focus[i] ?? 0.5,
    }));
    const key = drawKey;
    document.fonts
      .load(captionFont(text, 48), text)
      .catch(() => [])
      .then(() => {
        if (!active || !canvasRef.current) return;
        try {
          drawStrip(canvasRef.current, pictures, booth.paper, text, booth.style);
          setDrawn({ key, ok: true });
        } catch {
          setDrawn({ key, ok: false });
        }
      });
    return () => {
      active = false;
    };
  }, [loaded, drawKey, booth]);

  const retry = useCallback(() => {
    setDownloadError(false);
    setAttempt((value) => value + 1);
  }, []);

  const savePng = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !stripReady) return;
    setDownloadError(false);
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          setDownloadError(true);
          return;
        }
        const href = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = href;
        link.download = "wishbooth.png";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(href), 1000);
      }, "image/png");
    } catch {
      setDownloadError(true);
    }
  }, [stripReady]);

  return {
    canvasRef,
    stripReady,
    loadError,
    downloadError,
    setDownloadError,
    retry,
    savePng,
  };
}
