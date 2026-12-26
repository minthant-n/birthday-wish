import type { Locale, VibeId } from "./types";

export interface MusicTrack {
  id: string;
  title: Record<Locale, string>;
  url: string;
  vibes: VibeId[];
}

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: "romantic-bloom",
    title: { en: "Blooming Heart", my: "ပွင့်လန်းနှလုံးသား" },
    url: "/music/romantic-bloom.mp3",
    vibes: ["romantic"],
  },
  {
    id: "romantic-lullaby",
    title: { en: "Lily Lullaby", my: "နှင်းပန်း သီချင်း" },
    url: "/music/romantic-lullaby.mp3",
    vibes: ["romantic"],
  },
  {
    id: "bestie-sunshine",
    title: { en: "Sunshine Squad", my: "နေရောင်ခြည် အဖော်တွေ" },
    url: "/music/bestie-sunshine.mp3",
    vibes: ["bestie"],
  },
  {
    id: "bestie-confetti",
    title: { en: "Confetti Party", my: "ကွန်ဖက်တီ အပျော်ပွဲ" },
    url: "/music/bestie-confetti.mp3",
    vibes: ["bestie"],
  },
];

export function getMusicTrack(id: string | null | undefined): MusicTrack | null {
  if (!id) return null;
  return MUSIC_TRACKS.find((track) => track.id === id) ?? null;
}

export function getTracksForVibe(vibe: VibeId): MusicTrack[] {
  return MUSIC_TRACKS.filter((track) => track.vibes.includes(vibe));
}
