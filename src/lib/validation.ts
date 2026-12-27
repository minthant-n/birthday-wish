import { z } from "zod";
import { MAX_PHOTOS, MIN_PHOTOS, isAllowedMediaUrl } from "./media";
import { getMusicTrack } from "./music";
import { DEFAULT_OCCASION, OCCASION_IDS } from "./occasions";
import { BOOTH_CAPTION_MAX } from "./booth/settings";
import type {
  BoothFocus,
  BoothSettings,
  Locale,
  Occasion,
  PhotoSide,
  VibeId,
  WishPhoto,
} from "./types";
import {
  BOOTH_EXPERIENCES,
  BOOTH_PAPERS,
  BOOTH_STYLES,
  FEATURED_FLOWERS,
  type FlowerGift,
} from "./types";
import { getVibeCopy } from "./vibes";

export const RECIPIENT_NAME_MAX = 60;
export const FLOWER_NOTE_MAX = 100;
export const SENDER_NAME_MAX = 60;
export const MESSAGE_MAX_CHARS = 2000;
export const PARAGRAPH_MAX_CHARS = 600;
export const MIN_PARAGRAPHS = 1;
export const MAX_PARAGRAPHS = 6;

/** Photo side pattern assigned by display index: left, right, center, … */
export const PHOTO_SIDES: readonly PhotoSide[] = [
  "left",
  "right",
  "center",
] as const;

/** Splits a message on blank lines, trims each paragraph and drops empties. */
export function splitMessageParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
}

function normalizeOptionalString(value: unknown): unknown {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? null : trimmed;
  }
  return value;
}

const messageSchema = z
  .string()
  .max(MESSAGE_MAX_CHARS)
  .superRefine((value, ctx) => {
    const paragraphs = splitMessageParagraphs(value);
    if (
      paragraphs.length < MIN_PARAGRAPHS ||
      paragraphs.length > MAX_PARAGRAPHS
    ) {
      ctx.addIssue({
        code: "custom",
        message: `message must have ${MIN_PARAGRAPHS}-${MAX_PARAGRAPHS} paragraphs`,
      });
      return;
    }
    if (paragraphs.some((p) => p.length > PARAGRAPH_MAX_CHARS)) {
      ctx.addIssue({
        code: "custom",
        message: `each paragraph must be at most ${PARAGRAPH_MAX_CHARS} characters`,
      });
    }
  });

const photoUrlSchema = z
  .string()
  .trim()
  .refine(isAllowedMediaUrl, "photo URL is not an allowed media URL");

const photoUrlsSchema = z
  .array(photoUrlSchema)
  .min(MIN_PHOTOS)
  .max(MAX_PHOTOS)
  .refine((urls) => new Set(urls).size === urls.length, "photo URLs must be unique");

const nullableMediaUrlSchema = z
  .preprocess(
    normalizeOptionalString,
    z
      .string()
      .refine(isAllowedMediaUrl, "media URL is not an allowed media URL")
      .nullable(),
  )
  .optional()
  .transform((value) => value ?? null);

const nullableMusicIdSchema = z
  .preprocess(
    normalizeOptionalString,
    z
      .string()
      .refine((id) => getMusicTrack(id) !== null, "unknown music track")
      .nullable(),
  )
  .optional()
  .transform((value) => value ?? null);

const nullableMusicUrlSchema = z
  .preprocess(
    normalizeOptionalString,
    z
      .string()
      .refine(isAllowedMediaUrl, "music URL is not an allowed media URL")
      .nullable(),
  )
  .optional()
  .transform((value) => value ?? null);

const boothFocusValueSchema = z.number().finite().min(0).max(1);

const boothSettingsSchema = z.object({
  style: z.enum(BOOTH_STYLES),
  paper: z.enum(BOOTH_PAPERS),
  caption: z
    .string()
    .trim()
    .max(BOOTH_CAPTION_MAX)
    .refine((value) => !/[\r\n]/.test(value), "caption must be one line"),
  focus: z.tuple([
    boothFocusValueSchema,
    boothFocusValueSchema,
    boothFocusValueSchema,
  ]),
  experience: z.enum(BOOTH_EXPERIENCES).optional(),
});

const nullableBoothSchema = z
  .preprocess(
    normalizeOptionalString,
    z.union([boothSettingsSchema, z.null()]).optional(),
  )
  .transform((value) => value ?? null);

