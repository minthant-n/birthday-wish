"use client";

import { useState } from "react";
import BgLilyPhotos from "./BgLilyPhotos";
import PetalParticles from "./PetalParticles";
import Intro from "./Intro";
import WishView from "./WishView";
import ThinkingOfYou from "./ThinkingOfYou";
import type { Wish } from "../lib/types";
import { getVibeCopy } from "../lib/vibes";

type ExperiencePage = "intro" | "wish" | "thinking";

interface WishExperienceProps {
  wish: Wish;
  preview?: boolean;
}

export default function WishExperience({ wish }: WishExperienceProps) {
  const [page, setPage] = useState<ExperiencePage>("intro");
  const copy = getVibeCopy(wish.vibe, wish.language);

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
    <div className="wish-experience">
      <BgLilyPhotos />
      <PetalParticles />

      <div className={`page-wrapper ${page === "intro" ? "active" : ""}`}>
        <Intro wish={wish} copy={copy} onOpen={handleOpen} />
      </div>

      <div className={`page-wrapper ${page === "wish" ? "active" : ""}`}>
        <WishView
          wish={wish}
          copy={copy}
          active={page === "wish"}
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
