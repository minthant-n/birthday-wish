"use client";

import { useState } from "react";
import type { CSSProperties, SyntheticEvent } from "react";
import "./BgLilyPhotos.scss";

const LILY_BG_SRC = "/images/lily-bg.jpg";

interface BgLilyItem {
  id: number;
  left: number;
  delay: number;
  size: number;
  duration: number;
  opacity: number;
}

// Seeded pseudo-random placement: varied per item, but identical between
// server render and client hydration (unlike Math.random at module scope).
function createItems(): BgLilyItem[] {
  let seed = 20260620;
  const nextRandom = (): number => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return Array.from({ length: 12 }, (_, i) => ({
    id: i,
    left: nextRandom() * 100,
    delay: nextRandom() * -20,
    size: 80 + nextRandom() * 140,
    duration: 18 + nextRandom() * 20,
    opacity: 0.12 + nextRandom() * 0.15,
  }));
}

const ITEMS = createItems();

export default function BgLilyPhotos() {
  const [loaded, setLoaded] = useState<Record<number, boolean>>({});
  const items = ITEMS;

  const handleError = (e: SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.style.display = "none";
  };

  return (
    <div className="bg-lily-photos">
      {items.map((item) => (
        <img
          key={item.id}
          src={LILY_BG_SRC}
          alt=""
          className={`bg-lily-img ${loaded[item.id] ? "loaded" : ""}`}
          style={
            {
              left: `${item.left}%`,
              width: item.size,
              height: item.size,
              animationDelay: `${item.delay}s`,
              animationDuration: `${item.duration}s`,
              "--target-opacity": item.opacity,
            } as CSSProperties
          }
          onLoad={() => setLoaded((p) => ({ ...p, [item.id]: true }))}
          onError={handleError}
        />
      ))}
    </div>
  );
}
