"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MEMORIES } from "./vintage-art";
import {
  COUNT_STEP_MS,
  FEED_MS,
  SMILE_MS,
  createVintageScene,
  type VintageCount,
  type VintageHandle,
  type VintagePhase,
} from "./vintage-engine";
import VintageFallback from "./VintageFallback";
import styles from "./Vintage.module.scss";
import { getCinematicCopy } from "../../copy";
import { formatCinematicTemplate, type CinematicPhoto, type VintageLabels } from "../../types";

export interface VintageProps {
  onRead?: () => void;
  onComplete?: () => void;
  completed?: boolean;
  photos?: readonly CinematicPhoto[];
  labels?: VintageLabels;
}

function haptic(ms: number): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(ms);
    }
  } catch {
    /* Haptics are optional. */
  }
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(query.matches);
    apply();
    query.addEventListener?.("change", apply);
    return () => query.removeEventListener?.("change", apply);
  }, []);
  return reduced;
}

function getHint(
  phase: VintagePhase,
  count: VintageCount,
  labels: VintageLabels,
): string {
  if (phase === "idle") return labels.hintIdle;
  if (phase === "counting") {
    return count === "smile" ? labels.hintSmile : labels.hintCounting;
  }
  if (phase === "feeding") return labels.hintFeeding;
  if (phase === "pull") return labels.hintPull;
  return labels.hintDone;
}

function getScreenReaderStatus(
  phase: VintagePhase,
  count: VintageCount,
  labels: VintageLabels,
): string {
  if (phase === "idle") return labels.statusIdle;
  if (phase === "counting") {
    return count === "smile"
      ? labels.statusSmile
      : `${labels.statusCounting}${count ? ` ${count}` : ""}`;
  }
  if (phase === "feeding") return labels.statusFeeding;
  if (phase === "pull") return labels.statusPull;
  return labels.statusDone;
}

