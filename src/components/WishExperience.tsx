"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import BgLilyPhotos from "./BgLilyPhotos";
import PetalParticles from "./PetalParticles";
import Intro from "./Intro";
import WishView from "./WishView";
import ThinkingOfYou from "./ThinkingOfYou";
import type { Wish } from "../lib/types";
import { getVibe, getVibeCopy } from "../lib/vibes";

type ExperiencePage = "intro" | "wish" | "thinking";

interface WishExperienceProps {
  wish: Wish;
  preview?: boolean;
}

export default function WishExperience({ wish }: WishExperienceProps) {
  const [page, setPage] = useState<ExperiencePage>("intro");
  const vibe = getVibe(wish.vibe);
  const copy = getVibeCopy(wish.vibe, wish.language);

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

  return (
    <div className="wish-experience" style={themeStyle}>
      <BgLilyPhotos />
      <PetalParticles colors={vibe.colors.particles} />

      <div className={`page-wrapper ${page === "intro" ? "active" : ""}`}>
        <Intro wish={wish} copy={copy} onOpen={handleOpen} />
      </div>

      <div className={`page-wrapper ${page === "wish" ? "active" : ""}`}>
        <WishView
          wish={wish}
          copy={copy}
          active={page === "wish"}
          confettiColors={vibe.colors.confetti}
          flower={vibe.colors.flower}
          onThinking={goToWishes}
        />
      </div>

      <div className={`page-wrapper ${page === "thinking" ? "active" : ""}`}>
        <ThinkingOfYou
          wish={wish}
          copy={copy}
          active={page === "thinking"}
          onBack={backToWish}
        />
      </div>
    </div>
  );
}
