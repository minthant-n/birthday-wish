"use client";

import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from "framer-motion";
import { captionFont, drawStrip, loadStripImage, type StripPhoto } from "../lib/booth/classic";
import { fillBoothCopy, type BoothCopy } from "../lib/booth/copy";
import {
  BOOTH_AUTO_PULL,
  dragPull,
  releasePull,
} from "../lib/booth/interaction";
import { useTimers } from "../lib/booth/use-timers";
import type { BoothSettings, WishPhoto } from "../lib/types";
import "./VintageBooth.scss";

type BoothStage = "idle" | "counting" | "emerging" | "done";
type Countdown = number | "smile" | null;
type StripLoad =
  | { key: string; status: "ready"; images: HTMLImageElement[] }
  | { key: string; status: "error" };

const TICK_MS = 760;
const SMILE_MS = 560;
const ARCH_BULBS: [number, number][] = [
  [46, 56], [58, 44], [74, 34], [93, 26], [120, 20],
  [147, 26], [166, 34], [182, 44], [194, 56],
];
const SIDE_BULBS = [82, 102, 122, 142, 162, 182];

interface VintageBoothProps {
  photos: WishPhoto[];
  booth: BoothSettings;
  copy: BoothCopy;
  completed: boolean;
  onComplete: () => void;
  onSkip?: () => void;
  skipLabel?: string;
}

