"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import confetti from "canvas-confetti";
import FriendWishes from "./FriendWishes";
import BloomingFlower from "./BloomingFlower";
import JourneyProgress from "./JourneyProgress";
import type { Wish } from "../lib/types";
import type { VibeColors, VibeCopy } from "../lib/vibes";
import "./Wish.scss";

function LilyDrop({ delay = 0, size = 28 }: { delay?: number; size?: number }) {
  return (
    <svg
      className="lily-drop"
      viewBox="0 0 40 40"
      style={{ width: size, height: size, animationDelay: `${delay}s` }}
    >
      <path
        d="M20 36 Q10 24 20 16 Q30 24 20 36Z"
        fill="var(--blush)"
        opacity="0.45"
      />
      <path
        d="M20 16 Q8 10 12 4 Q18 9 20 16Z"
        fill="var(--gold)"
        opacity="0.18"
      />
      <path
        d="M20 16 Q32 10 28 4 Q22 9 20 16Z"
        fill="var(--gold)"
        opacity="0.18"
      />
      <circle cx="20" cy="19" r="2.5" fill="var(--gold)" opacity="0.3" />
    </svg>
  );
}

function burstConfetti(
  colors: string[],
  originX = 0.5,
  originY = 0.5,
) {
  confetti({
    particleCount: 40,
    spread: 70,
    origin: { x: originX, y: originY },
    colors,
  });
}

function TypewriterText({
  text,
  onDone,
}: {
  text: string;
  onDone: () => void;
}) {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayedText(text.slice(0, i));
      if (i >= text.length) {
        clearInterval(interval);
        onDone();
      }
    }, 35);

    return () => clearInterval(interval);
  }, [text, onDone]);

  return (
    <p className="typewriter-text">
      {displayedText}
      {displayedText.length < text.length && <span className="cursor">|</span>}
    </p>
  );
}

interface WishViewProps {
  wish: Wish;
  copy: VibeCopy;
  active: boolean;
  confettiColors: string[];
  flower: VibeColors["flower"];
  onThinking: () => void;
}

