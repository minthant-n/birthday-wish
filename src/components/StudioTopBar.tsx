"use client";

import Link from "next/link";
import { LANDING_COPY } from "../lib/landing-copy";
import { useUiLocale } from "../lib/use-ui-locale";
import LanguageToggle from "./LanguageToggle";
import "./StudioTopBar.scss";

interface StudioTopBarProps {
  showCreateCta?: boolean;
}

/** Shared studio header for landing, wizard and manage pages. */
export default function StudioTopBar({ showCreateCta = false }: StudioTopBarProps) {
  const { locale } = useUiLocale();
  const copy = LANDING_COPY[locale];

  return (
    <header className="studio-top-bar">
      <div className="studio-top-bar__inner">
        <Link className="studio-top-bar__wordmark" href="/">
          <span className="studio-top-bar__mark" aria-hidden="true" />
          <span>{copy.appName}</span>
        </Link>
        <div className="studio-top-bar__actions">
          <Link className="studio-top-bar__link" href="/my-wishes">
            {copy.nav.myWishes}
          </Link>
          <LanguageToggle />
          {showCreateCta && (
            <Link className="studio-top-bar__cta" href="/create">
              <span className="studio-top-bar__cta-full">
                {copy.nav.createCta}
              </span>
              <span className="studio-top-bar__cta-compact">
                {copy.nav.createCtaCompact}
              </span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
