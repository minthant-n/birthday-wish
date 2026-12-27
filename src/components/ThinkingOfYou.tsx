"use client";

import { useEffect, useRef, useState } from "react";
import type { Wish } from "../lib/types";
import { resolveSongUrl } from "../lib/journey";
import type { VibeCopy } from "../lib/vibes";
import "./ThinkingOfYou.scss";

const LILY_BG_SRC = "/images/lily-bg.jpg";

interface ThinkingOfYouProps {
  wish: Wish;
  copy: VibeCopy;
  active: boolean;
  onBack: () => void;
  onRestart: () => void;
}

export default function ThinkingOfYou({
  wish,
  copy,
  active,
  onBack,
  onRestart,
}: ThinkingOfYouProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const audioUrl = resolveSongUrl(wish);
  const coverUrl =
    wish.coverUrl ?? wish.photos[0]?.url ?? "/images/cd-cover.jpg";

  useEffect(() => {
    if (!active) audioRef.current?.pause();
  }, [active]);

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      audio?.pause();
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => setIsPlaying(false));
    }
  };

  return (
    <div className="page thinking-page">
      <div className="thinking-content">
        <h2 className="song-title">{copy.songTitle}</h2>
        <p className="artist-name">{copy.songSubtitle}</p>

        <div className="cd-player">
          <div
            className={`cd-disc ${isPlaying ? "spinning" : ""} ${audioUrl ? "" : "cd-disc--static"}`}
            onClick={audioUrl ? togglePlay : undefined}
          >
            <img
              src={coverUrl}
              alt={copy.photoAlt.replace("{n}", "1")}
              className="cd-cover-art"
            />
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

          {audioUrl && (
            <audio
              ref={audioRef}
              src={audioUrl}
              loop
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            />
          )}
        </div>

        <div className={`sentimental-text ${active ? "active" : ""}`}>
          {copy.sentimentalLines.map((line, i) => (
            <p key={i}>{line.replace("{name}", wish.recipientName)}</p>
          ))}
        </div>

        <div className="thinking-actions">
          <button
            type="button"
            className="restart-btn"
            onClick={onRestart}
          >
            {copy.replay}
          </button>
          <button type="button" className="back-btn" onClick={onBack}>
            {copy.backToWishes}
          </button>
        </div>
      </div>

      <div className="lily-background-static">
        <img src={LILY_BG_SRC} alt="" className="lily-bg-img" />
      </div>
    </div>
  );
}
