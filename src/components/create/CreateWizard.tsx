"use client";

import type { VibeId } from "../../lib/types";
import { useUiLocale } from "../../lib/use-ui-locale";
import StudioTopBar from "../StudioTopBar";
import WishForm from "./WishForm";
import "./CreateWizard.scss";

interface CreateWizardProps {
  initialVibe?: VibeId;
}

export default function CreateWizard({ initialVibe }: CreateWizardProps) {
  const { locale, t } = useUiLocale();

  return (
    <main className="create-wizard" lang={locale}>
      <StudioTopBar />
      <div className="create-wizard__inner">
        <header className="create-wizard__header">
          <h1 className="create-wizard__title">{t.createTitle}</h1>
          <p className="create-wizard__tagline">{t.createTagline}</p>
        </header>
        <WishForm mode="create" initialVibe={initialVibe} />
      </div>
    </main>
  );
}
