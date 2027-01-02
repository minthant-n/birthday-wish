import { BOOTH_COPY } from "../../lib/booth/copy";
import type { BoothSettings, Locale, WishPhoto } from "../../lib/types";
import type { VibeCopy } from "../../lib/vibes";
import { getCinematicCopy } from "./copy";
import type { LetterBlock } from "./letter/samples";
import {
  formatCinematicTemplate,
  type AlbumContent,
  type AlbumLabels,
  type CinematicPhoto,
  type LetterLabels,
} from "./types";

/** Map a wish's three booth photos onto the cinematic scene model. */
export function cinematicPhotos(
  photos: readonly WishPhoto[],
  booth: BoothSettings,
  locale: Locale,
  copy: VibeCopy,
): CinematicPhoto[] {
  return photos.slice(0, 3).map((photo, index) => ({
    src: photo.url,
    caption: photo.label,
    alt: formatCinematicTemplate(copy.photoAlt, { n: index + 1 }),
    focus: booth.focus[index] ?? 0.5,
  }));
}

export interface AlbumWishData {
  content: AlbumContent;
  labels: AlbumLabels;
}

export function albumDataFor(
  photos: readonly CinematicPhoto[],
  booth: BoothSettings,
  locale: Locale,
  recipientName: string,
): AlbumWishData {
  const base = getCinematicCopy(locale);
  const boothCopy = BOOTH_COPY[locale];
  const name = recipientName.trim() || (locale === "my" ? "မင်း" : "you");
  const coverSubtitle = formatCinematicTemplate(base.album.coverSubtitle, {
    name,
  });
  return {
    labels: {
      ...base.album,
      coverSubtitle,
    },
    content: {
      photos,
      coverTitle: boothCopy.scrapbookCoverTitle,
      coverSubtitle,
      closingTitle: booth.caption.trim() || base.album.defaultClosingTitle,
      closingNote: "",
    },
  };
}

export function letterLabelsFor(
  locale: Locale,
  recipientName: string,
): LetterLabels {
  const base = getCinematicCopy(locale).letter;
  const name = recipientName.trim() || (locale === "my" ? "မင်း" : "you");
  return {
    ...base,
    documentTitle: formatCinematicTemplate(base.documentTitle, { name }),
    letterLabel: formatCinematicTemplate(base.letterLabel, { name }),
  };
}

const SENTENCE_END = /[.!?…။]\s*$/u;
const GREETING_END = /[,:၊]\s*$/u;

/**
 * Shape a creator's message into the letter's styled blocks without changing
 * its words. Greeting/signature styling only applies to clear short lines.
 */
function endsWithName(text: string, name: string): boolean {
  if (!name) return false;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[\\s,၊])${escaped}[.!။]*$`, "u").test(
    text.trim(),
  );
}

export function letterBlocksFor(
  paragraphs: readonly string[],
  senderName = "",
): LetterBlock[] {
  const texts = paragraphs.map((p) => p.trim()).filter(Boolean);
  if (texts.length === 0) return [];
  const sender = senderName.trim();
  return texts.map((text, index) => {
    if (
      index === 0 &&
      texts.length > 1 &&
      text.length <= 80 &&
      GREETING_END.test(text) &&
      !SENTENCE_END.test(text)
    ) {
      return { kind: "salutation", text };
    }
    if (
      index === texts.length - 1 &&
      texts.length > 1 &&
      text.length <= 80 &&
      !SENTENCE_END.test(text) &&
      endsWithName(text, sender)
    ) {
      return { kind: "signature", text };
    }
    return { kind: "body", text };
  });
}

export function vintageLabelsFor(locale: Locale) {
  return getCinematicCopy(locale).vintage;
}

export function polaroidLabelsFor(locale: Locale) {
  return getCinematicCopy(locale).polaroid;
}
