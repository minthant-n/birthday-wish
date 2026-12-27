import {
  BOOTH_EXPERIENCES,
  BOOTH_PAPERS,
  BOOTH_STYLES,
  type BoothExperience,
  type BoothFocus,
  type BoothPaper,
  type BoothSettings,
  type BoothStyle,
} from "../types";

export const BOOTH_CAPTION_MAX = 60;

function isBoothStyle(value: unknown): value is BoothStyle {
  return (BOOTH_STYLES as readonly unknown[]).includes(value);
}

function isBoothPaper(value: unknown): value is BoothPaper {
  return (BOOTH_PAPERS as readonly unknown[]).includes(value);
}

function isBoothExperience(value: unknown): value is BoothExperience {
  return (BOOTH_EXPERIENCES as readonly unknown[]).includes(value);
}

function isBoothFocus(value: unknown): value is BoothFocus {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every(
      (item) =>
        typeof item === "number" &&
        Number.isFinite(item) &&
        item >= 0 &&
        item <= 1,
    )
  );
}

/** Validate a stored/input booth object without trusting its shape. */
export function sanitizeBooth(value: unknown): BoothSettings | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<BoothSettings>;
  if (
    !isBoothStyle(candidate.style) ||
    !isBoothPaper(candidate.paper) ||
    typeof candidate.caption !== "string" ||
    /[\r\n]/.test(candidate.caption) ||
    candidate.caption.length > BOOTH_CAPTION_MAX ||
    !isBoothFocus(candidate.focus) ||
    (candidate.experience !== undefined &&
      !isBoothExperience(candidate.experience))
  ) {
    return null;
  }
  const settings: BoothSettings = {
    style: candidate.style,
    paper: candidate.paper,
    caption: candidate.caption,
    focus: [candidate.focus[0], candidate.focus[1], candidate.focus[2]],
  };
  if (candidate.experience !== undefined) {
    settings.experience = candidate.experience;
  }
  return settings;
}

/** Resolve the recipient experience; old booth records default to vintage. */
export function boothExperience(
  booth: BoothSettings | null | undefined,
): BoothExperience {
  return booth?.experience ?? "vintage";
}

/** The booth is active only for exactly three photos; everything else is waterfall. */
export function activeBooth(wish: {
  photos: readonly unknown[];
  booth?: unknown;
}): BoothSettings | null {
  if (wish.photos.length !== 3) return null;
  return sanitizeBooth(wish.booth);
}

export function usesVintageBooth(wish: {
  photos: readonly unknown[];
  booth?: unknown;
}): boolean {
  return activeBooth(wish) !== null;
}
