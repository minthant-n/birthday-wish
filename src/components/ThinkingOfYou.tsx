"use client";

import { useRef, useState } from "react";
import type { Wish } from "../lib/types";
import type { VibeCopy } from "../lib/vibes";
import "./ThinkingOfYou.scss";

const LILY_BG_SRC = "/images/lily-bg.jpg";

interface ThinkingOfYouProps {
  wish: Wish;
  copy: VibeCopy;
  active: boolean;
  onBack: () => void;
}

export default function ThinkingOfYou({
  wish,
  copy,
  active,
  onBack,
}: ThinkingOfYouProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // T1: direct legacy/seed URL only. T3 switches to musicId track lookup
  // with songUrl as fallback.
  const audioUrl = wish.songUrl ?? null;
  const coverUrl = wish.coverUrl ?? wish.photos[0]?.url ?? null;

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(() => {});
    }
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="page thinking-page">
      <div className="thinking-content">
        <h2 className="song-title">{copy.songTitle}</h2>
        <p className="artist-name">{copy.songSubtitle}</p>

        <div className="cd-player">
          <div
            className={`cd-disc ${isPlaying ? "spinning" : ""}`}
            onClick={audioUrl ? togglePlay : undefined}
          >
            {coverUrl && (
              <img src={coverUrl} alt="Cover" className="cd-cover-art" />
            )}
            <div className="cd-ring"></div>
            <div className="cd-hole"></div>
            <div className="cd-shine"></div>
          </div>

          {audioUrl && (
            <div className="cd-controls">
              <button
                className={`play-btn ${isPlaying ? "playing" : ""}`}
                onClick={togglePlay}
              >
                {isPlaying ? "⏸" : "▶"}
              </button>
            </div>
          )}

          {audioUrl && <audio ref={audioRef} src={audioUrl} loop />}
        </div>

        <div className={`sentimental-text ${active ? "active" : ""}`}>
          {copy.sentimentalLines.map((line, i) => (
            <p key={i}>{line.replace("{name}", wish.recipientName)}</p>
          ))}
        </div>

        <button className="back-btn" onClick={onBack}>
          {copy.backToWishes}
        </button>
      </div>

      <div className="lily-background-static">
        <img src={LILY_BG_SRC} alt="" className="lily-bg-img" />
      </div>
    </div>
  );
}
