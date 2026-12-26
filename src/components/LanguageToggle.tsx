"use client";

import { useUiLocale } from "../lib/use-ui-locale";
import type { Locale } from "../lib/types";
import "./LanguageToggle.scss";

const OPTIONS: readonly { locale: Locale; key: "languageEnglish" | "languageBurmese" }[] = [
  { locale: "en", key: "languageEnglish" },
  { locale: "my", key: "languageBurmese" },
];

/** Compact EN / မြန်မာ studio UI language switch. */
export default function LanguageToggle() {
  const { locale, setLocale, t } = useUiLocale();

  return (
    <div
      className="language-toggle"
      role="group"
      aria-label={t.uiLanguageLabel}
      data-testid="language-toggle"
    >
      {OPTIONS.map((option) => {
        const active = locale === option.locale;
        return (
          <button
            key={option.locale}
            type="button"
            className={`language-toggle__button${active ? " is-active" : ""}`}
            aria-pressed={active}
            onClick={() => setLocale(option.locale)}
          >
            {t[option.key]}
          </button>
        );
      })}
    </div>
  );
}
