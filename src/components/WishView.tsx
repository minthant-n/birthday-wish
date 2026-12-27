"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import confetti from "canvas-confetti";
import { useReducedMotion } from "framer-motion";
import FriendWishes from "./FriendWishes";
import BloomingFlower from "./BloomingFlower";
import JourneyProgress from "./JourneyProgress";
import JourneyNav from "./JourneyNav";
import VintageBooth from "./VintageBooth";
import { BOOTH_COPY } from "../lib/booth/copy";
import { activeBooth } from "../lib/booth/settings";
import type { Wish } from "../lib/types";
import type { VibeColors, VibeCopy } from "../lib/vibes";
import {
  initialJourneyState,
  journeyBack,
  journeyNext,
  journeyParts,
  journeySkipPhotos,
  resolveSongUrl,
  type JourneyPart,
  type JourneyState,
} from "../lib/journey";
import { splitGraphemes } from "../lib/text";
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
  locale,
  instant,
  onDone,
}: {
  text: string;
  locale: string;
  instant: boolean;
  onDone: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [instantAtMount] = useState(() => instant);
  const skip = instantAtMount || !!reduceMotion;
  const graphemes = useMemo(() => splitGraphemes(text, locale), [text, locale]);
  const [count, setCount] = useState(skip ? graphemes.length : 0);
  const doneRef = useRef(false);

  useEffect(() => {
    if (doneRef.current) return;
    if (skip) {
      const timer = window.setTimeout(() => {
        if (doneRef.current) return;
        doneRef.current = true;
        setCount(graphemes.length);
        onDone();
      }, 0);
      return () => window.clearTimeout(timer);
    }
    if (graphemes.length === 0) {
      doneRef.current = true;
      onDone();
      return;
    }
    let i = 0;
    const interval = window.setInterval(() => {
      i += 1;
      setCount(i);
      if (i >= graphemes.length) {
        window.clearInterval(interval);
        if (!doneRef.current) {
          doneRef.current = true;
          onDone();
        }
      }
    }, 35);

    return () => window.clearInterval(interval);
  }, [graphemes, skip, onDone]);

  const displayedText = graphemes.slice(0, count).join("");

  return (
    <p className="typewriter-text">
      <span aria-hidden="true">
        {displayedText}
        {count < graphemes.length && <span className="cursor">|</span>}
      </span>
      <span className="sr-only">{text}</span>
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
  onReplay: () => void;
}

export default function WishView({
  wish,
  copy,
  active,
  confettiColors,
  flower,
  onThinking,
  onReplay,
}: WishViewProps) {
  const parts = useMemo(() => journeyParts(wish), [wish]);
  const [journey, setJourney] = useState<JourneyState>(() =>
    initialJourneyState(wish),
  );
  const [typedPara, setTypedPara] = useState(-1);
  const [completedParas, setCompletedParas] = useState(0);
  const startedRef = useRef(false);
  const pageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion();

  const photos = wish.photos;
  const paragraphs = wish.messageParagraphs;
  const friendsWishes = wish.friendsWishes ?? [];
  const hasFriends = friendsWishes.length > 0;
  const hasSong = Boolean(resolveSongUrl(wish));
  const allPhotosShown = journey.photoRevealed >= photos.length;
  const booth = useMemo(() => activeBooth(wish), [wish]);
  const boothCopy = BOOTH_COPY[wish.language] ?? BOOTH_COPY.en;
  const paraTypingDone =
    !!reduceMotion ||
    journey.paragraph < completedParas ||
    typedPara === journey.paragraph;
  const isLastParagraph = journey.paragraph + 1 >= paragraphs.length;

  const partIndex = Math.max(0, parts.indexOf(journey.part));
  const backState = useMemo(() => journeyBack(wish, journey), [wish, journey]);
  const canBack = backState !== journey;
  const canNext =
    journeyNext(wish, journey) !== journey &&
    !(journey.part === "photos" && booth && !allPhotosShown) &&
    (journey.part !== "letter" || paraTypingDone);

  useEffect(() => {
    if (!active || startedRef.current) return;
    startedRef.current = true;
    if (reduceMotion) return;
    burstConfetti(confettiColors, 0.2, 0.55);
    burstConfetti(confettiColors, 0.8, 0.55);
  }, [active, confettiColors, reduceMotion]);

  useEffect(() => {
    pageRef.current?.scrollTo({
      top: 0,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, [journey.part, reduceMotion]);

  useEffect(() => {
    if (!active || journey.part !== "clip") return;
    const video = videoRef.current;
    return () => {
      video?.pause();
    };
  }, [active, journey.part]);

  const handleTypingDone = useCallback(() => {
    setTypedPara(journey.paragraph);
    setCompletedParas((done) => Math.max(done, journey.paragraph + 1));
  }, [journey.paragraph]);

  const goNext = useCallback(() => {
    setJourney((previous) => journeyNext(wish, previous));
  }, [wish]);

  const handleBoothComplete = useCallback(() => {
    setJourney((previous) => journeyNext(wish, previous));
  }, [wish]);

  const skipBooth = useCallback(() => {
    setJourney((previous) => journeySkipPhotos(wish, previous));
  }, [wish]);

  const goBack = useCallback(() => {
    setJourney((previous) => journeyBack(wish, previous));
  }, [wish]);

  const handleRevealPhoto = useCallback(
    (index: number, event: MouseEvent<HTMLButtonElement>) => {
      if (index !== journey.photoRevealed) return;

      if (!reduceMotion) {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (rect.left + rect.width / 2) / window.innerWidth;
        const y = (rect.top + rect.height / 2) / window.innerHeight;
        burstConfetti(confettiColors, x, y);
      }
      setJourney((previous) => journeyNext(wish, previous));
    },
    [journey.photoRevealed, confettiColors, reduceMotion, wish],
  );

  let progressLabel = "";
  if (journey.part === "photos") {
    progressLabel = booth
      ? allPhotosShown
        ? copy.memoriesComplete
        : boothCopy.title
      : allPhotosShown
        ? copy.memoriesComplete
        : `${journey.photoRevealed + 1} / ${photos.length} ${copy.memoriesUnit}`;
  } else if (journey.part === "letter") {
    progressLabel = `${copy.letterWord} ${journey.paragraph + 1} / ${paragraphs.length}`;
  } else if (journey.part === "friends") {
    progressLabel = copy.friendsProgress;
  } else if (journey.part === "clip") {
    progressLabel = copy.oneMoreThing;
  } else if (journey.part === "flower") {
    progressLabel = copy.almostThere;
  } else {
    progressLabel = copy.songTitle;
  }

  const nextPartAfter = (part: JourneyPart): JourneyPart | undefined => {
    const index = parts.indexOf(part);
    return index >= 0 ? parts[index + 1] : undefined;
  };
  const letterNextPart = nextPartAfter("letter");
  const lastParagraphLabel =
    letterNextPart === "friends"
      ? copy.seeFriendsWishes
      : letterNextPart === "clip"
        ? copy.oneMoreThing
        : copy.somethingSpecial;

  return (
    <div className="page wish-page" ref={pageRef}>
      <JourneyProgress
        total={parts.length}
        current={partIndex}
        label={progressLabel}
      />

      {journey.part === "photos" && booth && (
        <>
          <VintageBooth
            photos={photos}
            booth={booth}
            copy={boothCopy}
            completed={allPhotosShown}
            onComplete={handleBoothComplete}
            onSkip={skipBooth}
            skipLabel={copy.readLetter}
          />
          {allPhotosShown && (
            <button
              type="button"
              className="read-letter-btn"
              onClick={goNext}
            >
              {copy.readLetter}
            </button>
          )}
        </>
      )}

      {journey.part === "photos" && !booth && (
        <>
          <div className="waterfall">
            {photos.map((p, i) => {
              const isRevealed = i < journey.photoRevealed;
              const isNext = i === journey.photoRevealed && !allPhotosShown;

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

          {allPhotosShown && (
            <button
              type="button"
              className="read-letter-btn"
              onClick={goNext}
            >
              {copy.readLetter}
            </button>
          )}
        </>
      )}

      {journey.part === "letter" && (
        <div className="message-modal-wrapper">
          <div className="message-box">
            <TypewriterText
              key={journey.paragraph}
              text={paragraphs[journey.paragraph] ?? ""}
              locale={wish.language}
              instant={journey.paragraph < completedParas}
              onDone={handleTypingDone}
            />
          </div>

          {paraTypingDone && (
            <button
              type="button"
              className="next-para-btn"
              onClick={goNext}
            >
              {isLastParagraph ? lastParagraphLabel : copy.continueReading}
            </button>
          )}
        </div>
      )}

      {journey.part === "friends" && hasFriends && (
        <FriendWishes
          friendsWishes={friendsWishes}
          copy={copy}
          visible={journey.friendsVisible}
          onNext={goNext}
        />
      )}

      {journey.part === "clip" && wish.videoUrl && (
        <>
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
          <div className="wish-actions">
            <button
              type="button"
              className="thinking-btn"
              onClick={goNext}
            >
              {copy.somethingSpecial}
            </button>
          </div>
        </>
      )}

      {journey.part === "flower" && (
        <BloomingFlower
          copy={copy}
          vibeId={wish.vibe}
          flower={flower}
          recipientName={wish.recipientName}
          featuredFlower={wish.featuredFlower}
          flowerNote={wish.flowerNote}
          hasSong={hasSong}
          onComplete={onThinking}
          onBack={goBack}
          onReplay={onReplay}
        />
      )}

      {journey.part !== "flower" && (
        <JourneyNav
          backLabel={copy.back}
          nextLabel={copy.next}
          onBack={goBack}
          onNext={goNext}
          backDisabled={!canBack}
          nextDisabled={!canNext}
        />
      )}
    </div>
  );
}
