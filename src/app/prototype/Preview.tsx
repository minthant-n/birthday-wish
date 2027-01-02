"use client";

import { useState } from "react";
import Album from "../../components/cinematic/album/Album";
import Letter from "../../components/cinematic/letter/Letter";
import "./Preview.scss";

type Scene = "album" | "letter";

const SCENES: ReadonlyArray<{ id: Scene; label: string }> = [
  { id: "album", label: "Album" },
  { id: "letter", label: "Letter" },
];

export default function Preview() {
  const [scene, setScene] = useState<Scene>("album");

  return (
    <div className="prototype" data-scene={scene}>
      <div className="prototype-switch" role="group" aria-label="Prototype scene">
        {SCENES.map((item) => (
          <button
            key={item.id}
            type="button"
            className="prototype-switch__btn"
            aria-pressed={scene === item.id}
            onClick={() => setScene(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {scene === "album" ? <Album /> : <Letter />}
    </div>
  );
}
