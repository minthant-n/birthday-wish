"use client";

import { useUiLocale } from "../../lib/use-ui-locale";
import WishForm from "./WishForm";
import "./CreateWizard.scss";

export default function CreateWizard() {
  const { locale, setLocale, t } = useUiLocale();

  return (
    <main className="create-wizard">
      <header className="create-wizard__header">
        <div className="create-wizard__brand">{t.appName}</div>
        <h1 className="create-wizard__title">{t.createTitle}</h1>
        <p className="create-wizard__tagline">{t.createTagline}</p>
        <div className="create-wizard__locale">
          <span className="create-wizard__locale-label">{t.uiLanguageLabel}</span>
          <div className="create-wizard__locale-buttons">
            <button
              type="button"
              className={locale === "en" ? "is-active" : ""}
              aria-pressed={locale === "en"}
              onClick={() => setLocale("en")}
            >
              {t.languageEnglish}
            </button>
            <button
              type="button"
              className={locale === "my" ? "is-active" : ""}
              aria-pressed={locale === "my"}
              onClick={() => setLocale("my")}
            >
              {t.languageBurmese}
            </button>
          </div>
        </div>
      </header>
      <WishForm mode="create" />
    </main>
  );
}
