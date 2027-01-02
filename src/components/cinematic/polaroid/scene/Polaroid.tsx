"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ALBUM_PHOTOS } from "../../album/album-textures";
import {
  createPolaroidScene,
  DEVELOP_MS,
  EJECT_MS,
  type PolaroidHandle,
} from "./scene";
import styles from "./Polaroid.module.scss";
import { getCinematicCopy } from "../../copy";
import {
  formatCinematicTemplate,
  type CinematicPhoto,
  type PolaroidLabels,
} from "../../types";

type Phase = "idle" | "exposing" | "developing" | "ready" | "complete";
type EngineMode = "pending" | "webgl" | "fallback";
type StyleVars = CSSProperties & Record<`--${string}`, string | number>;

const PHOTO_COUNT = 3;
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";
const TAP_MOVE_PX = 8;
/** Swallows carried-over taps while the primary action changes after developing. */
const COMPLETION_GUARD_MS = 450;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/* ---------- prefers-reduced-motion as an external store ---------- */

function subscribeReducedMotion(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => undefined;
  }
  const mq = window.matchMedia(REDUCE_QUERY);
  if (typeof mq.addEventListener === "function") {
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }
  mq.addListener(onChange);
  return () => mq.removeListener(onChange);
}

function getReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(REDUCE_QUERY).matches;
}

function getServerReducedMotion(): boolean {
  return false;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    getServerReducedMotion,
  );
}

/* ---------- icons ---------- */

function ShutterIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
      <circle cx="10" cy="10" r="7.1" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="10" cy="10" r="3.4" fill="currentColor" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M9.4 2.6c.45 3 1.8 4.35 4.8 4.8-3 .45-4.35 1.8-4.8 4.8-.45-3-1.8-4.35-4.8-4.8 3-.45 4.35-1.8 4.8-4.8Z"
        fill="currentColor"
      />
      <path
        d="M14.6 11.4c.25 1.6.95 2.3 2.55 2.55-1.6.25-2.3.95-2.55 2.55-.25-1.6-.95-2.3-2.55-2.55 1.6-.25 2.3-.95 2.55-2.55Z"
        fill="currentColor"
        opacity="0.8"
      />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M12 20.2c-.3 0-.6-.1-.8-.3C7.5 16.7 3 13 3 8.7 3 6 5.1 3.9 7.7 3.9c1.6 0 3.2.8 4.3 2.2 1.1-1.4 2.7-2.2 4.3-2.2C18.9 3.9 21 6 21 8.7c0 4.3-4.5 8-8.2 11.2-.2.2-.5.3-.8.3Z" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M15.4 10H6.2M10.4 5.8 6.2 10l4.2 4.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg className={styles.icon} viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M4.4 7.4A6.2 6.2 0 1 1 4 12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M4 4.2v3.5h3.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------- no-WebGL fallback camera ---------- */

