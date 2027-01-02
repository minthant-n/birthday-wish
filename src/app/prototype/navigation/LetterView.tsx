"use client";

import dynamic from "next/dynamic";

// Load the letter engine only when the visitor asks for it.
const Letter = dynamic(() => import("../../../components/cinematic/letter/Letter"), {
  ssr: false,
  loading: () => (
    <div className="proto-letter-loading" role="status">
      Opening the letter…
    </div>
  ),
});

function BackIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M11.5 4.5 6 10l5.5 5.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function LetterView({
  onBack,
  backLabel,
}: {
  onBack: () => void;
  backLabel: string;
}) {
  return (
    <div className="proto-letter-view">
      <Letter />
      <button
        type="button"
        className="proto-letter-back"
        onClick={onBack}
        aria-label={backLabel}
      >
        <BackIcon />
        <span>Back</span>
      </button>
    </div>
  );
}
