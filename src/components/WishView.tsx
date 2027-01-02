"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import dynamic from "next/dynamic";
import confetti from "canvas-confetti";
import { useReducedMotion } from "framer-motion";
import FriendWishes from "./FriendWishes";
import BloomingFlower from "./BloomingFlower";
import JourneyProgress from "./JourneyProgress";
import JourneyNav from "./JourneyNav";
import { BOOTH_COPY, boothExperienceTitle } from "../lib/booth/copy";
import {
  albumDataFor,
  cinematicPhotos,
  letterBlocksFor,
  letterLabelsFor,
  polaroidLabelsFor,
  vintageLabelsFor,
} from "./cinematic/wish-data";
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
  type JourneyState,
} from "../lib/journey";
import "./Wish.scss";

const CinematicAlbum = dynamic(() => import("./cinematic/album/Album"), {
  ssr: false,
  loading: () => <div className="cinematic-loading" aria-hidden="true" />,
});
const CinematicVintage = dynamic(
  () => import("./cinematic/vintage/scene/Vintage"),
  { ssr: false, loading: () => <div className="cinematic-loading" aria-hidden="true" /> },
);
const CinematicPolaroid = dynamic(
  () => import("./cinematic/polaroid/scene/Polaroid"),
  { ssr: false, loading: () => <div className="cinematic-loading" aria-hidden="true" /> },
);
const CinematicLetter = dynamic(() => import("./cinematic/letter/Letter"), {
  ssr: false,
  loading: () => <div className="cinematic-loading" aria-hidden="true" />,
});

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
  const startedRef = useRef(false);
  const pageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduceMotion = useReducedMotion();

  const photos = wish.photos;
  const friendsWishes = wish.friendsWishes ?? [];
  const hasFriends = friendsWishes.length > 0;
  const hasSong = Boolean(resolveSongUrl(wish));
  const allPhotosShown = journey.photoRevealed >= photos.length;
  const booth = useMemo(() => activeBooth(wish), [wish]);
  const boothCopy = BOOTH_COPY[wish.language] ?? BOOTH_COPY.en;
  const experience = booth?.experience ?? "vintage";
  const cinematicPhotosForWish = useMemo(
    () =>
      booth
        ? cinematicPhotos(wish.photos, booth, wish.language, copy)
        : [],
    [booth, wish.photos, wish.language, copy],
  );
  const albumData = useMemo(
    () =>
      booth
        ? albumDataFor(
            cinematicPhotosForWish,
            booth,
            wish.language,
            wish.recipientName,
          )
        : null,
    [booth, cinematicPhotosForWish, wish.language, wish.recipientName],
  );
  const vintageLabels = useMemo(
    () => vintageLabelsFor(wish.language),
    [wish.language],
  );
  const polaroidLabels = useMemo(
    () => polaroidLabelsFor(wish.language),
    [wish.language],
  );
  const letterBlocks = useMemo(
    () => letterBlocksFor(wish.messageParagraphs, wish.senderName),
    [wish.messageParagraphs, wish.senderName],
  );
  const letterLabels = useMemo(
    () => letterLabelsFor(wish.language, wish.recipientName),
    [wish.language, wish.recipientName],
  );
  const hasCinematicBooth = journey.part === "photos" && Boolean(booth);
  const hasCinematicLetter = journey.part === "letter";
  const cinematicActive = hasCinematicBooth || hasCinematicLetter;

  const partIndex = Math.max(0, parts.indexOf(journey.part));
  const backState = useMemo(() => journeyBack(wish, journey), [wish, journey]);
  const canBack = backState !== journey;
  const canNext =
    journeyNext(wish, journey) !== journey &&
    !(journey.part === "photos" && booth && !allPhotosShown) &&
    journey.part !== "letter";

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

  const goNext = useCallback(() => {
    setJourney((previous) => {
      let next = previous;
      // The cinematic letter shows the whole message on one sheet, so skip
      // the paragraph-by-paragraph states of the legacy journey.
      while (next.part === "letter") {
        const candidate = journeyNext(wish, next);
        if (candidate === next) break;
        next = candidate;
      }
      return next === previous ? journeyNext(wish, previous) : next;
    });
  }, [wish]);

  const handleBoothComplete = useCallback(() => {
    setJourney((previous) => journeyNext(wish, previous));
  }, [wish]);

  const readLetterFromBooth = useCallback(() => {
    setJourney((previous) => journeySkipPhotos(wish, previous));
  }, [wish]);

  const goBack = useCallback(() => {
    setJourney((previous) => {
      let back = previous;
      while (back.part === "letter") {
        const candidate = journeyBack(wish, back);
        if (candidate === back) break;
        back = candidate;
      }
      return back === previous ? journeyBack(wish, previous) : back;
    });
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
        : boothExperienceTitle(boothCopy, experience)
      : allPhotosShown
        ? copy.memoriesComplete
        : `${journey.photoRevealed + 1} / ${photos.length} ${copy.memoriesUnit}`;
  } else if (journey.part === "letter") {
    progressLabel = copy.letterWord;
  } else if (journey.part === "friends") {
    progressLabel = copy.friendsProgress;
  } else if (journey.part === "clip") {
    progressLabel = copy.oneMoreThing;
  } else if (journey.part === "flower") {
    progressLabel = copy.almostThere;
  } else {
    progressLabel = copy.songTitle;
  }

  return (
    <div
      className={`page wish-page${cinematicActive ? " wish-page--cinematic" : ""}`}
      ref={pageRef}
    >
      {cinematicActive ? (
        <div className="cinematic-progress">
          <JourneyProgress
            total={parts.length}
            current={partIndex}
            label={progressLabel}
          />
        </div>
      ) : (
        <JourneyProgress
          total={parts.length}
          current={partIndex}
          label={progressLabel}
        />
      )}

      {active && hasCinematicBooth && booth && (
        <div className="cinematic-stage">
          {experience === "polaroid" ? (
            <CinematicPolaroid
              photos={cinematicPhotosForWish}
              labels={polaroidLabels}
              completed={allPhotosShown}
              onComplete={handleBoothComplete}
              onRead={readLetterFromBooth}
            />
          ) : experience === "scrapbook" && albumData ? (
            <CinematicAlbum
              content={albumData.content}
              labels={albumData.labels}
              completed={allPhotosShown}
              onComplete={handleBoothComplete}
              onRead={readLetterFromBooth}
            />
          ) : (
            <CinematicVintage
              photos={cinematicPhotosForWish}
              labels={vintageLabels}
              completed={allPhotosShown}
              onComplete={handleBoothComplete}
              onRead={readLetterFromBooth}
            />
          )}
        </div>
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
        </>
      )}

      {active && hasCinematicLetter && (
        <div className="cinematic-stage">
          <CinematicLetter
            locale={wish.language}
            blocks={letterBlocks}
            labels={letterLabels}
            onBack={canBack ? goBack : undefined}
            onContinue={goNext}
          />
        </div>
      )}

      {journey.part === "friends" && hasFriends && (
        <FriendWishes
          friendsWishes={friendsWishes}
          copy={copy}
          visible={journey.friendsVisible}
        />
      )}

      {journey.part === "clip" && wish.videoUrl && (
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

      {journey.part === "flower" && (
        <BloomingFlower
          copy={copy}
          vibeId={wish.vibe}
          flower={flower}
          recipientName={wish.recipientName}
          featuredFlower={wish.featuredFlower}
          flowerNote={wish.flowerNote}
          photos={photos}
          booth={booth}
          hasSong={hasSong}
          onComplete={onThinking}
          onBack={goBack}
          onReplay={onReplay}
        />
      )}

      {journey.part !== "flower" && !cinematicActive && (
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
