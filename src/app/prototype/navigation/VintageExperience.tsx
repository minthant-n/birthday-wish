"use client";

import { useState } from "react";
import LetterView from "./LetterView";
import Vintage from "../../../components/cinematic/vintage/scene/Vintage";

export default function VintageExperience() {
  const [reading, setReading] = useState(false);

  if (reading) {
    return (
      <LetterView
        backLabel="Back to the vintage photo booth"
        onBack={() => setReading(false)}
      />
    );
  }

  return <Vintage onRead={() => setReading(true)} />;
}
