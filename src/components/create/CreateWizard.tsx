"use client";

import LanguageToggle from "../LanguageToggle";
import { useUiLocale } from "../../lib/use-ui-locale";
import WishForm from "./WishForm";
import "./CreateWizard.scss";

export default function CreateWizard() {
  const { t } = useUiLocale();

  return (
    <main className="create-wizard">
      <header className="create-wizard__header">
        <div className="create-wizard__topbar">
          <div className="create-wizard__brand">{t.appName}</div>
          <LanguageToggle />
        </div>
        <h1 className="create-wizard__title">{t.createTitle}</h1>
        <p className="create-wizard__tagline">{t.createTagline}</p>
      </header>
      <WishForm mode="create" />
    </main>
  );
}