export default function VintageBooth({
  photos,
  booth,
  copy,
  completed,
  onComplete,
  onSkip,
  skipLabel,
}: VintageBoothProps) {
  const titleId = useId();
  const reduce = !!useReducedMotion();
  const timers = useTimers();
  const [stage, setStage] = useState<BoothStage>(completed ? "done" : "idle");
  const [countdown, setCountdown] = useState<Countdown>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadResult, setLoadResult] = useState<StripLoad | null>(null);
  const [drawnKey, setDrawnKey] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stripRef = useRef<HTMLButtonElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const controlsRef = useRef<AnimationPlaybackControls | null>(null);
  const notifiedRef = useRef(completed);
  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    startPull: number;
    moved: number;
  } | null>(null);
  const pull = useMotionValue(completed ? 1 : 0);
  const stripY = useTransform(pull, [0, 1], ["-100%", "0%"]);
  const photoKey = photos.map((photo) => photo.url).join("|");
  const loadKey = `${photoKey}#${attempt}`;
  const drawKey = `${loadKey}|${booth.style}|${booth.paper}|${booth.caption}|${booth.focus.join(",")}`;
  const loaded = loadResult?.key === loadKey ? loadResult : null;
  const loadError = loaded?.status === "error";
  const stripReady = loaded?.status === "ready" && drawnKey === drawKey;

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
          setDrawnKey(key);
        } catch {
          // Keep the booth usable even if canvas drawing is unavailable.
        }
      });
    return () => {
      active = false;
    };
  }, [loaded, drawKey, booth]);

  useEffect(() => {
    if (stage === "done" && !notifiedRef.current) {
      notifiedRef.current = true;
      onComplete();
    }
  }, [stage, onComplete]);

  useEffect(
    () => () => {
      controlsRef.current?.stop();
    },
    [],
  );

  useEffect(() => {
    if (stage !== "done") return;
    const focused = document.activeElement;
    if (focused === document.body || focused === stripRef.current) {
      primaryRef.current?.focus({ preventScroll: true });
    }
  }, [stage]);

  function settle(target: number, duration: number, finish = false) {
    controlsRef.current?.stop();
    if (reduce) {
      pull.set(target);
      if (finish) setStage("done");
      return;
    }
    controlsRef.current = animate(pull, target, {
      duration,
      ease: [0.22, 0.8, 0.3, 1],
      onComplete: finish ? () => setStage("done") : undefined,
    });
  }

  function start() {
    if (!stripReady) return;
    timers.clear();
    dragRef.current = null;
    controlsRef.current?.stop();
    setDownloadError(false);
    if (reduce) {
      pull.set(1);
      setCountdown(null);
      setStage("done");
      return;
    }
    pull.set(0);
    setCountdown(3);
    setStage("counting");
    timers.set(() => setCountdown(2), TICK_MS);
    timers.set(() => setCountdown(1), TICK_MS * 2);
    timers.set(() => setCountdown("smile"), TICK_MS * 3);
    timers.set(() => {
      setCountdown(null);
      setStage("emerging");
      settle(BOOTH_AUTO_PULL, 1.15);
    }, TICK_MS * 3 + SMILE_MS);
  }

  function pullNow() {
    if (stage !== "emerging") return;
    timers.clear();
    settle(1, 0.55, true);
  }

  function reset() {
    timers.clear();
    controlsRef.current?.stop();
    dragRef.current = null;
    setCountdown(null);
    setDownloadError(false);
    pull.set(0);
    setStage("idle");
    timers.set(() => primaryRef.current?.focus({ preventScroll: true }), 0);
  }

  function onPrimary() {
    if (!stripReady) return;
    if (stage === "emerging") pullNow();
    else if (stage === "idle" || stage === "done") start();
  }

  function retryLoad() {
    setDownloadError(false);
    setAttempt((value) => value + 1);
  }

  function onStripPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (stage !== "emerging") return;
    controlsRef.current?.stop();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startPull: pull.get(),
      moved: 0,
    };
  }

  function onStripPointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaY = event.clientY - drag.startY;
    drag.moved = Math.max(drag.moved, Math.abs(deltaY));
    pull.set(dragPull(drag.startPull, deltaY, stripRef.current?.offsetHeight ?? 0));
  }

  function onStripPointerEnd(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    const target = releasePull(pull.get(), drag.moved, reduce);
    if (target >= 1) settle(1, 0.5, true);
    else settle(target, 0.35);
  }

  function onStripPointerCancel(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    settle(BOOTH_AUTO_PULL, 0.3);
  }

  function savePng() {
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
  }

  const countingLabel =
    countdown === "smile"
      ? copy.smile
      : countdown !== null
        ? fillBoothCopy(copy.counting, countdown)
        : copy.busy;
  const status =
    stage === "counting"
      ? countingLabel
      : stage === "emerging"
        ? copy.pullHint
        : loadError
          ? copy.loadError
          : !stripReady
            ? copy.loading
            : stage === "idle"
              ? copy.hint
              : copy.ready;
  const primaryLabel =
    stage === "idle"
      ? copy.start
      : stage === "counting"
        ? copy.busy
        : stage === "emerging"
          ? copy.pull
          : copy.again;
  const showReset = stage === "counting" || stage === "emerging";

  return (
    <section
      className={`wish-booth${stage === "done" ? " is-done" : ""}`}
      aria-labelledby={titleId}
    >
      <header className="wish-booth__head">
        <div>
          <h2 id={titleId} className="wish-booth__title">{copy.title}</h2>
          <p className="wish-booth__sub">{copy.subtitle}</p>
        </div>
        {showReset && (
          <button type="button" className="wish-booth__chip" onClick={reset}>
            {copy.reset}
          </button>
        )}
      </header>

      <div className="vb-stage">
        <div className="vb-machine-wrap">
          <svg className="vb-machine" viewBox="0 0 240 268" aria-hidden="true">
            <defs>
              <linearGradient id="vb-body" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#9a5265" />
                <stop offset="0.55" stopColor="#7e4052" />
                <stop offset="1" stopColor="#5d2b3a" />
              </linearGradient>
              <linearGradient id="vb-gold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f6e1ad" />
                <stop offset="0.5" stopColor="#c9a96e" />
                <stop offset="1" stopColor="#9b7a43" />
              </linearGradient>
              <linearGradient id="vb-curtain-l" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#f4bccb" />
                <stop offset="0.55" stopColor="#e8a4b8" />
                <stop offset="1" stopColor="#c97d93" />
              </linearGradient>
              <linearGradient id="vb-curtain-r" x1="1" y1="0" x2="0" y2="0">
                <stop offset="0" stopColor="#f4bccb" />
                <stop offset="0.55" stopColor="#e8a4b8" />
                <stop offset="1" stopColor="#c97d93" />
              </linearGradient>
              <radialGradient id="vb-glow" cx="0.5" cy="0.3" r="0.8">
                <stop offset="0" stopColor="#ffe9c4" stopOpacity="0.85" />
                <stop offset="0.55" stopColor="#e8a4b8" stopOpacity="0.35" />
                <stop offset="1" stopColor="#2f141d" stopOpacity="0" />
              </radialGradient>
              <clipPath id="vb-window-clip">
                <rect x="58" y="76" width="124" height="100" rx="8" />
              </clipPath>
            </defs>

            <ellipse cx="120" cy="255" rx="98" ry="9" fill="#2a1018" opacity="0.35" />
            <rect x="46" y="242" width="26" height="14" rx="4" fill="url(#vb-gold)" stroke="#46202c" strokeWidth="1.6" />
            <rect x="168" y="242" width="26" height="14" rx="4" fill="url(#vb-gold)" stroke="#46202c" strokeWidth="1.6" />

            <rect x="30" y="34" width="180" height="214" rx="16" fill="url(#vb-body)" stroke="#46202c" strokeWidth="2.5" />
            <path d="M30 62 C30 30 68 16 120 10 C172 16 210 30 210 62 Z" fill="url(#vb-gold)" stroke="#46202c" strokeWidth="2.5" />
            <path d="M42 58 C44 38 76 25 120 19 C164 25 196 38 198 58" fill="none" stroke="#fff2d0" strokeOpacity="0.55" strokeWidth="2" />
            {ARCH_BULBS.map(([cx, cy]) => (
              <g key={`a-${cx}`}>
                <circle cx={cx} cy={cy} r="5" fill="#ffe7a8" opacity="0.18" />
                <circle cx={cx} cy={cy} r="2.6" fill="#fff4cf" stroke="#a98649" strokeWidth="0.7" />
              </g>
            ))}
            <rect x="60" y="33" width="120" height="29" rx="9" fill="#4f2431" stroke="url(#vb-gold)" strokeWidth="2" />
            <text x="120" y="52.5" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontSize="12.5" fontWeight="700" letterSpacing="2.1" fill="#fff3d6">
              WISHBOOTH
            </text>
            <path d="M44 38 l1.8 3.8 3.8 1.8 -3.8 1.8 -1.8 3.8 -1.8 -3.8 -3.8 -1.8 3.8 -1.8z" fill="#ffecc2" opacity="0.85" />
            <path d="M196 38 l1.8 3.8 3.8 1.8 -3.8 1.8 -1.8 3.8 -1.8 -3.8 -3.8 -1.8 3.8 -1.8z" fill="#ffecc2" opacity="0.85" />

            {SIDE_BULBS.map((y) => (
              <g key={`s-${y}`}>
                <circle cx="40" cy={y} r="4.4" fill="#ffe7a8" opacity="0.14" />
                <circle cx="40" cy={y} r="2.3" fill="#ffe9b5" stroke="#8e6c34" strokeWidth="0.6" />
                <circle cx="200" cy={y} r="4.4" fill="#ffe7a8" opacity="0.14" />
                <circle cx="200" cy={y} r="2.3" fill="#ffe9b5" stroke="#8e6c34" strokeWidth="0.6" />
              </g>
            ))}

            <rect x="54" y="72" width="132" height="108" rx="10" fill="#2c121b" stroke="#46202c" strokeWidth="2" />
            <g clipPath="url(#vb-window-clip)">
              <rect x="58" y="76" width="124" height="100" fill="url(#vb-glow)" />
              <circle cx="120" cy="122" r="16" fill="#5a2b38" stroke="#c9a96e" strokeOpacity="0.5" strokeWidth="1.4" />
              <circle cx="120" cy="122" r="9" fill="#1d0b12" />
              <circle cx="116.5" cy="118.5" r="2.8" fill="#ffe9c9" opacity="0.7" />
              <path d="M113 137 L107 157 M127 137 L133 157 M120 139 L120 157" stroke="#c9a96e" strokeOpacity="0.38" strokeWidth="2" strokeLinecap="round" />

              <path d="M58 76 H96 C94 96 86 116 80 132 C76 144 80 156 84 176 H58 Z" fill="url(#vb-curtain-l)" />
              <path d="M68 80 C68 105 64 128 60 152 M80 80 C80 104 75 128 70 150 M90 80 C88 100 83 120 78 140" stroke="#b96f85" strokeOpacity="0.55" strokeWidth="1.3" fill="none" />
              <path d="M182 76 H144 C146 96 154 116 160 132 C164 144 160 156 156 176 H182 Z" fill="url(#vb-curtain-r)" />
              <path d="M172 80 C172 105 176 128 180 152 M160 80 C160 104 165 128 170 150 M150 80 C152 100 157 120 162 140" stroke="#b96f85" strokeOpacity="0.55" strokeWidth="1.3" fill="none" />
              <path d="M72 137 Q81 143 90 138 M168 137 Q159 143 150 138" stroke="url(#vb-gold)" strokeWidth="4" fill="none" strokeLinecap="round" />

              <path d="M58 76 H182 V88 C176 98 164 98 158 88 C151 98 139 98 132 88 C125 98 113 98 106 88 C99 98 87 98 80 88 C74 98 64 98 58 88 Z" fill="#e8a4b8" stroke="#b96f85" strokeWidth="1.1" />
              <path d="M76 84 v11 M100 84 v11 M124 84 v11 M148 84 v11 M170 84 v11" stroke="#f8d3dc" strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
            </g>
            <rect x="55" y="73" width="130" height="106" rx="9" fill="none" stroke="url(#vb-gold)" strokeOpacity="0.7" strokeWidth="1.5" />

            <path d="M72 189 L84 181 L96 189 M144 189 L156 181 L168 189" stroke="url(#vb-gold)" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.72" />
            <path d="M120 187 c-2.4-3.3 -7.6-1.9 -7.6 2.1 0 3.8 7.6 8.1 7.6 8.1 s7.6-4.3 7.6-8.1 c0-4-5.2-5.4-7.6-2.1z" fill="#f4c2cf" opacity="0.9" />

            <rect x="34" y="201" width="172" height="13" rx="6.5" fill="#240d15" stroke="#3f1a26" strokeWidth="1.5" />
            <circle cx="39" cy="207.5" r="2" fill="url(#vb-gold)" />
            <circle cx="201" cy="207.5" r="2" fill="url(#vb-gold)" />
            <rect x="30" y="230" width="180" height="18" rx="9" fill="#522432" stroke="#3f1a26" strokeWidth="2" />
            <path d="M42 235 H198" stroke="url(#vb-gold)" strokeWidth="1.6" opacity="0.7" strokeLinecap="round" />
          </svg>

          {countdown !== null && (
            <div
              key={String(countdown)}
              className={`vb-count${countdown === "smile" ? " is-word" : ""}`}
              aria-hidden="true"
            >
              {countdown === "smile" ? copy.smile : countdown}
            </div>
          )}

          <button
            ref={stripRef}
            type="button"
            className="vb-strip"
            disabled={stage !== "emerging"}
            aria-label={stage === "done" ? copy.stripLabel : copy.pullAria}
            onClick={(event) => {
              if (event.detail === 0) pullNow();
            }}
            onPointerDown={onStripPointerDown}
            onPointerMove={onStripPointerMove}
            onPointerUp={onStripPointerEnd}
            onPointerCancel={onStripPointerCancel}
          >
            <motion.span className="vb-strip__paper" style={{ y: stripY }}>
              <canvas
                ref={canvasRef}
                width={1080}
                height={1920}
                aria-hidden="true"
              />
            </motion.span>
            <span className="vb-strip__shade" aria-hidden="true" />
          </button>
          {(stage === "idle" || stage === "counting") && (
            <span className="vb-slot-hint" aria-hidden="true" />
          )}
          <span className="vb-slot-lip" aria-hidden="true" />
        </div>

        <p className="vb-status" role="status" aria-live="polite">
          {status}
        </p>
      </div>

      <div className="wish-booth__actions">
        {loadError ? (
          <button
            ref={primaryRef}
            type="button"
            className="wish-booth__primary"
            onClick={retryLoad}
          >
            {copy.retry}
          </button>
        ) : (
          <button
            ref={primaryRef}
            type="button"
            className="wish-booth__primary"
            aria-disabled={stage === "counting" || !stripReady}
            onClick={onPrimary}
          >
            {primaryLabel}
          </button>
        )}
        {stage === "done" && !loadError && (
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
