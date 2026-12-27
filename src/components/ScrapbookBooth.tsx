"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { papers } from "../lib/booth/classic";
import { fillBoothCopy, type BoothCopy } from "../lib/booth/copy";
import { useBoothStrip } from "../lib/booth/use-strip";
import type { BoothSettings, WishPhoto } from "../lib/types";
import "./ScrapbookBooth.scss";

interface ScrapbookBoothProps {
  photos: WishPhoto[];
  booth: BoothSettings;
  copy: BoothCopy;
  completed: boolean;
  onComplete: () => void;
  onSkip?: () => void;
  skipLabel?: string;
}

export default function ScrapbookBooth({
  photos,
  booth,
  copy,
  completed,
  onComplete,
  onSkip,
  skipLabel,
}: ScrapbookBoothProps) {
  const titleId = useId();
  const reduce = !!useReducedMotion();
  const {
    canvasRef,
    stripReady,
    loadError,
    downloadError,
    setDownloadError,
    retry,
    savePng,
  } = useBoothStrip(photos, booth);
  const [opened, setOpened] = useState(completed);
  const [page, setPage] = useState(
    completed ? Math.max(0, photos.length - 1) : 0,
  );
  const [finished, setFinished] = useState(completed);
  const [animatePages, setAnimatePages] = useState(!completed);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const notifiedRef = useRef(completed);
  const activePage = Math.min(page, Math.max(0, photos.length - 1));
  const photo = photos[activePage];
  const lastPage = activePage >= photos.length - 1;
  const showReset = opened && !finished;

  useEffect(() => {
    if (finished && !notifiedRef.current) {
      notifiedRef.current = true;
      onComplete();
    }
  }, [finished, onComplete]);

  useEffect(() => {
    if (!finished) return;
    if (document.activeElement === document.body) {
      primaryRef.current?.focus({ preventScroll: true });
    }
  }, [finished]);

  function onPrimary() {
    if (!stripReady || loadError) return;
    if (finished) {
      setDownloadError(false);
      setAnimatePages(true);
      setOpened(false);
      setPage(0);
      setFinished(false);
      return;
    }
    if (!opened) {
      setOpened(true);
      setPage(0);
      return;
    }
    if (!lastPage) {
      setPage(activePage + 1);
      return;
    }
    setFinished(true);
  }

  function reset() {
    setOpened(false);
    setPage(0);
  }

  const status = loadError
    ? copy.loadError
    : !stripReady
      ? copy.loading
      : finished
        ? copy.scrapbookDone
        : opened
          ? fillBoothCopy(copy.scrapbookPage, activePage + 1)
          : copy.scrapbookHint;
  const primaryLabel = finished
    ? copy.scrapbookAgain
    : !opened
      ? copy.scrapbookOpen
      : lastPage
        ? copy.scrapbookFinish
        : copy.scrapbookNext;
  const focus = booth.focus[activePage] ?? 0.5;
  const stageStyle = {
    "--scrapbook-paper": papers[booth.paper],
  } as CSSProperties;
  const flipInitial =
    reduce || !animatePages
      ? false
      : { rotateY: -82, opacity: 0.35, x: 8 };

  return (
    <section
      className={`wish-booth wish-scrapbook${finished ? " is-done" : ""}`}
      aria-labelledby={titleId}
    >
      <header className="wish-booth__head">
        <div>
          <h2 id={titleId} className="wish-booth__title">
            {copy.scrapbookTitle}
          </h2>
          <p className="wish-booth__sub">{copy.scrapbookSubtitle}</p>
        </div>
        {showReset && (
          <button type="button" className="wish-booth__chip" onClick={reset}>
            {copy.reset}
          </button>
        )}
      </header>

      <div
        className={`scrapbook-stage${finished ? " is-done" : ""}`}
        style={stageStyle}
      >
        <div className="scrapbook-book">
          <span className="scrapbook-book__stack" aria-hidden="true" />
          {!opened ? (
            <div className="scrapbook-cover" aria-hidden="true">
              <span className="scrapbook-cover__corner scrapbook-cover__corner--tl" />
              <span className="scrapbook-cover__corner scrapbook-cover__corner--tr" />
              <span className="scrapbook-cover__corner scrapbook-cover__corner--bl" />
              <span className="scrapbook-cover__corner scrapbook-cover__corner--br" />
              <div className="scrapbook-cover__label">
                <span className="scrapbook-cover__heart">♥</span>
                <span className="scrapbook-cover__title">
                  {copy.scrapbookCoverTitle}
                </span>
                {booth.caption && (
                  <span className="scrapbook-cover__caption">
                    {booth.caption}
                  </span>
                )}
              </div>
            </div>
          ) : photo ? (
            <motion.div
              key={activePage}
              className={`scrapbook-page${activePage % 2 === 1 ? " scrapbook-page--alt" : ""}`}
              initial={flipInitial}
              animate={{ rotateY: 0, opacity: 1, x: 0 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { duration: 0.5, ease: "easeOut" }
              }
            >
              <span
                className="scrapbook-page__tape scrapbook-page__tape--left"
                aria-hidden="true"
              />
              <span
                className="scrapbook-page__tape scrapbook-page__tape--right"
                aria-hidden="true"
              />
              <figure className="scrapbook-photo">
                <img
                  src={photo.url}
                  alt={fillBoothCopy(copy.scrapbookPhotoAlt, activePage + 1)}
                  style={{
                    objectPosition: `${Math.round(focus * 100)}% ${Math.round(focus * 100)}%`,
                  }}
                />
              </figure>
              <div className="scrapbook-page__notes">
                {photo.label && (
                  <span className="scrapbook-page__label">
                    ♥ {photo.label}
                  </span>
                )}
                {lastPage && booth.caption && (
                  <span className="scrapbook-page__caption">
                    {booth.caption}
                  </span>
                )}
              </div>
            </motion.div>
          ) : null}
        </div>

        <div className="scrapbook-dots" aria-hidden="true">
          {photos.map((item, index) => (
            <span
              key={`${item.url}-${index}`}
              className={opened && index === activePage ? "is-active" : ""}
            />
          ))}
        </div>

        <p className="scrapbook-status" role="status" aria-live="polite">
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
            aria-disabled={!stripReady}
            onClick={onPrimary}
          >
            {primaryLabel}
          </button>
        )}
        {finished && !loadError && (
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
