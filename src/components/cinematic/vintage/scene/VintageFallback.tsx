"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type SyntheticEvent,
} from "react";
import { BULB_POINTS, MEMORIES, STRIP_READY_FRAC } from "./vintage-art";
import type { CinematicPhoto } from "../../types";
import {
  COLLECT_MS,
  FEED_MS,
  type VintageCount,
  type VintagePhase,
} from "./vintage-engine";
import styles from "./Vintage.module.scss";

const READY_FRAC = STRIP_READY_FRAC;

interface VintageFallbackProps {
  phase: VintagePhase;
  count: VintageCount;
  viewIndex: number;
  onCollected: () => void;
  photos?: readonly CinematicPhoto[];
  footer?: string;
  smileLabel?: string;
}

interface StripDrag {
  pointerId: number;
  startX: number;
  startY: number;
  startPull: number;
  lastPull: number;
  startTime: number;
  travelPx: number;
  maxMove: number;
  reachedFull: boolean;
}

function buzz(ms: number): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(ms);
    }
  } catch {
    /* Haptics are optional. */
  }
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function hideBrokenImage(event: SyntheticEvent<HTMLImageElement>): void {
  event.currentTarget.style.visibility = "hidden";
}

/** No-WebGL fallback: the same booth, countdown and pull-to-collect in DOM + CSS. */
export default function VintageFallback({
  phase,
  count,
  viewIndex,
  onCollected,
  photos = MEMORIES,
  footer = "a little memory, kept forever",
  smileLabel = "Smile!",
}: VintageFallbackProps) {
  const [pull, setPull] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<StripDrag | null>(null);

  const visible =
    phase === "done"
      ? 1
      : phase === "pull"
        ? READY_FRAC + pull * (1 - READY_FRAC)
        : phase === "feeding"
          ? READY_FRAC
          : 0;

  const stripStyle: CSSProperties = {
    clipPath: `inset(0 0 ${(1 - visible) * 100}% 0)`,
    transition: dragging
      ? "none"
      : phase === "feeding"
        ? `clip-path ${FEED_MS}ms cubic-bezier(0.22, 0.7, 0.3, 1)`
        : phase === "done"
          ? `clip-path 220ms ease-out, transform ${COLLECT_MS}ms cubic-bezier(0.22, 0.8, 0.28, 1)`
          : "clip-path 220ms cubic-bezier(0.22, 0.8, 0.28, 1), transform 260ms ease-out",
  };

  function onStripPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (phase !== "pull" || dragRef.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
    const height = event.currentTarget.clientHeight || 160;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPull: pull,
      lastPull: pull,
      startTime: performance.now(),
      travelPx: Math.max(68, height * (1 - READY_FRAC) * 0.88),
      maxMove: 0,
      reachedFull: pull >= 0.98,
    };
    setDragging(true);
    buzz(5);
  }

  function onStripPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.preventDefault();
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    drag.maxMove = Math.max(drag.maxMove, Math.hypot(dx, dy));
    const next = clamp01(drag.startPull + dy / drag.travelPx);
    if (next >= 0.98 && !drag.reachedFull) {
      drag.reachedFull = true;
      buzz(8);
    }
    drag.lastPull = next;
    setPull(next);
  }

  function finishStrip(event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* ignore */
    }
    if (cancelled) {
      setPull(0);
      return;
    }
    const elapsed = performance.now() - drag.startTime;
    const isTap = drag.maxMove < 10 && elapsed < 650;
    if (isTap || drag.lastPull >= 0.82) {
      buzz(12);
      onCollected();
    } else {
      setPull(0);
    }
  }

  const memories = photos.length > 0 ? photos : MEMORIES;
  const currentMemory = memories[viewIndex] ?? memories[0];
  const isCounting = phase === "counting";
  const isPressing = phase === "counting" || phase === "feeding";

  return (
    <div className={styles.fallback} aria-hidden="true">
      <div className={styles.fbScene} data-phase={phase}>
        <div className={styles.fbBooth}>
          <span className={styles.fbTable} />
          <span className={styles.fbPedestal} />
          <span className={styles.fbContact} />

          <div className={styles.fbCabinet}>
            <span className={styles.fbKick} />
            <div className={styles.fbViewfinder}>
              <img
                src={currentMemory.src}
                alt=""
                draggable={false}
                onError={hideBrokenImage}
              />
              <span className={styles.fbGlass} />
              {isCounting && count !== null && (
                <span
                  key={count}
                  className={`${styles.fbCount} ${
                    count === "smile" ? styles.fbCountWord : ""
                  }`}
                >
                  {count === "smile" ? smileLabel : count}
                </span>
              )}
              <span className={styles.fbDots}>
                <i data-active={viewIndex === 0 || undefined} />
                <i data-active={viewIndex === 1 || undefined} />
                <i data-active={viewIndex === 2 || undefined} />
              </span>
            </div>
            <span className={`${styles.fbRosette} ${styles.fbRosetteL}`} />
            <span className={`${styles.fbRosette} ${styles.fbRosetteR}`} />
            <span
              className={`${styles.fbPress} ${isPressing ? styles.fbPressDown : ""}`}
            />
            <div className={styles.fbSlot}>
              <span className={styles.fbSlotHole} />
              <span className={styles.fbRoller} />
              <span className={`${styles.fbRoller} ${styles.fbRollerBottom}`} />
            </div>
          </div>

          <div className={styles.fbCrown}>
            {BULB_POINTS.map(([bx, by], index) => (
              <span
                key={index}
                className={styles.fbBulb}
                style={{
                  left: `${((bx + 0.955) / 1.91) * 100}%`,
                  top: `${((1.72 - by) / 0.74) * 100}%`,
                  animationDelay: `${(index * 0.09).toFixed(2)}s`,
                }}
              />
            ))}
            <span className={styles.fbSign}>WISHBOOTH</span>
          </div>
        </div>

        <div
          className={styles.fbStrip}
          data-phase={phase}
          data-dragging={dragging || undefined}
          style={stripStyle}
          onPointerDown={onStripPointerDown}
          onPointerMove={onStripPointerMove}
          onPointerUp={(event) => finishStrip(event, false)}
          onPointerCancel={(event) => finishStrip(event, true)}
          onLostPointerCapture={(event) => finishStrip(event, true)}
        >
          <div className={styles.fbStripHeader}>
            <i className={styles.fbStar} />
            <span>WISHBOOTH</span>
            <i className={styles.fbStar} />
          </div>
          {memories.map((memory, index) => (
            <figure key={`${memory.src}-${index}`} className={styles.fbFrame}>
              <img
                src={memory.src}
                alt=""
                draggable={false}
                onError={hideBrokenImage}
              />
              <figcaption>{memory.caption}</figcaption>
            </figure>
          ))}
          <div className={styles.fbStripFoot}>
            <span className={styles.fbFootRule} />
            {footer}
          </div>
        </div>
      </div>
    </div>
  );
}
