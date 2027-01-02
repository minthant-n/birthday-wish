"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { ALBUM_PHOTOS } from "./album-textures";
import {
  createAlbumScene,
  type AlbumCorner,
  type AlbumHandle,
} from "./album-engine";
import styles from "./Album.module.scss";

const WIDE_MAX_STAGE = 2;
const NARROW_MAX_STAGE = 4;

interface StageCopy {
  hint: string;
  status: string;
}

function getStageCopy(wide: boolean, stage: number): StageCopy {
  if (wide) {
    if (stage === 0) {
      return {
        hint: "Lift the corner to open",
        status:
          "Closed album cover. Press Open album, or drag the bottom-right cover corner to open it.",
      };
    }
    if (stage === 1) {
      return {
        hint: "Turn the page by its corner",
        status:
          "Spread 1 of 2. Photo 1: Make a wish, my love. Photo 2: For you, always in bloom.",
      };
    }
    return {
      hint: "Replay to open the cover again",
      status:
        "Spread 2 of 2. Photo 3: Let's celebrate you. Closing note: Always, always you.",
    };
  }

  switch (stage) {
    case 0:
      return {
        hint: "Lift the corner to open",
        status:
          "Closed album cover. Press Open album, or drag the bottom-right cover corner to open it.",
      };
    case 1:
      return {
        hint: "Turn the page by its corner",
        status: "Page 1 of 4. Photo 1: Make a wish, my love.",
      };
    case 2:
      return {
        hint: "Turn the page by its corner",
        status: "Page 2 of 4. Photo 2: For you, always in bloom.",
      };
    case 3:
      return {
        hint: "Turn the page by its corner",
        status: "Page 3 of 4. Photo 3: Let's celebrate you.",
      };
    default:
      return {
        hint: "Replay to open the cover again",
        status: "Page 4 of 4. Closing note: Always, always you.",
      };
  }
}

function photoIsRevealed(wide: boolean, stage: number, index: number): boolean {
  if (stage === 0) return false;
  if (wide) {
    if (stage === 1) return index < 2;
    return true;
  }
  return index < Math.min(stage, 3) || stage >= 4;
}

function ChevronLeft() {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M12.5 4.5 7 10l5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M7.5 4.5 13 10l-5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg
      className={styles.icon}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M4.4 7.4A6.2 6.2 0 1 1 4 12"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M4 4.2v3.5h3.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className ?? styles.icon}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 20.2c-.3 0-.6-.1-.8-.3C7.5 16.7 3 13 3 8.7 3 6 5.1 3.9 7.7 3.9c1.6 0 3.2.8 4.3 2.2 1.1-1.4 2.7-2.2 4.3-2.2C18.9 3.9 21 6 21 8.7c0 4.3-4.5 8-8.2 11.2-.2.2-.5.3-.8.3Z" />
    </svg>
  );
}

