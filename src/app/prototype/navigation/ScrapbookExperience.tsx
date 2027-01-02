"use client";

import { useState } from "react";
import Album from "../../../components/cinematic/album/Album";
import LetterView from "./LetterView";

export default function ScrapbookExperience() {
  const [reading, setReading] = useState(false);

  if (reading) {
    return (
      <LetterView
        backLabel="Back to the scrapbook album"
        onBack={() => setReading(false)}
      />
    );
  }

  return (
    <div className="proto-scrapbook">
      <div className="proto-scrapbook__album">
        <Album />
      </div>
      <button
        type="button"
        className="proto-read-letter"
        onClick={() => setReading(true)}
      >
        Read letter
      </button>
    </div>
  );
}
