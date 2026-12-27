import { isOccasion } from "./occasions";
import {
  BOOTH_EXPERIENCES,
  type BoothExperience,
  type Occasion,
  type VibeId,
} from "./types";

export type PhotoExperienceChoice = "waterfall" | BoothExperience;
export const PHOTO_EXPERIENCE_CHOICES = [
  "waterfall",
  ...BOOTH_EXPERIENCES,
] as const;

type QueryValue = string | string[] | undefined;

/** Validated `/create` query preselects; unknown or repeated values are ignored. */
export function parseVibeQuery(value: QueryValue): VibeId | undefined {
  return value === "romantic" || value === "bestie" ? value : undefined;
}

export function parseOccasionQuery(value: QueryValue): Occasion | undefined {
  return isOccasion(value) ? value : undefined;
}

export function parseExperienceQuery(
  value: QueryValue,
): PhotoExperienceChoice | undefined {
  return typeof value === "string" &&
    (PHOTO_EXPERIENCE_CHOICES as readonly string[]).includes(value)
    ? (value as PhotoExperienceChoice)
    : undefined;
}
