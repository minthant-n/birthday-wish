"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useReducedMotion } from "framer-motion";
import type { Wish } from "../lib/types";
import type { VibeCopy } from "../lib/vibes";
import "./Intro.scss";

interface IntroProps {
  wish: Wish;
  copy: VibeCopy;
  onOpen: () => void;
}

export default function Intro({ wish, copy, onOpen }: IntroProps) {
  const [opening, setOpening] = useState(false);
  const reduceMotion = useReducedMotion();
  const openTimerRef = useRef<number | null>(null);
  const senderName = wish.senderName.trim();

  useEffect(
    () => () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    },
    [],
  );

  const handleOpen = () => {
    if (opening) return;
    if (reduceMotion) {
      onOpen();
      return;
    }
    setOpening(true);
    openTimerRef.current = window.setTimeout(() => onOpen(), 1100);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") handleOpen();
  };

  return (
    <div className="page intro-page">
      <div className="intro-content">
        <h1 className="intro-title">{copy.introTitle}</h1>
        <p className="intro-subtitle">{copy.introSubtitle}</p>
        {senderName && (
          <p className="intro-from">
            {copy.introFrom.replace("{name}", senderName)}
          </p>
        )}

        <div
          className={`envelope-wrapper ${opening ? "envelope-wrapper--opening" : ""}`}
          onClick={handleOpen}
          role="button"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          aria-label={copy.openAria}
        >
          <div className="side-lily side-lily--left">✿</div>
          <div className="envelope">
            <div className="envelope-flap" />
            <div className="envelope-body">
              <div className="envelope-letter">
                <span className="envelope-letter-heart">♥</span>
                <span className="envelope-letter-text">{copy.envelopeWord}</span>
              </div>
              <div className="envelope-heart">♥</div>
              <div className="envelope-lily">✿</div>
            </div>
          </div>
          <div className="side-lily side-lily--right">✿</div>
          <div className="envelope-shadow" />
        </div>

        <button className="open-btn" onClick={handleOpen} disabled={opening}>
          {opening ? copy.openingButton : copy.openButton}
        </button>
      </div>
    </div>
  );
}
