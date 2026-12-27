"use client";

import type { BoothSettings, WishPhoto } from "../lib/types";
import "./FloatingPhotos.scss";

interface FloatingPhotosProps {
  photos: WishPhoto[];
  booth?: BoothSettings | null;
  visible: boolean;
}

export default function FloatingPhotos({
  photos,
  booth,
  visible,
}: FloatingPhotosProps) {
  const items = photos.slice(0, 3);
  if (items.length === 0) return null;

  const style = booth?.style ?? "polaroid";
  const paper = booth?.paper ?? "cream";

  return (
    <div
      className={`floating-photos floating-photos--${style} floating-photos--${paper}${visible ? " is-visible" : ""}`}
      aria-hidden="true"
    >
      {items.map((photo, index) => (
        <figure
          key={`${photo.url}-${index}`}
          className={`floating-photo floating-photo--${index}`}
        >
          <span className="floating-photo__frame">
            <img
              src={photo.url}
              alt=""
              loading="lazy"
              style={{
                objectPosition: `50% ${Math.round((booth?.focus[index] ?? 0.5) * 100)}%`,
              }}
            />
          </span>
        </figure>
      ))}
    </div>
  );
}
