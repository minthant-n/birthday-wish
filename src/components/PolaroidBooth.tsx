"use client";

import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { fillBoothCopy, type BoothCopy } from "../lib/booth/copy";
import { useBoothStrip } from "../lib/booth/use-strip";
import { useTimers } from "../lib/booth/use-timers";
import type { BoothSettings, WishPhoto } from "../lib/types";
import "./PolaroidBooth.scss";

type PolaroidPhase = "idle" | "counting" | "ejecting" | "developing" | "done";
type Countdown = number | "smile" | null;

const TICK_MS = 680;
const SMILE_MS = 480;
const EJECT_MS = 700;
const DEVELOP_MS = 1150;
const TILTS = [-4, 3, -2];

interface PolaroidBoothProps {
  photos: WishPhoto[];
  booth: BoothSettings;
  copy: BoothCopy;
  completed: boolean;
  onComplete: () => void;
  onSkip?: () => void;
  skipLabel?: string;
}

export default function PolaroidBooth({
  photos,
  booth,
  copy,
  completed,
  onComplete,
  onSkip,
  skipLabel,
}: PolaroidBoothProps) {
  const titleId = useId();
  const reduce = !!useReducedMotion();
  const timers = useTimers();
  const {
    canvasRef,
    stripReady,
    loadError,
    downloadError,
    setDownloadError,
    retry,
    savePng,
  } = useBoothStrip(photos, booth);
  const [phase, setPhase] = useState<PolaroidPhase>(completed ? "done" : "idle");
  const [captured, setCaptured] = useState(completed ? photos.length : 0);
  const [developed, setDeveloped] = useState(completed ? photos.length : 0);
  const [countdown, setCountdown] = useState<Countdown>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const notifiedRef = useRef(completed);
  const busy =
    phase === "counting" || phase === "ejecting" || phase === "developing";

  useEffect(() => {
    if (phase === "done" && !notifiedRef.current) {
      notifiedRef.current = true;
      onComplete();
    }
  }, [phase, onComplete]);

  useEffect(() => {
    if (phase !== "done") return;
    if (document.activeElement === document.body) {
      primaryRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  function startShot(index: number) {
    if (!stripReady) return;
    timers.clear();
    setDownloadError(false);
    if (reduce) {
      setCaptured(photos.length);
      setDeveloped(photos.length);
      setCountdown(null);
      setPhase("done");
      return;
    }
    setCountdown(3);
    setPhase("counting");
    timers.set(() => setCountdown(2), TICK_MS);
    timers.set(() => setCountdown(1), TICK_MS * 2);
    timers.set(() => setCountdown("smile"), TICK_MS * 3);
    timers.set(() => {
      setCountdown(null);
      setCaptured(index + 1);
      setPhase("ejecting");
      timers.set(() => setPhase("developing"), EJECT_MS);
      timers.set(() => {
        const next = index + 1;
        setDeveloped(next);
        setPhase(next >= photos.length ? "done" : "idle");
      }, EJECT_MS + DEVELOP_MS);
    }, TICK_MS * 3 + SMILE_MS);
  }

  function reset() {
    timers.clear();
    setCountdown(null);
    setDownloadError(false);
    setCaptured(0);
    setDeveloped(0);
    setPhase("idle");
    timers.set(() => primaryRef.current?.focus({ preventScroll: true }), 0);
  }

  function onPrimary() {
    if (!stripReady || busy) return;
    if (phase === "done") {
      if (reduce) {
        setDownloadError(false);
        setCaptured(0);
        setDeveloped(0);
        setCountdown(null);
        setPhase("idle");
        return;
      }
      setCaptured(0);
      setDeveloped(0);
      startShot(0);
      return;
    }
    startShot(developed);
  }

  const countingLabel =
    countdown === "smile"
      ? copy.smile
      : countdown !== null
        ? fillBoothCopy(copy.counting, countdown)
        : copy.busy;
  const status = loadError
    ? copy.loadError
    : !stripReady
      ? copy.loading
      : phase === "counting"
        ? countingLabel
        : phase === "ejecting" || phase === "developing"
          ? fillBoothCopy(copy.polaroidDeveloping, captured)
          : phase === "done"
            ? copy.polaroidDone
            : fillBoothCopy(copy.polaroidHint, photos.length - developed);
  const primaryLabel = busy
    ? copy.busy
    : phase === "done"
      ? copy.polaroidAgain
      : fillBoothCopy(copy.polaroidShutter, developed + 1);

  return (
    <section
      className={`wish-booth wish-polaroid${phase === "done" ? " is-done" : ""}`}
      aria-labelledby={titleId}
    >
      <header className="wish-booth__head">
        <div>
          <h2 id={titleId} className="wish-booth__title">
            {copy.polaroidTitle}
          </h2>
          <p className="wish-booth__sub">{copy.polaroidSubtitle}</p>
        </div>
        {busy && (
          <button type="button" className="wish-booth__chip" onClick={reset}>
            {copy.reset}
          </button>
        )}
      </header>

      <div className="polaroid-stage">
        <div className="polaroid-camera-wrap">
          <svg className="polaroid-camera" viewBox="0 0 240 168" aria-hidden="true">
            <rect x="48" y="18" width="56" height="22" rx="8" className="polaroid-camera__top" />
            <rect x="58" y="24" width="34" height="9" rx="4.5" className="polaroid-camera__flash" />
            <circle cx="170" cy="26" r="11" className="polaroid-camera__top" />
            <circle cx="170" cy="26" r="6" className="polaroid-camera__shutter" />
            <rect x="30" y="30" width="180" height="128" rx="22" className="polaroid-camera__body" />
            <rect x="30" y="120" width="45" height="14" className="polaroid-camera__stripe-1" />
            <rect x="75" y="120" width="45" height="14" className="polaroid-camera__stripe-2" />
            <rect x="120" y="120" width="45" height="14" className="polaroid-camera__stripe-3" />
            <rect x="165" y="120" width="45" height="14" className="polaroid-camera__stripe-4" />
            <rect x="170" y="46" width="26" height="17" rx="4" className="polaroid-camera__viewfinder" />
            <circle cx="120" cy="90" r="38" className="polaroid-camera__lens-ring" />
            <circle cx="120" cy="90" r="27" className="polaroid-camera__lens" />
            <circle cx="111" cy="81" r="8" className="polaroid-camera__glint" />
            <rect x="58" y="148" width="124" height="6" rx="3" className="polaroid-camera__lip" />
            <rect x="64" y="150" width="112" height="10" rx="5" className="polaroid-camera__slot" />
          </svg>
          {countdown !== null && (
            <div
              key={String(countdown)}
              className={`polaroid-count${countdown === "smile" ? " is-word" : ""}`}
              aria-hidden="true"
            >
              {countdown === "smile" ? copy.smile : countdown}
            </div>
          )}
          {phase === "ejecting" && (
            <span key={`flash-${captured}`} className="polaroid-flash" aria-hidden="true" />
          )}
        </div>

        <div className="polaroid-prints">
          {photos.slice(0, captured).map((photo, index) => {
            const isLast = index === captured - 1;
            const developing = isLast && phase === "ejecting";
            const revealing = isLast && phase === "developing";
            const focus = booth.focus[index] ?? 0.5;
            return (
              <motion.figure
                key={`${photo.url}-${index}`}
                className={`polaroid-card${developing ? " is-ejecting" : ""}${revealing ? " is-developing" : ""}`}
                initial={
                  reduce
                    ? false
                    : { opacity: 0, y: -46, scale: 0.92, rotate: TILTS[index] ?? 0 }
                }
                animate={{ opacity: 1, y: 0, scale: 1, rotate: TILTS[index] ?? 0 }}
                transition={
                  reduce
                    ? { duration: 0 }
                    : { duration: 0.55, ease: "easeOut" }
                }
              >
                <img
                  src={photo.url}
                  alt={fillBoothCopy(copy.polaroidPhotoAlt, index + 1)}
                  className="polaroid-card__photo"
                  style={{
                    objectPosition: `${Math.round(focus * 100)}% ${Math.round(focus * 100)}%`,
                  }}
                />
                <figcaption className="polaroid-card__caption">
                  {photo.label && (
                    <span className="polaroid-card__label">♥ {photo.label}</span>
                  )}
                  {booth.caption && (
                    <span className="polaroid-card__note">{booth.caption}</span>
                  )}
                </figcaption>
              </motion.figure>
            );
          })}
        </div>

        <p className="polaroid-status" role="status" aria-live="polite">
          {status}
        </p>
        <canvas
          ref={canvasRef}
          width={1080}
          height={1920}
          className="sr-only"
          aria-hidden="true"
        />
      </div>

      <div className="wish-booth__actions">
        {loadError ? (
          <button
            ref={primaryRef}
            type="button"
            className="wish-booth__primary"
            onClick={retry}
          >
            {copy.retry}
          </button>
        ) : (
          <button
            ref={primaryRef}
            type="button"
            className="wish-booth__primary"
            aria-disabled={busy || !stripReady}
            onClick={onPrimary}
          >
            {primaryLabel}
          </button>
        )}
        {phase === "done" && !loadError && (
          <button
            type="button"
            className="wish-booth__download"
            disabled={!stripReady}
            onClick={savePng}
          >
            {copy.download}
          </button>
        )}
        {loadError && onSkip && skipLabel && (
          <button
            type="button"
            className="wish-booth__download"
            onClick={onSkip}
          >
            {skipLabel}
          </button>
        )}
      </div>
      {downloadError && (
        <p className="wish-booth__error" role="alert">
          {copy.downloadError}
        </p>
      )}
    </section>
  );
}
