"use client";

import { useState } from "react";
import LetterView from "./LetterView";
import Polaroid from "../../../components/cinematic/polaroid/scene/Polaroid";

export default function PolaroidExperience() {
  const [reading, setReading] = useState(false);

  if (reading) {
    return (
      <LetterView
        backLabel="Back to the Polaroid camera"
        onBack={() => setReading(false)}
      />
    );
  }

  return <Polaroid onRead={() => setReading(true)} />;
}
