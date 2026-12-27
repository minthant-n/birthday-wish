"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import BgLilyPhotos from "./BgLilyPhotos";
import PetalParticles from "./PetalParticles";
import Intro from "./Intro";
import WishView from "./WishView";
import ThinkingOfYou from "./ThinkingOfYou";
import { normalizeOccasion } from "../lib/occasions";
import type { Wish } from "../lib/types";
import { getVibe, getVibeCopy } from "../lib/vibes";

type ExperiencePage = "intro" | "wish" | "thinking";

interface WishExperienceProps {
  wish: Wish;
  preview?: boolean;
}

export default function WishExperience({
  wish,
  preview = false,
}: WishExperienceProps) {
  const [page, setPage] = useState<ExperiencePage>("intro");
  // Bumping runId remounts the pages for a fresh Replay with stopped audio.
  const [runId, setRunId] = useState(0);
  const vibe = getVibe(wish.vibe);
  const copy = getVibeCopy(
    wish.vibe,
    wish.language,
    normalizeOccasion(wish.occasion),
  );

  // Document language follows the wish, not the visitor's studio locale;
  // restore the prior value on unmount so studio pages can re-sync theirs.
  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = wish.language;
    return () => {
      document.documentElement.lang = previous;
    };
  }, [wish.language]);

  const themeStyle = {
    "--cream": vibe.colors.cream,
    "--blush": vibe.colors.blush,
    "--rose": vibe.colors.rose,
    "--gold": vibe.colors.gold,
    "--muted-rose": vibe.colors.mutedRose,
    "--page-gradient-end": vibe.colors.pageGradientEnd,
  } as CSSProperties;

  const handleOpen = () => {
    setPage("wish");
  };

  const goToWishes = () => {
    setPage("thinking");
  };

  const backToWish = () => {
    setPage("wish");
  };

  const restartExperience = () => {
    setRunId((id) => id + 1);
    setPage("intro");
  };

  return (
    <div
      className="wish-experience"
      style={themeStyle}
      data-preview={preview ? "true" : undefined}
    >
      <BgLilyPhotos />
      <PetalParticles colors={vibe.colors.particles} />

      <div
        className={`page-wrapper ${page === "intro" ? "active" : ""}`}
        inert={page !== "intro"}
      >
        <Intro key={`intro-${runId}`} wish={wish} copy={copy} onOpen={handleOpen} />
      </div>

      <div
        className={`page-wrapper ${page === "wish" ? "active" : ""}`}
        inert={page !== "wish"}
      >
        <WishView
          key={`wish-${runId}`}
          wish={wish}
          copy={copy}
          active={page === "wish"}
          confettiColors={vibe.colors.confetti}
          flower={vibe.colors.flower}
          onThinking={goToWishes}
          onReplay={restartExperience}
        />
      </div>

      <div
        className={`page-wrapper ${page === "thinking" ? "active" : ""}`}
        inert={page !== "thinking"}
      >
        <ThinkingOfYou
          key={`thinking-${runId}`}
          wish={wish}
          copy={copy}
          active={page === "thinking"}
          onBack={backToWish}
          onRestart={restartExperience}
        />
      </div>
    </div>
  );
}
