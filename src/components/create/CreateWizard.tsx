"use client";

import type { PhotoExperienceChoice } from "../../lib/create-query";
import type { Occasion, VibeId } from "../../lib/types";
import { useUiLocale } from "../../lib/use-ui-locale";
import StudioTopBar from "../StudioTopBar";
import WishForm from "./WishForm";
import "./CreateWizard.scss";

interface CreateWizardProps {
  initialVibe?: VibeId;
  initialOccasion?: Occasion;
  initialExperience?: PhotoExperienceChoice;
}

export default function CreateWizard({
  initialVibe,
  initialOccasion,
  initialExperience,
}: CreateWizardProps) {
  const { locale, t } = useUiLocale();

  return (
    <main className="create-wizard" lang={locale}>
      <StudioTopBar />
      <div className="create-wizard__inner">
        <header className="create-wizard__header">
          <h1 className="create-wizard__title">{t.createTitle}</h1>
          <p className="create-wizard__tagline">{t.createTagline}</p>
        </header>
        <WishForm
          mode="create"
          initialVibe={initialVibe}
          initialOccasion={initialOccasion}
          initialExperience={initialExperience}
        />
      </div>
    </main>
  );
}