export default function Vintage({
  onRead,
  onComplete,
  completed = false,
  photos = MEMORIES,
  labels = getCinematicCopy("en").vintage,
}: VintageProps = {}) {
  const memories = useMemo(
    () => (photos.length > 0 ? photos : MEMORIES),
    [photos],
  );
  const [phase, setPhase] = useState<VintagePhase>(
    completed ? "done" : "idle",
  );
  const [count, setCount] = useState<VintageCount>(null);
  const [flashKey, setFlashKey] = useState(0);
  const [fallback, setFallback] = useState(false);
  const [booted, setBooted] = useState(false);
  const [viewIndex, setViewIndex] = useState(0);
  const [stripRun, setStripRun] = useState(0);
  const notifiedRef = useRef(completed);
  const reduce = usePrefersReducedMotion();

  const mountRef = useRef<HTMLDivElement>(null);
  const safeRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<VintageHandle | null>(null);
  const phaseRef = useRef<VintagePhase>("idle");
  const reduceRef = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    reduceRef.current = reduce;
  }, [reduce]);

  const startBooth = useCallback(() => {
    if (phaseRef.current !== "idle") return;
    haptic(8);
    setViewIndex(0);
    setStripRun((run) => run + 1);
    if (reduceRef.current) {
      setCount(null);
      setPhase("pull");
      return;
    }
    setCount("3");
    setPhase("counting");
  }, []);

  const startRef = useRef(startBooth);
  useEffect(() => {
    startRef.current = startBooth;
  }, [startBooth]);

  const handleCollected = useCallback(() => {
    if (phaseRef.current !== "pull") return;
    setPhase("done");
  }, []);

  function collectStrip() {
    if (phaseRef.current !== "pull") return;
    haptic(12);
    setPhase("done");
  }

  function replay() {
    if (phaseRef.current !== "done") return;
    haptic(6);
    notifiedRef.current = false;
    setViewIndex(0);
    setCount(null);
    setPhase("idle");
  }

  function readLetter() {
    if (phaseRef.current !== "done") return;
    onRead?.();
  }

  useEffect(() => {
    if (phase !== "done" || notifiedRef.current) return;
    notifiedRef.current = true;
    onComplete?.();
  }, [phase, onComplete]);

  // Create the WebGL booth once on mount; fall back to DOM on failure.
  useEffect(() => {
    const mount = mountRef.current;
    const safe = safeRef.current;
    if (!mount || !safe) return;
    const initialReduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let handle: VintageHandle | null = null;
    try {
      handle = createVintageScene(
        mount,
        safe,
        initialReduce,
        {
          onStartRequest: () => startRef.current(),
          onCollected: () => {
            setPhase("done");
          },
          onFailure: () => {
            engineRef.current?.destroy();
            engineRef.current = null;
            setFallback(true);
          },
        },
        { photos: memories, stripFooter: labels.stripFooter, smileLabel: labels.smile },
      );
    } catch {
      handle = null;
    }
    if (!handle) {
      mount.replaceChildren();
      setFallback(true);
      setBooted(true);
      return;
    }
    engineRef.current = handle;
    setBooted(true);
    return () => {
      engineRef.current = null;
      handle.destroy();
    };
  }, [memories, labels.smile, labels.stripFooter]);

  useEffect(() => {
    engineRef.current?.setPhase(phase);
  }, [phase]);

  useEffect(() => {
    engineRef.current?.setCount(count);
  }, [count]);

  // Countdown: 3 → 2 → 1 → Smile! → gentle flash → feed.
  useEffect(() => {
    if (phase !== "counting") return;
    const timers: number[] = [];
    timers.push(window.setTimeout(() => setCount("2"), COUNT_STEP_MS));
    timers.push(window.setTimeout(() => setCount("1"), COUNT_STEP_MS * 2));
    timers.push(
      window.setTimeout(() => {
        setCount("smile");
        setFlashKey((key) => key + 1);
      }, COUNT_STEP_MS * 3),
    );
    timers.push(
      window.setTimeout(
        () => {
          setCount(null);
          setPhase("feeding");
        },
        COUNT_STEP_MS * 3 + SMILE_MS,
      ),
    );
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [phase]);

  // Feeding: hand over to the "pull" phase once the strip has emerged.
  useEffect(() => {
    if (phase !== "feeding") return;
    const timer = window.setTimeout(
      () => setPhase("pull"),
      reduce ? 0 : FEED_MS,
    );
    return () => window.clearTimeout(timer);
  }, [phase, reduce]);

  // Fallback viewfinder ambient cycling while idle.
  useEffect(() => {
    if (!fallback || phase !== "idle" || reduce) return;
    const interval = window.setInterval(
      () => setViewIndex((index) => (index + 1) % memories.length),
      2600,
    );
    return () => window.clearInterval(interval);
  }, [fallback, phase, reduce, memories.length]);

  const busy = phase === "counting" || phase === "feeding";
  const hint = getHint(phase, count, labels);
  const srStatus = getScreenReaderStatus(phase, count, labels);
  const primaryLabel =
    phase === "idle"
      ? labels.start
      : busy
        ? labels.busy
        : phase === "pull"
          ? labels.pull
          : labels.read;

  const fallbackView =
    phase === "counting"
      ? count === "3"
        ? 0
        : count === "2"
          ? 1
          : 2
      : phase === "idle"
        ? viewIndex
        : 2;

  function onPrimary() {
    if (phase === "idle") startBooth();
    else if (phase === "pull") collectStrip();
    else if (phase === "done") readLetter();
  }

  return (
    <section
      className={styles.vintage}
      data-phase={phase}
      aria-label={labels.aria}
    >
      <h2 className={styles.srOnly}>{labels.title}</h2>
      <div ref={mountRef} className={styles.canvasMount} aria-hidden="true" />
      <div className={styles.vignette} aria-hidden="true" />

      {fallback && (
        <VintageFallback
          key={stripRun}
          phase={phase}
          count={count}
          viewIndex={fallbackView}
          onCollected={handleCollected}
          photos={memories}
          footer={labels.stripFooter}
          smileLabel={labels.smile}
        />
      )}

      <div ref={safeRef} className={styles.stageSafe} aria-hidden="true" />

      {!booted && (
        <p className={styles.boot} role="status">
          {labels.warming}
        </p>
      )}

      {flashKey > 0 && !reduce && (
        <span key={flashKey} className={styles.flash} aria-hidden="true" />
      )}

      <div className={styles.dock}>
        <p className={styles.hint} aria-hidden="true">
          {hint}
        </p>
        <div
          className={styles.controls}
          role="group"
          aria-label={labels.controls}
        >
          {phase === "done" && (
            <button
              type="button"
              className={styles.secondary}
              onClick={replay}
            >
              {labels.replay}
            </button>
          )}
          <button
            type="button"
            className={styles.primary}
            aria-disabled={busy || undefined}
            onClick={onPrimary}
          >
            {primaryLabel}
          </button>
        </div>
      </div>

      <p className={styles.srOnly} role="status" aria-live="polite">
        {srStatus}
      </p>
      <ul className={styles.srOnly} aria-label={labels.memories}>
        {memories.map((memory, index) => (
          <li key={`${memory.src}-${index}`}>
            {formatCinematicTemplate(labels.photoLine, {
              n: index + 1,
              caption: memory.caption || memory.alt,
            })}
          </li>
        ))}
      </ul>
    </section>
  );
}
