"use client";

import { LANDING_COPY } from "../lib/landing-copy";
import { useUiLocale } from "../lib/use-ui-locale";
import type { Locale } from "../lib/types";
import "./LanguageToggle.scss";

const OPTIONS: readonly Locale[] = ["en", "my"];

/** Compact EN / မြန်မာ studio UI language switch. */
export default function LanguageToggle() {
  const { locale, setLocale } = useUiLocale();
  const copy = LANDING_COPY[locale].nav;

  return (
    <div
      className="language-toggle"
      role="group"
      aria-label={copy.languageLabel}
      data-testid="language-toggle"
    >
      {OPTIONS.map((option) => {
        const active = locale === option;
        return (
          <button
            key={option}
            type="button"
            className={`language-toggle__button${active ? " is-active" : ""}`}
            aria-pressed={active}
            onClick={() => setLocale(option)}
          >
            {option === "en" ? copy.languageEnglish : copy.languageBurmese}
          </button>
        );
      })}
    </div>
  );
}
