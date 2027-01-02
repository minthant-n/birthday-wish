"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { HEART_TIMING, buildInkSchedule } from "./ink";
import {
  createLetterScene,
  createPaperGrainDataUrl,
  probeWebGL,
  type LetterSceneHandle,
  type SceneLayout,
} from "./letter-scene";
import {
  LANGUAGE_OPTIONS,
  LETTER_SAMPLES,
  type LetterBlock,
  type LetterLocale,
  type LetterSample,
} from "./samples";
import { getCinematicCopy } from "../copy";
import type { LetterLabels } from "../types";
import "./Letter.scss";

type StyleWithVars = CSSProperties & Record<`--${string}`, string | number>;

type Engine = "pending" | "webgl" | "fallback";

interface LetterLayout {
  containerW: number;
  containerH: number;
  width: number;
  height: number;
  left: number;
  top: number;
  padX: number;
  padTop: number;
  padBottom: number;
}

const SHEET_ASPECT = 5 / 7;
const MAX_SHEET_W = 540;
const MAX_SHEET_H = 760;
const FALLBACK_UNFOLD_MS = 2520;
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

const HEART_STROKE_PATH =
  "M 64 82 C 51 71 25 54 20 37 C 16 21 31 10 46 15 C 54 17 60 24 64 33 C 68 25 74 15 84 12 C 98 8 111 18 107 35 C 102 54 77 71 64 82";
const HEART_FILL_PATH = `${HEART_STROKE_PATH} Z`;
const HEART_FLOURISH_PATH =
  "M 30 91 C 46 85 72 85 90 89 C 96 90 100 89 105 86";
const HEART_SPARK_PATH =
  "M 118 20 C 118.8 24.6 120.4 26.2 125 27 C 120.4 27.8 118.8 29.4 118 34 C 117.2 29.4 115.6 27.8 111 27 C 115.6 26.2 117.2 24.6 118 20 Z";

function computeLayout(containerW: number, containerH: number): LetterLayout {
  const safeW = Math.max(1, containerW);
  const safeH = Math.max(1, containerH);

  const insetBase = Math.max(0, Math.min(72, safeH * 0.085));
  const insetTop = Math.min(safeH * 0.32, Math.max(52, insetBase));
  const insetBottom = Math.min(safeH * 0.32, Math.max(56, insetBase));

  const availH = Math.max(80, safeH - insetTop - insetBottom);
  const availW = Math.max(80, safeW - Math.max(32, safeW * 0.12));

  let sheetH = Math.min(availH * 0.95, MAX_SHEET_H);
  let sheetW = sheetH * SHEET_ASPECT;
  const capW = Math.min(availW, MAX_SHEET_W);
  if (sheetW > capW) {
    sheetW = capW;
    sheetH = sheetW / SHEET_ASPECT;
  }

  const left = (safeW - sheetW) / 2;
  const top = insetTop + (availH - sheetH) / 2;
  const padX = Math.max(20, Math.min(46, sheetW * 0.095));
  const padTop = Math.max(16, Math.min(40, sheetH * 0.052));
  const padBottom = Math.max(12, Math.min(28, sheetH * 0.036));

  return {
    containerW: safeW,
    containerH: safeH,
    width: sheetW,
    height: sheetH,
    left,
    top,
    padX,
    padTop,
    padBottom,
  };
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

function SkipIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d="M3.5 4.2v7.6M6.8 4.4 12 8l-5.2 3.6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d="M12.6 6.6A5 5 0 1 0 13 9.8M12.8 3.4v3.4H9.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d="M4 6.2 8 10.2l4-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Ornament() {
  return (
    <svg viewBox="0 0 96 16" aria-hidden="true" focusable="false">
      <path
        d="M2 8C17 8 25 3.5 39 6.5c4 .9 7 1.5 9 1.5s5-.6 9-1.5c14-3 22 1.5 37 1.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path d="M48 3.2 52 8l-4 4.8L44 8z" fill="currentColor" opacity="0.72" />
      <circle cx="27" cy="8" r="1.2" fill="currentColor" opacity="0.7" />
      <circle cx="69" cy="8" r="1.2" fill="currentColor" opacity="0.7" />
    </svg>
  );
}