export default function WishView({
  wish,
  copy,
  active,
  confettiColors,
  flower,
  onThinking,
}: WishViewProps) {
  const [revealedPhotos, setRevealedPhotos] = useState(0);
  const [messageStarted, setMessageStarted] = useState(false);
  const [messagePara, setMessagePara] = useState(0);
  const [paraTypingDone, setParaTypingDone] = useState(false);
  const [showWishes, setShowWishes] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [showSurprise, setShowSurprise] = useState(false);
  const [showBloom, setShowBloom] = useState(false);
  const startedRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const photos = wish.photos;
  const paragraphs = wish.messageParagraphs;
  const friendsWishes = wish.friendsWishes ?? [];
  const hasFriends = friendsWishes.length > 0;
  const hasVideo = Boolean(wish.videoUrl);

  const allPhotosShown = revealedPhotos >= photos.length;
  const allMessageDone = messagePara >= paragraphs.length;
  const isLastParagraph = messagePara + 1 >= paragraphs.length;
  const showBloomTrigger = showVideo || showSurprise;

  useEffect(() => {
    if (!active || startedRef.current) return;
    startedRef.current = true;
    burstConfetti(confettiColors, 0.2, 0.55);
    burstConfetti(confettiColors, 0.8, 0.55);
  }, [active, confettiColors]);

  const handleTypingDone = useCallback(() => {
    setParaTypingDone(true);
  }, []);

  const handleRevealPhoto = useCallback(
    (index: number, event: MouseEvent<HTMLButtonElement>) => {
      if (index !== revealedPhotos) return;

      const rect = event.currentTarget.getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;
      burstConfetti(confettiColors, x, y);
      setRevealedPhotos((n) => n + 1);
    },
    [revealedPhotos, confettiColors],
  );

  const handleNextParagraph = useCallback(() => {
    if (!paraTypingDone) return;
    if (!isLastParagraph) {
      setParaTypingDone(false);
      setMessagePara((p) => p + 1);
      return;
    }
    // Last paragraph: advance to whichever section this wish has next.
    if (hasFriends) {
      setShowWishes(true);
    } else if (hasVideo) {
      setShowVideo(true);
    } else {
      setShowSurprise(true);
    }
  }, [paraTypingDone, isLastParagraph, hasFriends, hasVideo]);

  const handleWishesDone = useCallback(() => {
    setTimeout(() => {
      if (hasVideo) {
        setShowVideo(true);
      } else {
        setShowSurprise(true);
      }
    }, 400);
  }, [hasVideo]);

  const progressLabel = !allPhotosShown
    ? `${revealedPhotos + 1} / ${photos.length} ${copy.memoriesUnit}`
    : !messageStarted
      ? copy.memoriesComplete
      : !allMessageDone && !showWishes && !showBloomTrigger
        ? `${copy.letterWord} ${messagePara + 1} / ${paragraphs.length}`
        : showWishes && hasFriends && !showBloomTrigger
          ? copy.friendsProgress
          : showBloomTrigger
            ? copy.almostThere
            : "";

  const progressTotal = !allPhotosShown
    ? photos.length
    : !messageStarted
      ? 1
      : !allMessageDone && !showWishes && !showBloomTrigger
        ? paragraphs.length
        : showWishes && hasFriends && !showBloomTrigger
          ? friendsWishes.length
          : 3;

  const progressCurrent = !allPhotosShown
    ? revealedPhotos
    : !messageStarted
      ? 0
      : !allMessageDone
        ? messagePara
        : showBloomTrigger
          ? 2
          : showWishes
            ? 1
            : 0;

  const lastParagraphLabel = hasFriends
    ? copy.seeFriendsWishes
    : hasVideo
      ? copy.oneMoreThing
      : copy.somethingSpecial;

  return (
    <div className={`page wish-page${showWishes ? " wish-page--wishes" : ""}`}>
      <JourneyProgress
        total={progressTotal}
        current={progressCurrent}
        label={progressLabel}
      />

      <div className="waterfall">
        {photos.map((p, i) => {
          const isRevealed = i < revealedPhotos;
          const isNext = i === revealedPhotos && !allPhotosShown;

          return (
            <div key={`${p.url}-${i}`} className="waterfall-slot">
              {isRevealed && (
                <div
                  className={`waterfall-item waterfall-item--${p.side} wf-visible`}
                >
                  <div className="wf-img-wrapper">
                    <img
                      src={p.url}
                      alt={copy.photoAlt.replace("{n}", String(i + 1))}
                    />
                  </div>
                  <span className="wf-label">♥ {p.label}</span>
                  {i < photos.length - 1 && (
                    <LilyDrop delay={i * 0.4} size={26 + i * 4} />
                  )}
                </div>
              )}

              {isNext && (
                <button
                  type="button"
                  className={`tap-reveal tap-reveal--${p.side}`}
                  onClick={(e) => handleRevealPhoto(i, e)}
                >
                  <span className="tap-reveal__icon">✿</span>
                  <span className="tap-reveal__text">{copy.tapHint}</span>
                  <span className="tap-reveal__hint">{copy.tapToOpen}</span>
                </button>
              )}
            </div>
          );
        })}

        {allPhotosShown && <LilyDrop delay={1.2} size={32} />}
      </div>

      {allPhotosShown && !messageStarted && (
        <button
          type="button"
          className="read-letter-btn"
          onClick={() => setMessageStarted(true)}
        >
          {copy.readLetter}
        </button>
      )}

      {messageStarted && !showWishes && !showVideo && !showSurprise && !allMessageDone && (
        <div className="message-modal-wrapper">
          <div className="message-box">
            <TypewriterText
              key={messagePara}
              text={paragraphs[messagePara] ?? ""}
              onDone={handleTypingDone}
            />
          </div>

          {paraTypingDone && (
            <button
              type="button"
              className="next-para-btn"
              onClick={handleNextParagraph}
            >
              {isLastParagraph ? lastParagraphLabel : copy.continueReading}
            </button>
          )}
        </div>
      )}

      {showWishes && hasFriends && (
        <FriendWishes
          friendsWishes={friendsWishes}
          copy={copy}
          onDone={handleWishesDone}
        />
      )}

      {showVideo && hasVideo && wish.videoUrl && (
        <div className="video-wrapper">
          <video
            ref={videoRef}
            controls
            className="birthday-video"
            preload="metadata"
            playsInline
            src={wish.videoUrl}
          />
        </div>
      )}

      {showBloomTrigger && (
        <div className="wish-actions">
          <button className="thinking-btn" onClick={() => setShowBloom(true)}>
            {copy.somethingSpecial}
          </button>
        </div>
      )}

      {showBloom && (
        <BloomingFlower
          copy={copy}
          vibeId={wish.vibe}
          flower={flower}
          onComplete={onThinking}
          onBack={() => setShowBloom(false)}
        />
      )}
    </div>
  );
}