function FallbackCamera() {
  return (
    <svg viewBox="0 0 280 224" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="pbShell" x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor="#fff8ee" />
          <stop offset="0.55" stopColor="#f7e8d7" />
          <stop offset="1" stopColor="#ecd6c1" />
        </linearGradient>
        <linearGradient id="pbLip" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#f7e9d9" />
          <stop offset="1" stopColor="#e8cfba" />
        </linearGradient>
        <linearGradient id="pbBlush" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#f4bac4" />
          <stop offset="1" stopColor="#e797a6" />
        </linearGradient>
        <linearGradient id="pbCoral" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#f4a3af" />
          <stop offset="1" stopColor="#d87283" />
        </linearGradient>
        <linearGradient id="pbGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f0d29d" />
          <stop offset="1" stopColor="#c59f68" />
        </linearGradient>
        <radialGradient id="pbLens" cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#7c5468" />
          <stop offset="0.45" stopColor="#3a2130" />
          <stop offset="1" stopColor="#1c1018" />
        </radialGradient>
        <radialGradient id="pbFlash" cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#fffef9" />
          <stop offset="0.7" stopColor="#f9ead0" />
          <stop offset="1" stopColor="#e8cfa8" />
        </radialGradient>
      </defs>
      <rect x="24" y="146" width="232" height="60" rx="22" fill="url(#pbLip)" stroke="rgba(95,51,64,0.16)" strokeWidth="1.5" />
      <rect x="14" y="26" width="252" height="146" rx="34" fill="url(#pbShell)" stroke="rgba(95,51,64,0.16)" strokeWidth="1.5" />
      <rect x="38" y="42" width="204" height="112" rx="22" fill="url(#pbBlush)" />
      <g>
        <rect x="48" y="58" width="6.5" height="78" rx="3.2" fill="#d77f92" />
        <rect x="58" y="58" width="6.5" height="78" rx="3.2" fill="#e89a86" />
        <rect x="68" y="58" width="6.5" height="78" rx="3.2" fill="#e7c489" />
        <rect x="78" y="58" width="6.5" height="78" rx="3.2" fill="#a4bda0" />
      </g>
      <rect x="46" y="54" width="42" height="26" rx="8" fill="url(#pbGold)" />
      <rect x="50" y="58" width="34" height="18" rx="5.5" fill="#33202b" />
      <circle cx="232" cy="59" r="4.6" fill="#f0c27f" className={styles.fbStatusLight} />
      <rect x="176" y="52" width="54" height="28" rx="9" fill="url(#pbGold)" />
      <rect x="180" y="56" width="46" height="20" rx="6" fill="url(#pbFlash)" />
      <rect x="180" y="56" width="46" height="20" rx="6" fill="#fffdf4" className={styles.fbFlashRing} />
      <circle cx="120" cy="100" r="41" fill="#4d2a37" />
      <circle cx="120" cy="100" r="36" fill="url(#pbGold)" />
      <circle cx="120" cy="100" r="31" fill="#24141d" />
      <circle cx="120" cy="100" r="26.5" fill="url(#pbLens)" />
      <ellipse cx="110" cy="88" rx="9.5" ry="5" transform="rotate(-32 110 88)" fill="rgba(255,255,255,0.8)" />
      <circle cx="131" cy="111" r="3.6" fill="rgba(255,255,255,0.4)" />
      <g className={styles.fbShutter}>
        <circle cx="207" cy="112" r="19" fill="url(#pbGold)" />
        <circle cx="207" cy="112" r="14.5" fill="url(#pbCoral)" />
        <circle cx="207" cy="112" r="6.2" fill="none" stroke="rgba(255,246,236,0.7)" strokeWidth="1.8" />
      </g>
      <text
        x="120"
        y="150.5"
        textAnchor="middle"
        fontSize="8.2"
        fontWeight="600"
        letterSpacing="1.1"
        fill="rgba(106,58,71,0.78)"
        fontFamily='"Playfair Display", Georgia, serif'
      >
        wishbooth
      </text>
      <rect x="74" y="176" width="132" height="11" rx="5.5" fill="#2d1a22" />
    </svg>
  );
}

/* ---------- component ---------- */

interface FallbackDrag {
  id: number;
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  startT: number;
  moved: boolean;
  hit: number | null;
  lastDir: number;
  lastRevT: number;
}

export interface PolaroidProps {
  onRead?: () => void;
  onComplete?: () => void;
  completed?: boolean;
  photos?: readonly CinematicPhoto[];
  labels?: PolaroidLabels;
}