function SealEmblem() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 3.5 15.2 9.1 21.5 12l-6.3 2.9L12 20.5 8.8 14.9 2.5 12l6.3-2.9z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.8" fill="currentColor" />
    </svg>
  );
}

export interface LetterProps {
  locale?: LetterLocale;
  blocks?: LetterBlock[];
  labels?: LetterLabels;
  showLanguageToggle?: boolean;
  onComplete?: () => void;
  onBack?: () => void;
  onContinue?: () => void;
}

export default function Letter({
  locale,
  blocks,
  labels,
  showLanguageToggle,
  onComplete,
  onBack,
  onContinue,
}: LetterProps = {}) {
  const sampleMode = blocks === undefined;
  const [chosenLocale, setChosenLocale] = useState<LetterLocale>(
    locale ?? "en",
  );
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [engine, setEngine] = useState<Engine>("pending");
  const [skipped, setSkipped] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [complete, setComplete] = useState(false);
  const [playCount, setPlayCount] = useState(0);
  const [fallbackNonce, setFallbackNonce] = useState(0);
  const [scrollState, setScrollState] = useState({ up: false, down: false });

  const reduced = usePrefersReducedMotion();
  const effectiveSkipped = skipped || reduced;
  const isRevealed = revealed || reduced;
  const isComplete = complete || skipped || reduced;
  const displayEngine: Engine =
    engine === "webgl" ? "webgl" : reduced ? "fallback" : engine;

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<LetterSceneHandle | null>(null);

  const activeLocale = sampleMode ? chosenLocale : (locale ?? "en");
  const letterCopy = useMemo<LetterSample>(() => {
    if (sampleMode) return LETTER_SAMPLES[chosenLocale];
    const fallback = getCinematicCopy(activeLocale).letter;
    return {
      lang: activeLocale,
      ...(labels ?? fallback),
      blocks: blocks ?? [],
    };
  }, [sampleMode, chosenLocale, activeLocale, labels, blocks]);
  const showLocales = showLanguageToggle ?? sampleMode;

  const layout = useMemo(
    () => (size.w > 0 && size.h > 0 ? computeLayout(size.w, size.h) : null),
    [size],
  );

  const schedule = useMemo(
    () => buildInkSchedule(letterCopy.blocks, letterCopy.lang),
    [letterCopy],
  );

  const notifiedCompleteRef = useRef(false);
  useEffect(() => {
    if (!isComplete) {
      notifiedCompleteRef.current = false;
      return;
    }
    if (notifiedCompleteRef.current) return;
    notifiedCompleteRef.current = true;
    onComplete?.();
  }, [isComplete, onComplete]);

  /* ---------- mount: sizing, engine selection ---------- */

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let disposed = false;
    let sizeRaf = 0;

    const applyGrain = () => {
      const grain = createPaperGrainDataUrl();
      if (grain) root.style.setProperty("--letter-grain", `url("${grain}")`);
    };

    const startFallback = () => {
      setEngine("fallback");
      applyGrain();
    };

    const startWebGL = (rect: DOMRect) => {
      const stage = stageRef.current;
      if (!stage) {
        startFallback();
        return;
      }
      try {
        const initial = computeLayout(rect.width, rect.height);
        const sceneLayout: SceneLayout = {
          viewportW: initial.containerW,
          viewportH: initial.containerH,
          sheetLeft: initial.left,
          sheetTop: initial.top,
          sheetW: initial.width,
          sheetH: initial.height,
        };
        const controller = createLetterScene(stage, sceneLayout, {
          onUnfolded: () => {
            if (!disposed) setRevealed(true);
          },
          onContextLost: () => {
            if (disposed) return;
            controllerRef.current?.dispose();
            controllerRef.current = null;
            applyGrain();
            setEngine("fallback");
            setRevealed(true);
          },
        });
        controllerRef.current = controller;
        setEngine("webgl");
      } catch {
        controllerRef.current?.dispose();
        controllerRef.current = null;
        startFallback();
      }
    };

    const measure = () => {
      const rect = root.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      setSize((prev) =>
        Math.abs(prev.w - rect.width) < 0.5 &&
        Math.abs(prev.h - rect.height) < 0.5
          ? prev
          : { w: rect.width, h: rect.height },
      );
    };
    measure();

    const resizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(sizeRaf);
      sizeRaf = requestAnimationFrame(measure);
    });
    resizeObserver.observe(root);

    const reducedAtMount =
      typeof window.matchMedia === "function" &&
      window.matchMedia(REDUCE_QUERY).matches;
    const rect = root.getBoundingClientRect();

    if (reducedAtMount) {
      // Reduced motion skips WebGL entirely; the HTML paper is the final state.
      startFallback();
    } else if (
      rect.width <= 0 ||
      rect.height <= 0 ||
      !probeWebGL() ||
      !stageRef.current
    ) {
      startFallback();
    } else {
      startWebGL(rect);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(sizeRaf);
      resizeObserver.disconnect();
      controllerRef.current?.dispose();
      controllerRef.current = null;
      root.style.removeProperty("--letter-grain");
    };
  }, []);

  /* ---------- drive the WebGL timeline: play, replay, or jump to final ---------- */

  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (reduced) {
      controller.finish();
      return;
    }
    if (!revealed) {
      controller.replay();
    }
  }, [reduced, engine, revealed]);

  /* ---------- keep the WebGL paper aligned with the HTML sheet rect ---------- */

  useEffect(() => {
    if (!layout) return;
    controllerRef.current?.setLayout({
      viewportW: layout.containerW,
      viewportH: layout.containerH,
      sheetLeft: layout.left,
      sheetTop: layout.top,
      sheetW: layout.width,
      sheetH: layout.height,
    });
  }, [layout]);

  /* ---------- fallback (no WebGL) unfold timeline ---------- */

  useEffect(() => {
    if (engine !== "fallback" || reduced || skipped || isRevealed) return;
    const timer = window.setTimeout(() => {
      setRevealed(true);
    }, FALLBACK_UNFOLD_MS);
    return () => window.clearTimeout(timer);
  }, [engine, reduced, skipped, isRevealed]);

  /* ---------- writing completion timer ---------- */

  useEffect(() => {
    if (!isRevealed || skipped || reduced) return;
    const timer = window.setTimeout(() => {
      setComplete(true);
    }, schedule.completeMs);
    return () => window.clearTimeout(timer);
  }, [isRevealed, skipped, reduced, schedule]);

  /* ---------- scrollable letter body measurements ---------- */

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      setScrollState((prev) =>
        prev.up || prev.down ? { up: false, down: false } : prev,
      );
      return;
    }
    const up = el.scrollTop > 4;
    const down = el.scrollTop + el.clientHeight < el.scrollHeight - 6;
    setScrollState((prev) =>
      prev.up === up && prev.down === down ? prev : { up, down },
    );
  }, []);

  useEffect(() => {
    if (!isRevealed) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = 0;
  }, [isRevealed, activeLocale, playCount]);

  useEffect(() => {
    if (!isRevealed) {
      updateScrollState();
      return;
    }
    const el = scrollRef.current;
    if (!el) return;

    let cancelled = false;
    const measure = () => {
      if (!cancelled) updateScrollState();
    };

    updateScrollState();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    const timer = window.setTimeout(measure, 120);
    document.fonts?.ready
      .then(() => {
        if (!cancelled) updateScrollState();
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [isRevealed, activeLocale, playCount, layout, updateScrollState]);

  /* ---------- controls ---------- */

  const handleLocale = (next: LetterLocale) => {
    if (!sampleMode || next === activeLocale) return;
    setChosenLocale(next);
    if (isRevealed && !skipped && !reduced) {
      setComplete(false);
    }
  };

  const handleSkip = () => {
    setSkipped(true);
    setComplete(true);
    setRevealed(true);
    controllerRef.current?.finish();
  };

  const handleReplay = () => {
    if (reduced) return;
    setSkipped(false);
    setComplete(false);
    setRevealed(false);
    setPlayCount((count) => count + 1);
    setFallbackNonce((nonce) => nonce + 1);
  };

  const handleScrollHint = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({
      top: Math.max(120, el.clientHeight * 0.7),
      behavior: reduced ? "auto" : "smooth",
    });
  };

  /* ---------- styles ---------- */

  const rootStyle: StyleWithVars = layout
    ? {
        "--sheet-w": `${layout.width}px`,
        "--sheet-h": `${layout.height}px`,
        "--sheet-pad-x": `${layout.padX}px`,
        "--sheet-pad-top": `${layout.padTop}px`,
        "--sheet-pad-bottom": `${layout.padBottom}px`,
      }
    : {};

  const boxStyle: CSSProperties | undefined = layout
    ? {
        left: layout.left,
        top: layout.top,
        width: layout.width,
        height: layout.height,
      }
    : undefined;

  const sheetStyle: StyleWithVars | undefined = layout
    ? {
        ...boxStyle,
        "--heart-delay": `${schedule.heartDelayMs}ms`,
        "--heart-fill-delay": `${schedule.fillDelayMs}ms`,
        "--heart-flourish-delay": `${schedule.flourishDelayMs}ms`,
        "--heart-spark-delay": `${schedule.sparkDelayMs}ms`,
        "--heart-draw-ms": `${HEART_TIMING.drawMs}ms`,
        "--heart-fill-ms": `${HEART_TIMING.fillMs}ms`,
        "--heart-flourish-ms": `${HEART_TIMING.flourishMs}ms`,
        "--heart-spark-ms": `${HEART_TIMING.sparkMs}ms`,
      }
    : undefined;

  /* ---------- render ---------- */

  return (
    <div
      ref={rootRef}
      className={[
        "letter-scene",
        `letter-scene--${activeLocale}`,
        `letter-scene--${displayEngine}`,
        isRevealed ? "is-revealed" : "",
        effectiveSkipped ? "is-skipped" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={rootStyle}
      data-engine={displayEngine}
    >
      <div className="letter-scene__backdrop" aria-hidden="true">
        <span className="letter-scene__glow" />
        <div className="letter-scene__window">
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>

      <div ref={stageRef} className="letter-scene__stage" aria-hidden="true" />

      {engine === "fallback" && !reduced && boxStyle && (
        <div
          key={fallbackNonce}
          className="letter-fallback is-unfolding"
          style={boxStyle}
          aria-hidden="true"
        >
          <div className="letter-fallback__stage">
            <div className="letter-fallback__panel letter-fallback__panel--mid" />
            <div className="letter-fallback__panel letter-fallback__panel--top">
              <span className="letter-fallback__face letter-fallback__face--front" />
              <span className="letter-fallback__face letter-fallback__face--back">
                <span className="letter-fallback__seal">
                  <SealEmblem />
                </span>
              </span>
            </div>
            <div className="letter-fallback__panel letter-fallback__panel--bottom">
              <span className="letter-fallback__face letter-fallback__face--front" />
              <span className="letter-fallback__face letter-fallback__face--back" />
            </div>
          </div>
        </div>
      )}

      <div className="letter-scene__light" aria-hidden="true" />

      <div className="letter-scene__controls">
        <div className="letter-scene__top">
          {showLocales && (
            <div
              className="letter-lang"
              role="group"
              aria-label={letterCopy.languageGroup}
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <button
                  key={option.code}
                  type="button"
                  lang={option.code}
                  className="letter-lang__btn"
                  aria-pressed={activeLocale === option.code}
                  onClick={() => handleLocale(option.code)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {(!reduced && engine !== "pending") || onBack || onContinue ? (
          <div className="letter-scene__bottom">
            {onBack && (
              <button type="button" className="letter-btn" onClick={onBack}>
                <span>{letterCopy.back}</span>
              </button>
            )}
            {!reduced && engine !== "pending" && (
              isComplete ? (
                <button type="button" className="letter-btn" onClick={handleReplay}>
                  <ReplayIcon />
                  <span>{letterCopy.replay}</span>
                </button>
              ) : (
                <button type="button" className="letter-btn" onClick={handleSkip}>
                  <SkipIcon />
                  <span>{letterCopy.skip}</span>
                </button>
              )
            )}
            {isComplete && onContinue && (
              <button
                type="button"
                className="letter-btn letter-btn--primary"
                onClick={onContinue}
              >
                <span>{letterCopy.next}</span>
              </button>
            )}
          </div>
        ) : null}
      </div>

      {layout && sheetStyle && (
        <article
          className={`letter-sheet letter-sheet--${activeLocale}`}
          lang={letterCopy.lang}
          style={sheetStyle}
          aria-labelledby="letter-title"
        >
          <h1 id="letter-title" className="letter-sr">
            {letterCopy.documentTitle}
          </h1>

          <div className="letter-sheet__ornament" aria-hidden="true">
            <Ornament />
          </div>

          {isRevealed && (
            <div
              ref={scrollRef}
              className={[
                "letter-sheet__scroll",
                scrollState.up ? "is-faded-top" : "",
                scrollState.down ? "is-faded-bottom" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              tabIndex={0}
              role="region"
              aria-label={letterCopy.letterLabel}
              onScroll={updateScrollState}
            >
              <div
                className="letter-sheet__text"
                key={`${activeLocale}-${playCount}`}
              >
                {schedule.blocks.map((block, blockIndex) => (
                  <p
                    key={`${blockIndex}-${block.kind}`}
                    className={`letter-para letter-para--${block.kind}`}
                  >
                    {block.tokens.map((token, tokenIndex) =>
                      token.kind === "space" ? (
                        <span key={`s-${tokenIndex}`}>{token.text}</span>
                      ) : (
                        <span
                          key={`w-${tokenIndex}`}
                          className="ink-token"
                          style={
                            {
                              "--ink-delay": `${token.delay}ms`,
                              "--ink-duration": `${token.duration}ms`,
                            } as StyleWithVars
                          }
                        >
                          {token.text}
                        </span>
                      ),
                    )}
                  </p>
                ))}
              </div>
            </div>
          )}

          <footer className="letter-sheet__footer">
            {isRevealed && scrollState.down && (
              <button
                type="button"
                className="letter-scroll-hint"
                onClick={handleScrollHint}
              >
                <span>{letterCopy.scrollHint}</span>
                <ChevronDownIcon />
              </button>
            )}
            <div className="letter-heart" aria-hidden="true">
              <svg
                key={`${activeLocale}-${playCount}`}
                className="letter-heart__svg"
                viewBox="0 0 132 98"
                focusable="false"
              >
                <path className="letter-heart__fill" d={HEART_FILL_PATH} />
                <path
                  className="letter-heart__stroke"
                  d={HEART_STROKE_PATH}
                  pathLength={1}
                />
                <path
                  className="letter-heart__flourish"
                  d={HEART_FLOURISH_PATH}
                  pathLength={1}
                />
                <path className="letter-heart__spark" d={HEART_SPARK_PATH} />
              </svg>
            </div>
          </footer>
        </article>
      )}
    </div>
  );
}
