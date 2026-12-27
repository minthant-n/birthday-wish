"use client";

import Link from "next/link";
import { LANDING_COPY } from "../lib/landing-copy";
import { useUiLocale } from "../lib/use-ui-locale";
import LanguageToggle from "./LanguageToggle";
import "./StudioTopBar.scss";

interface StudioTopBarProps {
  showCreateCta?: boolean;
}

function HeartIcon() {
  return (
    <svg
      className="studio-top-bar__icon studio-top-bar__icon--heart"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function CameraIcon() {
  return (
    <svg
      className="studio-top-bar__icon studio-top-bar__icon--camera"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

/** Shared studio header for landing, wizard and manage pages. */
export default function StudioTopBar({ showCreateCta = false }: StudioTopBarProps) {
  const { locale } = useUiLocale();
  const copy = LANDING_COPY[locale];

  return (
    <header className="studio-top-bar">
      <div
        className={`studio-top-bar__inner${
          showCreateCta ? " studio-top-bar__inner--with-cta" : " studio-top-bar__inner--no-cta"
        }`}
      >
        <Link className="studio-top-bar__wordmark" href="/">
          <span className="studio-top-bar__mark" aria-hidden="true" />
          <span>{copy.appName}</span>
        </Link>
        <div className="studio-top-bar__actions">
          <Link
            className="studio-top-bar__link studio-top-bar__booth"
            href="/booth"
            aria-label={copy.nav.photoBooth}
          >
            <CameraIcon />
            <span className="studio-top-bar__booth-label">{copy.nav.photoBooth}</span>
          </Link>
          <Link className="studio-top-bar__link studio-top-bar__my-wishes" href="/my-wishes">
            <HeartIcon />
            <span>{copy.nav.myWishes}</span>
          </Link>
          <LanguageToggle />
          <span className="studio-top-bar__break" aria-hidden="true" />
          {showCreateCta && (
            <Link className="studio-top-bar__cta" href="/create">
              <span className="studio-top-bar__cta-full">{copy.nav.createCta}</span>
              <span className="studio-top-bar__cta-compact">
                {copy.nav.createCtaCompact}
              </span>
              <span className="studio-top-bar__cta-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
