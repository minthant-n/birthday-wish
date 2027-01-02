import { splitGraphemes } from "../../../lib/text";
import type { LetterBlock, LetterBlockKind, LetterLocale } from "./samples";

/**
 * Ink reveal timing for the prototype letter.
 *
 * Text is revealed per space-delimited word token with a soft mask sweep, not
 * per DOM glyph span: Intl.Segmenter divides Myanmar vowel signs into separate
 * grapheme clusters (e.g. "သား" → "သ", "ာ", "း"), so splitting the DOM at those
 * boundaries would break shaping. Word tokens stay whole text runs and keep
 * Latin ligatures and Myanmar syllables intact. Grapheme clusters still drive
 * the timing so long words and scripts advance at a readable pace.
 */

export interface InkToken {
  kind: "word" | "space";
  text: string;
  delay: number;
  duration: number;
}

export interface InkBlockSchedule {
  kind: LetterBlockKind;
  tokens: InkToken[];
}

export interface InkSchedule {
  blocks: InkBlockSchedule[];
  heartDelayMs: number;
  fillDelayMs: number;
  flourishDelayMs: number;
  sparkDelayMs: number;
  completeMs: number;
}

/** Keep these durations in sync with Letter.scss (passed through CSS vars). */
export const HEART_TIMING = {
  drawMs: 1280,
  fillOffsetMs: 760,
  fillMs: 700,
  flourishOffsetMs: 900,
  flourishMs: 640,
  sparkOffsetMs: 1120,
  sparkMs: 520,
} as const;

const TARGET_INK_MS = 3800;

const SENTENCE_END = new Set([".", "!", "?", "…", "။"]);
const CLAUSE_END = new Set([",", ";", ":", "၊"]);
const DASH_END = new Set(["—", "–"]);
const HEART_END = new Set(["♥"]);

function lastMeaningfulCluster(token: string): string {
  const parts = splitGraphemes(token, "en");
  for (let i = parts.length - 1; i >= 0; i -= 1) {
    if (!/^["'”’»)\]]$/u.test(parts[i])) return parts[i];
  }
  return "";
}

function pauseAfterToken(token: string): number {
  const last = lastMeaningfulCluster(token);
  if (!last) return 0;
  if (SENTENCE_END.has(last)) return 270;
  if (CLAUSE_END.has(last)) return 120;
  if (DASH_END.has(last)) return 110;
  if (HEART_END.has(last)) return 200;
  return 0;
}

function blockGap(kind: LetterBlockKind): number {
  if (kind === "salutation") return 300;
  if (kind === "body") return 340;
  if (kind === "closing") return 280;
  return 0;
}

export function buildInkSchedule(
  blocks: LetterBlock[],
  locale: LetterLocale,
): InkSchedule {
  let totalClusters = 0;
  for (const block of blocks) {
    totalClusters += splitGraphemes(block.text, locale).length;
  }

  const minStep = locale === "my" ? 15 : 9.5;
  const maxStep = locale === "my" ? 28 : 24;
  const step = Math.min(
    maxStep,
    Math.max(minStep, TARGET_INK_MS / Math.max(1, totalClusters)),
  );

  let cursor = 0;
  let maxEnd = 0;
  const scheduled: InkBlockSchedule[] = [];

  blocks.forEach((block, blockIndex) => {
    const tokens: InkToken[] = [];
    const parts = block.text.split(/(\s+)/).filter(Boolean);

    parts.forEach((part) => {
      if (/^\s+$/.test(part)) {
        tokens.push({ kind: "space", text: part, delay: 0, duration: 0 });
        return;
      }
      const clusters = Math.max(1, splitGraphemes(part, locale).length);
      const duration = Math.min(
        1100,
        Math.max(200, Math.round(clusters * step * 2.2 + 90)),
      );
      const delay = Math.round(cursor);
      tokens.push({ kind: "word", text: part, delay, duration });
      maxEnd = Math.max(maxEnd, delay + duration);
      cursor += clusters * step + pauseAfterToken(part) + step * 0.85;
    });

    scheduled.push({ kind: block.kind, tokens });
    if (blockIndex < blocks.length - 1) {
      cursor += blockGap(block.kind);
    }
  });

  const textEnd = Math.max(cursor, maxEnd);
  const heartDelayMs = Math.round(textEnd + 180);
  const fillDelayMs = heartDelayMs + HEART_TIMING.fillOffsetMs;
  const flourishDelayMs = heartDelayMs + HEART_TIMING.flourishOffsetMs;
  const sparkDelayMs = heartDelayMs + HEART_TIMING.sparkOffsetMs;
  const completeMs = Math.round(
    Math.max(
      heartDelayMs + HEART_TIMING.drawMs,
      sparkDelayMs + HEART_TIMING.sparkMs,
    ) + 140,
  );

  return {
    blocks: scheduled,
    heartDelayMs,
    fillDelayMs,
    flourishDelayMs,
    sparkDelayMs,
    completeMs,
  };
}