export default function Polaroid({
  onRead,
  onComplete,
  completed = false,
  photos = ALBUM_PHOTOS,
  labels = getCinematicCopy("en").polaroid,
}: PolaroidProps = {}) {
  const uid = useId();
  const reduced = usePrefersReducedMotion();
  const memories = useMemo(() => photos.slice(0, PHOTO_COUNT), [photos]);
  const initialCompletedRef = useRef(completed);

  const [mode, setMode] = useState<EngineMode>("pending");
  const [status, setStatus] = useState<Phase>(
    completed ? "complete" : "idle",
  );
  const [index, setIndex] = useState(completed ? PHOTO_COUNT - 1 : 0);
  const [developed, setDeveloped] = useState(completed ? PHOTO_COUNT : 0);
  const [inspected, setInspected] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState(0);

  const rootRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<PolaroidHandle | null>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const meterFillRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef(0);
  const actionGuardUntilRef = useRef(0);
  const notifiedRef = useRef(completed);

  const fbSceneRef = useRef<HTMLDivElement>(null);
  const fbDragRef = useRef<FallbackDrag | null>(null);

  const stateRef = useRef({ status, index, developed, inspected, reduced });
  const reducedRef = useRef(reduced);

  useEffect(() => {
    stateRef.current = { status, index, developed, inspected, reduced };
  }, [status, index, developed, inspected, reduced]);

  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  const updateMeter = useCallback((progress: number) => {
    if (meterFillRef.current) {
      meterFillRef.current.style.transform = `scaleX(${progress})`;
    }
    meterRef.current?.setAttribute(
      "aria-valuenow",
      String(Math.round(progress * 100)),
    );
  }, []);

  const finishDevelop = useCallback(
    (doneIndex: number) => {
      progressRef.current = 1;
      engineRef.current?.setDevelop(doneIndex, 1);
      updateMeter(1);
      rootRef.current?.style.setProperty("--dev", "1");
      const nextStatus: Phase =
        doneIndex + 1 >= PHOTO_COUNT ? "complete" : "ready";
      if (!stateRef.current.reduced) {
        actionGuardUntilRef.current = performance.now() + COMPLETION_GUARD_MS;
      }
      stateRef.current = {
        ...stateRef.current,
        developed: doneIndex + 1,
        status: nextStatus,
      };
      setDeveloped(doneIndex + 1);
      setStatus(nextStatus);
    },
    [updateMeter],
  );

  const addBoost = useCallback(
    (amount: number) => {
      const s = stateRef.current;
      if (s.status !== "developing") return;
      progressRef.current = Math.min(1, progressRef.current + amount);
      engineRef.current?.setDevelop(s.index, progressRef.current);
      engineRef.current?.pulseAgitate(s.index);
      updateMeter(progressRef.current);
      rootRef.current?.style.setProperty(
        "--dev",
        progressRef.current.toFixed(3),
      );
      if (progressRef.current >= 1) finishDevelop(s.index);
    },
    [finishDevelop, updateMeter],
  );

  const handleCanvasTap = useCallback(
    (hitIndex: number | null) => {
      const s = stateRef.current;
      if (s.status === "developing") {
        addBoost(hitIndex !== null && hitIndex === s.index ? 0.085 : 0.06);
        return;
      }
      if (s.inspected !== null) {
        engineRef.current?.setInspect(null);
        setInspected(null);
        return;
      }
      if (hitIndex !== null && hitIndex < s.developed) {
        engineRef.current?.setInspect(hitIndex);
        setInspected(hitIndex);
      }
    },
    [addBoost],
  );

  const callbacksRef = useRef({
    onTap: handleCanvasTap,
    onAgitate: addBoost,
  });

  useEffect(() => {
    callbacksRef.current = { onTap: handleCanvasTap, onAgitate: addBoost };
  }, [handleCanvasTap, addBoost]);

  useEffect(() => {
    if (status !== "complete" || notifiedRef.current) return;
    notifiedRef.current = true;
    onComplete?.();
  }, [status, onComplete]);

  /* ---------- engine mount ---------- */

  useEffect(() => {
    const host = canvasHostRef.current;
    const stage = stageRef.current;
    if (!host || !stage) return;
    let cancelled = false;
    let handle: PolaroidHandle | null = null;
    try {
      handle = createPolaroidScene(host, stage, {
        reduced: reducedRef.current,
        photos: memories,
        callbacks: {
          onTap: (i) => callbacksRef.current.onTap(i),
          onAgitate: (delta) => callbacksRef.current.onAgitate(delta),
          onContextLost: () => {
            if (cancelled) return;
            engineRef.current?.dispose();
            engineRef.current = null;
            setMode("fallback");
          },
        },
      });
    } catch {
      handle = null;
      host.replaceChildren();
    }
    if (!handle) {
      setMode("fallback");
      return;
    }
    engineRef.current = handle;
    if (initialCompletedRef.current) handle.showCompleted();
    setMode("webgl");
    return () => {
      cancelled = true;
      engineRef.current = null;
      handle?.dispose();
    };
  }, [memories]);

  /* ---------- reduced motion sync ---------- */

  useEffect(() => {
    engineRef.current?.setReducedMotion(reduced);
    if (!reduced) return;
    const s = stateRef.current;
    if (s.status === "exposing" || s.status === "developing") {
      finishDevelop(s.index);
    }
  }, [reduced, finishDevelop]);

  /* ---------- exposing → developing timer ---------- */

  useEffect(() => {
    if (status !== "exposing") return;
    const timer = window.setTimeout(() => {
      setStatus("developing");
    }, EJECT_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  /* ---------- development progress loop ---------- */

  useEffect(() => {
    if (status !== "developing") return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
      last = now;
      const next = Math.min(1, progressRef.current + (dt * 1000) / DEVELOP_MS);
      progressRef.current = next;
      if (next >= 1) {
        finishDevelop(index);
        return;
      }
      engineRef.current?.setDevelop(index, next);
      updateMeter(next);
      rootRef.current?.style.setProperty("--dev", next.toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [status, index, finishDevelop, updateMeter]);

  /* ---------- Escape closes inspect ---------- */

  useEffect(() => {
    if (inspected === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      engineRef.current?.setInspect(null);
      setInspected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspected]);

  /* ---------- actions ---------- */

  const takePhoto = useCallback(() => {
    const s = stateRef.current;
    if (s.inspected !== null) return;
    if (s.status !== "idle" && s.status !== "ready") return;
    const photoIndex = Math.min(s.developed, PHOTO_COUNT - 1);
    progressRef.current = 0;
    updateMeter(0);
    rootRef.current?.style.setProperty("--dev", "0");
    stateRef.current = {
      ...stateRef.current,
      index: photoIndex,
      status: s.reduced ? "ready" : "exposing",
    };
    setIndex(photoIndex);
    if (s.reduced) {
      const nextStatus: Phase =
        photoIndex + 1 >= PHOTO_COUNT ? "complete" : "ready";
      stateRef.current = {
        ...stateRef.current,
        developed: photoIndex + 1,
        status: nextStatus,
      };
      engineRef.current?.takePhoto(photoIndex);
      engineRef.current?.setDevelop(photoIndex, 1);
      progressRef.current = 1;
      rootRef.current?.style.setProperty("--dev", "1");
      setDeveloped(photoIndex + 1);
      setStatus(nextStatus);
      return;
    }
    setFlashKey((key) => key + 1);
    setStatus("exposing");
    engineRef.current?.takePhoto(photoIndex);
  }, [updateMeter]);

  const replay = useCallback(() => {
    notifiedRef.current = false;
    engineRef.current?.replay();
    progressRef.current = 0;
    updateMeter(0);
    rootRef.current?.style.setProperty("--dev", "1");
    stateRef.current = {
      ...stateRef.current,
      status: "idle",
      inspected: null,
      developed: 0,
      index: 0,
    };
    setInspected(null);
    setDeveloped(0);
    setIndex(0);
    setStatus("idle");
    requestAnimationFrame(() => {
      primaryRef.current?.focus({ preventScroll: true });
    });
  }, [updateMeter]);

  const onReplayClick = useCallback(() => {
    if (performance.now() < actionGuardUntilRef.current) return;
    replay();
  }, [replay]);

  const onPrimaryClick = useCallback(() => {
    const s = stateRef.current;
    if (s.inspected !== null) {
      engineRef.current?.setInspect(null);
      setInspected(null);
      return;
    }
    // The button label changes from "Help it develop" to the next action on
    // completion; ignore taps that carried over from the old action.
    if (performance.now() < actionGuardUntilRef.current) return;
    if (s.status === "idle" || s.status === "ready") {
      takePhoto();
    } else if (s.status === "developing") {
      addBoost(0.07);
    } else if (s.status === "complete") {
      onRead?.();
    }
  }, [addBoost, onRead, takePhoto]);

  /* ---------- fallback pointer interaction ---------- */

  function resetFbTilt(): void {
    const sceneEl = fbSceneRef.current;
    if (!sceneEl) return;
    sceneEl.style.transition = "";
    sceneEl.style.setProperty("--tilt-x", "0deg");
    sceneEl.style.setProperty("--tilt-y", "0deg");
  }

  function onFbPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (fbDragRef.current) return;
    const target = event.target as HTMLElement | null;
    const printEl = target?.closest<HTMLElement>("[data-print-index]") ?? null;
    const parsed = printEl
      ? Number.parseInt(printEl.dataset.printIndex ?? "", 10)
      : NaN;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic pointers may not support capture.
    }
    fbDragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      startT: performance.now(),
      moved: false,
      hit: Number.isFinite(parsed) ? parsed : null,
      lastDir: 0,
      lastRevT: 0,
    };
  }

  function onFbPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const d = fbDragRef.current;
    if (!d || d.id !== event.pointerId) return;
    const totalX = event.clientX - d.x;
    const totalY = event.clientY - d.y;
    if (Math.hypot(totalX, totalY) > TAP_MOVE_PX) d.moved = true;
    if (d.moved) {
      const rect = event.currentTarget.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      const sceneEl = fbSceneRef.current;
      if (sceneEl) {
        sceneEl.style.transition = "none";
        sceneEl.style.setProperty(
          "--tilt-x",
          `${(clamp(totalX / (width * 0.78), -1, 1) * 4.2).toFixed(2)}deg`,
        );
        sceneEl.style.setProperty(
          "--tilt-y",
          `${(clamp(totalY / (height * 0.95), -1, 1) * -2.6).toFixed(2)}deg`,
        );
      }
      if (stateRef.current.status === "developing") {
        const dx = event.clientX - d.lastX;
        const dist = Math.hypot(dx, event.clientY - d.lastY);
        let delta = dist * 0.00075;
        const now = performance.now();
        if (Math.abs(dx) > 4) {
          const dir = Math.sign(dx);
          if (d.lastDir !== 0 && dir !== d.lastDir && now - d.lastRevT < 230) {
            delta += 0.045;
          }
          if (dir !== d.lastDir) {
            d.lastDir = dir;
            d.lastRevT = now;
          }
        }
        if (delta > 0) addBoost(Math.min(0.09, delta));
      }
    }
    d.lastX = event.clientX;
    d.lastY = event.clientY;
  }

  function finishFbDrag(
    event: ReactPointerEvent<HTMLDivElement>,
    allowTap: boolean,
  ) {
    const d = fbDragRef.current;
    if (!d || d.id !== event.pointerId) return;
    fbDragRef.current = null;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release failure.
    }
    resetFbTilt();
    if (allowTap && !d.moved && performance.now() - d.startT < 700) {
      handleCanvasTap(d.hit);
    }
  }

  /* ---------- copy ---------- */

  let statusText: string;
  let hintText: string;
  if (inspected !== null) {
    statusText = formatCinematicTemplate(labels.statusInspect, {
      n: inspected + 1,
      caption: memories[inspected]?.caption ?? "",
    });
    hintText = labels.hintInspect;
  } else if (status === "idle") {
    statusText = labels.statusIdle;
    hintText = labels.hintIdle;
  } else if (status === "exposing") {
    statusText = formatCinematicTemplate(labels.statusExposing, {
      n: index + 1,
      total: PHOTO_COUNT,
    });
    hintText = labels.hintExposing;
  } else if (status === "developing") {
    statusText = formatCinematicTemplate(labels.statusDeveloping, {
      n: index + 1,
      total: PHOTO_COUNT,
    });
    hintText = labels.hintDeveloping;
  } else if (status === "ready") {
    statusText = formatCinematicTemplate(labels.statusReady, {
      n: developed,
      total: PHOTO_COUNT,
    });
    hintText = labels.hintReady;
  } else {
    statusText = labels.statusComplete;
    hintText = labels.hintComplete;
  }

  let primaryLabel: string;
  if (inspected !== null) {
    primaryLabel = labels.backToPhotos;
  } else if (status === "idle") {
    primaryLabel = formatCinematicTemplate(labels.takePhoto, {
      n: 1,
      total: PHOTO_COUNT,
    });
  } else if (status === "exposing") {
    primaryLabel = labels.takingPhoto;
  } else if (status === "developing") {
    primaryLabel = labels.helpDevelop;
  } else if (status === "ready") {
    primaryLabel = formatCinematicTemplate(labels.takePhoto, {
      n: Math.min(developed + 1, PHOTO_COUNT),
      total: PHOTO_COUNT,
    });
  } else {
    primaryLabel = labels.read;
  }

  const primaryIcon =
    inspected !== null ? (
      <BackIcon />
    ) : status === "developing" ? (
      <SparkIcon />
    ) : status === "complete" ? (
      <HeartIcon />
    ) : (
      <ShutterIcon />
    );

  /* ---------- fallback prints ---------- */

  const fbPrints = memories.map((photo, i) => {
    const active =
      i === index && (status === "exposing" || status === "developing");
    const collected = i < developed;
    if (!active && !collected) return null;
    const isInspected = inspected === i;
    const style: StyleVars = active ? {} : { "--dev": 1 };
    return (
      <figure
        key={i}
        data-print-index={i}
        data-print={i}
        className={[
          styles.fbPrint,
          active ? styles.isActive : "",
          isInspected ? styles.isInspected : "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={style}
      >
        <div className={styles.fbPhoto}>
          <img src={photo.src} alt="" draggable={false} />
          <span className={styles.fbChem} aria-hidden="true" />
        </div>
        <figcaption className={styles.fbCaption}>
          <span className={styles.fbCaptionText}>{photo.caption}</span>
          {photo.note ? (
            <span className={styles.fbNote}>{photo.note}</span>
          ) : null}
        </figcaption>
      </figure>
    );
  });

  const flash =
    flashKey > 0 && !reduced ? (
      <span key={flashKey} className={styles.flash} aria-hidden="true" />
    ) : null;

  return (
    <section
      ref={rootRef}
      className={styles.polaroid}
      data-engine={mode}
      data-status={status}
      aria-label={labels.aria}
      aria-describedby={`${uid}-instructions`}
    >
      <div className={styles.wall} aria-hidden="true" />
      {mode !== "fallback" && (
        <div
          ref={canvasHostRef}
          className={styles.canvasLayer}
          aria-hidden="true"
        />
      )}

      <div className={styles.safe}>
        <div className={styles.layout}>
          {mode !== "fallback" ? (
            <div ref={stageRef} className={styles.stage} aria-hidden="true">
              {flash}
            </div>
          ) : (
            <div
              className={`${styles.stage} ${styles.stageFallback}`}
              data-status={status}
              data-inspected={inspected !== null ? "true" : "false"}
              onPointerDown={onFbPointerDown}
              onPointerMove={onFbPointerMove}
              onPointerUp={(event) => finishFbDrag(event, true)}
              onPointerCancel={(event) => finishFbDrag(event, false)}
              onLostPointerCapture={(event) => finishFbDrag(event, false)}
              aria-hidden="true"
            >
              <div ref={fbSceneRef} className={styles.fbScene}>
                <div className={styles.fbGlow} />
                <span className={styles.fbCameraShadow} />
                <div
                  className={`${styles.fbCamera}${
                    status === "exposing" ? ` ${styles.isExposing}` : ""
                  }`}
                >
                  <FallbackCamera />
                </div>
                {fbPrints}
              </div>
              {flash}
            </div>
          )}

          <div
            className={styles.controls}
            role="group"
            aria-label={labels.controls}
          >
            <div className={styles.copy}>
              <p
                className={styles.status}
                id={`${uid}-status`}
                role="status"
                aria-live="polite"
                aria-atomic="true"
              >
                {statusText}
              </p>
              <p className={styles.hint} id={`${uid}-hint`}>
                {hintText}
              </p>
            </div>

            {(status === "exposing" || status === "developing") && (
              <div
                ref={meterRef}
                className={styles.meter}
                role="progressbar"
                aria-label={labels.progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={0}
              >
                <span ref={meterFillRef} className={styles.meterFill} />
              </div>
            )}

            <div className={styles.actions}>
              <button
                ref={primaryRef}
                type="button"
                className={`${styles.button} ${styles.primary}`}
                aria-disabled={status === "exposing"}
                aria-describedby={`${uid}-hint`}
                onClick={onPrimaryClick}
              >
                {primaryIcon}
                <span>{primaryLabel}</span>
              </button>
              {status === "complete" && inspected === null && (
                <button
                  type="button"
                  className={`${styles.button} ${styles.secondary}`}
                  onClick={onReplayClick}
                >
                  <ReplayIcon />
                  <span>{labels.replay}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <h2 className={styles.srOnly}>{labels.title}</h2>
      <p id={`${uid}-instructions`} className={styles.srOnly}>
        {labels.instructions}
      </p>
      <ul className={styles.srOnly} aria-label={labels.photos}>
        {memories.map((photo, i) => (
          <li key={`${photo.src}-${i}`}>
            {formatCinematicTemplate(labels.photoLine, {
              n: i + 1,
              caption: photo.caption || photo.alt,
            })}
          </li>
        ))}
      </ul>
    </section>
  );
}