/**
 * Validates the shape of a `WishInput`. Unknown keys (e.g. `friendsWishes`,
 * `songUrl`) are stripped, empty media/music values become `null`, and cover
 * membership in `photoUrls` is checked by `normalizeWishInput` so that it can
 * raise the dedicated `invalid_cover` code.
 */
export const wishInputSchema = z.object({
  booth: nullableBoothSchema,
  vibe: z.enum(["romantic", "bestie"]),
  language: z.enum(["en", "my"]),
  occasion: z.enum(OCCASION_IDS).default(DEFAULT_OCCASION),
  recipientName: z.string().trim().min(1).max(RECIPIENT_NAME_MAX),
  senderName: z
    .string()
    .trim()
    .max(SENDER_NAME_MAX)
    .optional()
    .default(""),
  message: messageSchema,
  photoUrls: photoUrlsSchema,
  videoUrl: nullableMediaUrlSchema,
  coverUrl: z
    .preprocess(normalizeOptionalString, z.string().nullable())
    .optional()
    .transform((value) => value ?? null),
  featuredFlower: z.enum(FEATURED_FLOWERS).nullish(),
  flowerNote: z.string().trim().max(FLOWER_NOTE_MAX).optional(),
  musicId: nullableMusicIdSchema,
  musicUrl: nullableMusicUrlSchema,
});

export type ParsedWishInput = z.infer<typeof wishInputSchema>;

export type WishInputErrorCode = "invalid_input" | "invalid_cover";

/** Validation failure carrying the API error code (`invalid_input` | `invalid_cover`). */
export class WishInputError extends Error {
  readonly code: WishInputErrorCode;

  constructor(code: WishInputErrorCode, message?: string) {
    super(message ?? code);
    this.name = "WishInputError";
    this.code = code;
  }
}

export interface NormalizedWishInput extends FlowerGift {
  /** Vintage booth settings; null for waterfall, legacy and non-3-photo wishes. */
  booth: BoothSettings | null;
  vibe: VibeId;
  language: Locale;
  occasion: Occasion;
  recipientName: string;
  senderName: string;
  messageParagraphs: string[];
  /** Label from `vibe.copy[language].photoLabels[i % len]`, side pattern. */
  photos: WishPhoto[];
  videoUrl: string | null;
  /** Provided cover (member of `photoUrls`) or `photoUrls[0]`. */
  coverUrl: string | null;
  musicId: string | null;
  /** Custom uploaded song URL; null when a built-in track (or nothing) is selected. */
  musicUrl: string | null;
}

/** Validates any input and maps it to the normalized wish fields. */
export function normalizeWishInput(input: unknown): NormalizedWishInput {
  const parsed = wishInputSchema.safeParse(input);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "input"}: ${issue.message}`)
      .join("; ");
    throw new WishInputError("invalid_input", details);
  }

  const data = parsed.data;

  if (data.coverUrl !== null && !data.photoUrls.includes(data.coverUrl)) {
    throw new WishInputError("invalid_cover", "coverUrl must be one of photoUrls");
  }
  if (data.musicUrl !== null && data.musicId !== null) {
    throw new WishInputError(
      "invalid_input",
      "choose either musicId or musicUrl, not both",
    );
  }

  const copy = getVibeCopy(data.vibe, data.language, data.occasion);
  const labels = copy.photoLabels;
  const photos: WishPhoto[] = data.photoUrls.map((url, index) => ({
    url,
    label: labels.length > 0 ? labels[index % labels.length] : "",
    side: PHOTO_SIDES[index % PHOTO_SIDES.length],
  }));

  const booth =
    data.booth && data.photoUrls.length === 3
      ? {
          style: data.booth.style,
          paper: data.booth.paper,
          caption: data.booth.caption,
          focus: [...data.booth.focus] as BoothFocus,
          ...(data.booth.experience !== undefined
            ? { experience: data.booth.experience }
            : {}),
        }
      : null;

  return {
    booth,
    vibe: data.vibe,
    language: data.language,
    occasion: data.occasion,
    recipientName: data.recipientName,
    senderName: data.senderName,
    messageParagraphs: splitMessageParagraphs(data.message),
    photos,
    videoUrl: data.videoUrl,
    coverUrl: data.coverUrl ?? data.photoUrls[0],
    featuredFlower: data.featuredFlower ?? null,
    flowerNote: data.flowerNote ?? "",
    musicId: data.musicUrl === null ? data.musicId : null,
    musicUrl: data.musicUrl,
  };
}