function CornerFoldHint() {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="album-corner-gold" x1="8" y1="8" x2="40" y2="42">
          <stop offset="0" stopColor="#FFF8ED" />
          <stop offset="0.55" stopColor="#E7C98F" />
          <stop offset="1" stopColor="#C5A16A" />
        </linearGradient>
      </defs>
      <path
        d="M7 7c3 18 12 28 34 34H7V7Z"
        fill="url(#album-corner-gold)"
        stroke="rgba(113,61,70,0.35)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M11 11c2.6 14 10 23 27 29"
        stroke="#713D46"
        strokeOpacity="0.32"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Album() {
  const rootRef = useRef<HTMLElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<AlbumHandle | null>(null);
  const [wide, setWide] = useState<boolean | null>(null);
  const [stage, setStage] = useState(0);
  const [ready, setReady] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [corner, setCorner] = useState<AlbumCorner | null>(null);

  const maxStage = wide ? WIDE_MAX_STAGE : NARROW_MAX_STAGE;
  const resolved = wide !== null && (ready || fallback);
  const copy = getStageCopy(wide ?? false, stage);
  const atEnd = stage >= maxStage;

  useEffect(() => {
    const query = window.matchMedia("(min-width: 820px)");
    const apply = () => {
      setStage(0);
      setCorner(null);
      setWide(query.matches);
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (wide === null || fallback) return;
    const mount = mountRef.current;
    if (!mount) return;
    let cancelled = false;
    const initialReduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const handle = createAlbumScene(mount, wide, initialReduce, {
      onStageChange: (nextStage) => {
        if (!cancelled) setStage(nextStage);
      },
      onCornerChange: (nextCorner) => {
        if (!cancelled) setCorner(nextCorner);
      },
      onFailure: () => {
        if (!cancelled) {
          setCorner(null);
          setFallback(true);
        }
      },
    });
    if (!handle) {
      setCorner(null);
      setFallback(true);
      return;
    }
    engineRef.current = handle;
    setReady(true);
    return () => {
      cancelled = true;
      engineRef.current = null;
      handle.destroy();
    };
  }, [wide, fallback]);

  function perform(action: "next" | "prev" | "replay") {
    const handle = engineRef.current;
    if (handle) {
      if (action === "next") handle.next();
      else if (action === "prev") handle.prev();
      else handle.replay();
      return;
    }
    if (wide === null) return;
    if (action === "next") setStage((current) => Math.min(maxStage, current + 1));
    else if (action === "prev") setStage((current) => Math.max(0, current - 1));
    else setStage(0);
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === "ArrowRight" || event.key === "PageDown") {
      event.preventDefault();
      perform("next");
    } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      perform("prev");
    } else if (event.key === "Home") {
      event.preventDefault();
      perform("replay");
    }
  }

  function onRootPointerDown(event: ReactPointerEvent<HTMLElement>) {
    const target = event.target as HTMLElement | null;
    if (target?.closest("button")) return;
    rootRef.current?.focus({ preventScroll: true });
  }

  const nextLabel = atEnd
    ? "The end"
    : stage === 0
      ? "Open album"
      : "Turn page";

  const resolvedWide = wide ?? false;

  function renderPhotoPage(
    index: number,
    side: "left" | "right" | "single",
  ) {
    const photo = ALBUM_PHOTOS[index];
    if (!photo) return null;
    return (
      <figure
        className={`${styles.paperPage} ${
          side === "left"
            ? styles.pageLeft
            : side === "right"
              ? styles.pageRight
              : styles.pageSingle
        }`}
      >
        <span className={`${styles.tape} ${styles.tapeLeft}`} aria-hidden="true" />
        <span className={`${styles.tape} ${styles.tapeRight}`} aria-hidden="true" />
        <div className={styles.print}>
          <img src={photo.src} alt={photo.alt} draggable={false} />
          <figcaption>{photo.caption}</figcaption>
        </div>
        <p className={styles.note}>{photo.note}</p>
        <span className={styles.pageNumber} aria-hidden="true">
          {index + 1}
        </span>
      </figure>
    );
  }

  function renderClosingPage(side: "left" | "right" | "single") {
    return (
      <div
        className={`${styles.paperPage} ${styles.closingPage} ${
          side === "left"
            ? styles.pageLeft
            : side === "right"
              ? styles.pageRight
              : styles.pageSingle
        }`}
      >
        <div className={styles.closingFrame}>
          <p className={styles.closingLine}>
            Always,
            <br />
            always you.
          </p>
          <div className={styles.flourish} aria-hidden="true">
            <span />
            <HeartIcon className={styles.flourishHeart} />
            <span />
          </div>
          <p className={styles.closingNote}>
            Here&apos;s to more moments worth keeping.
          </p>
          <div className={styles.seal} aria-hidden="true">
            <HeartIcon className={styles.sealHeart} />
          </div>
        </div>
      </div>
    );
  }

  function renderFallback(showWide: boolean, currentStage: number) {
    if (currentStage === 0) {
      return (
        <div
          key="cover"
          className={`${styles.fallbackStage} ${styles.fallbackSingle}`}
        >
          <div className={styles.fallbackCover} aria-hidden="true">
            <div className={styles.coverFrame}>
              <div className={styles.coverLabel}>
                <HeartIcon className={styles.coverHeart} />
                <span className={styles.coverTitle}>For You</span>
                <span className={styles.coverRule} />
                <span className={styles.coverSub}>a little album of us</span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (showWide) {
      if (currentStage === 1) {
        return (
          <div
            key="spread-1"
            className={`${styles.fallbackStage} ${styles.fallbackSpread}`}
          >
            {renderPhotoPage(0, "left")}
            {renderPhotoPage(1, "right")}
          </div>
        );
      }
      return (
        <div
          key="spread-2"
          className={`${styles.fallbackStage} ${styles.fallbackSpread}`}
        >
          {renderPhotoPage(2, "left")}
          {renderClosingPage("right")}
        </div>
      );
    }

    if (currentStage >= 1 && currentStage <= 3) {
      return (
        <div
          key={`page-${currentStage}`}
          className={`${styles.fallbackStage} ${styles.fallbackSingle}`}
        >
          {renderPhotoPage(currentStage - 1, "single")}
        </div>
      );
    }
    return (
      <div
        key="page-closing"
        className={`${styles.fallbackStage} ${styles.fallbackSingle}`}
      >
        {renderClosingPage("single")}
      </div>
    );
  }

  return (
    <section
      ref={rootRef}
      tabIndex={-1}
      className={styles.album}
      aria-label="Keepsake album"
      onKeyDown={onKeyDown}
      onPointerDown={onRootPointerDown}
    >
      <h2 className={styles.srOnly}>Keepsake album</h2>
      <div className={styles.backdrop} aria-hidden="true" />

      {wide !== null && !fallback && (
        <div ref={mountRef} className={styles.canvasMount} aria-hidden="true" />
      )}

      {wide !== null && fallback && (
        <div className={styles.fallback}>{renderFallback(wide, stage)}</div>
      )}

      {!resolved && wide !== null && (
        <p className={styles.boot} role="status">
          Opening the album…
        </p>
      )}

      {wide === null && (
        <p className={styles.boot} role="status">
          Opening the album…
        </p>
      )}

      {resolved && !fallback && corner && (
        <div
          className={`${styles.cornerHint} ${
            corner.dir === "prev" ? styles.cornerHintPrev : ""
          }`}
          style={{ left: `${corner.x}px`, top: `${corner.y}px` }}
          aria-hidden="true"
        >
          <CornerFoldHint />
        </div>
      )}

      {resolved && (
        <div className={styles.dock}>
          <p className={styles.hint} aria-hidden="true">
            {copy.hint}
          </p>
          <div
            className={styles.controls}
            role="group"
            aria-label="Album controls"
          >
            <button
              type="button"
              className={`${styles.control} ${styles.secondary}`}
              onClick={() => perform("prev")}
              disabled={stage === 0}
            >
              <ChevronLeft />
              <span>Back</span>
            </button>

            <div className={styles.dots} aria-hidden="true">
              {ALBUM_PHOTOS.map((photo, index) => (
                <span
                  key={photo.src}
                  className={`${styles.dot} ${
                    photoIsRevealed(resolvedWide, stage, index)
                      ? styles.dotActive
                      : ""
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              className={`${styles.control} ${styles.primary}`}
              onClick={() => perform("next")}
              disabled={atEnd}
            >
              <span>{nextLabel}</span>
              {!atEnd && <ChevronRight />}
            </button>

            {stage > 0 && (
              <button
                type="button"
                className={`${styles.control} ${styles.secondary}`}
                onClick={() => perform("replay")}
              >
                <ReplayIcon />
                <span>Replay</span>
              </button>
            )}
          </div>
        </div>
      )}

      {resolved && (
        <p className={styles.srOnly} role="status" aria-live="polite">
          {copy.status}
        </p>
      )}

      {resolved && !fallback && (
        <ul className={styles.srOnly} aria-label="Album contents">
          {ALBUM_PHOTOS.map((photo, index) => (
            <li key={photo.src}>
              Photo {index + 1}: {photo.alt}. Handwritten caption:{" "}
              {photo.caption}; note: {photo.note}.
            </li>
          ))}
          <li>Closing note: Always, always you.</li>
        </ul>
      )}
    </section>
  );
}
