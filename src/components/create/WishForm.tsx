"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ChangeEvent } from "react";
import Link from "next/link";
import { BouquetArt } from "../BloomingFlower";
import WishExperience from "../WishExperience";
import BoothStripEditor from "./BoothStripEditor";
import ShareCard from "./ShareCard";
import ShareQr from "./ShareQr";
import { takeBoothHandoff } from "../../lib/booth/handoff";
import type { PhotoExperienceChoice } from "../../lib/create-query";
import { BOOTH_CAPTION_MAX, sanitizeBooth } from "../../lib/booth/settings";
import {
  compressImage,
  validateAudioFile,
  validateVideoFile,
} from "../../lib/image-compress";
import {
  formatUiCopy,
  getOccasionLabel,
  getShareTitleCopy,
  type UiCopy,
} from "../../lib/i18n";
import {
  AUDIO_MAX_BYTES,
  AUDIO_MAX_SECONDS,
  AUDIO_TYPES,
  MAX_PHOTOS,
  MIN_PHOTOS,
  PHOTO_TYPES,
  VIDEO_TYPES,
} from "../../lib/media";
import { getTracksForVibe, type MusicTrack } from "../../lib/music";
import {
  DEFAULT_OCCASION,
  normalizeOccasion,
  OCCASION_IDS,
} from "../../lib/occasions";
import type {
  BoothExperience,
  BoothFocus,
  BoothPaper,
  BoothSettings,
  BoothStyle,
  Locale,
  Occasion,
  VibeId,
  Wish,
  WishInput,
} from "../../lib/types";
import {
  BOOTH_EXPERIENCES,
  FEATURED_FLOWERS,
  type FeaturedFlower,
} from "../../lib/types";
import { useUiLocale } from "../../lib/use-ui-locale";
import {
  FLOWER_NOTE_MAX,
  MAX_PARAGRAPHS,
  MESSAGE_MAX_CHARS,
  PARAGRAPH_MAX_CHARS,
  PHOTO_SIDES,
  RECIPIENT_NAME_MAX,
  SENDER_NAME_MAX,
  splitMessageParagraphs,
} from "../../lib/validation";
import {
  getStarterMessages,
  getVibe,
  getVibeCopy,
  VIBE_IDS,
} from "../../lib/vibes";
import {
  responseErrorCode,
  UploadClientError,
  uploadMedia,
} from "../../lib/upload-client";
import "./WishForm.scss";

export type WishFormProps =
  | {
      mode: "create";
      initialVibe?: VibeId;
      initialOccasion?: Occasion;
      initialExperience?: PhotoExperienceChoice;
    }
  | { mode: "edit"; initialWish: Wish; manageToken: string };

interface PhotoItem {
  id: string;
  file: File | null;
  objectUrl: string | null;
  existingUrl?: string;
  previewUrl: string;
}

interface ClipItem {
  file: File | null;
  objectUrl: string | null;
  existingUrl?: string;
  previewUrl: string;
}

interface CustomMusicItem {
  file: File | null;
  objectUrl: string | null;
  existingUrl?: string;
  name: string;
  durationSeconds: number | null;
  previewUrl: string;
}

const CUSTOM_AUDIO_TRACK_ID = "__custom_audio__";

function formatAudioDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function customMusicNameFromUrl(url: string): string {
  try {
    const raw = url.split("/").pop() || "music";
    return decodeURIComponent(raw).replace(/\.[a-z0-9]+$/i, "");
  } catch {
    return "music";
  }
}

interface PublishResult {
  slug: string;
  manageToken: string;
  shareUrl: string;
  manageUrl: string;
}

interface ManagedEntry {
  slug: string;
  manageToken: string;
  createdAt: string;
}

class PublishApiError extends Error {
  readonly code: string;

  constructor(code: string) {
    super(code);
    this.name = "PublishApiError";
    this.code = code;
  }
}

const MANAGED_KEY = "wishbooth:managed";

const noopSubscribe = () => () => {};
const getNativeShareSnapshot = () => typeof navigator.share === "function";
const getNativeShareServerSnapshot = () => false;

function saveManagedEntry(slug: string, manageToken: string): void {
  try {
    const raw = window.localStorage.getItem(MANAGED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const entries: ManagedEntry[] = Array.isArray(parsed)
      ? parsed.filter((item): item is ManagedEntry => {
          if (!item || typeof item !== "object") return false;
          const candidate = item as Partial<ManagedEntry>;
          return (
            typeof candidate.slug === "string" &&
            typeof candidate.manageToken === "string"
          );
        })
      : [];
    entries.push({ slug, manageToken, createdAt: new Date().toISOString() });
    window.localStorage.setItem(MANAGED_KEY, JSON.stringify(entries));
  } catch {
    // localStorage is a convenience only; publishing still succeeds.
  }
}

function removeManagedEntry(manageToken: string): void {
  try {
    const raw = window.localStorage.getItem(MANAGED_KEY);
    if (!raw) return;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    const remaining = parsed.filter((item) => {
      if (!item || typeof item !== "object") return true;
      const candidate = item as Partial<ManagedEntry>;
      return candidate.manageToken !== manageToken;
    });
    window.localStorage.setItem(MANAGED_KEY, JSON.stringify(remaining));
  } catch {
    // localStorage is a convenience only; deletion still succeeds.
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the textarea fallback.
  }
  try {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(field);
    return copied;
  } catch {
    return false;
  }
}

function photoErrorMessage(error: unknown, t: UiCopy): string {
  const code = error instanceof Error ? error.message : "";
  if (code === "unsupported_image") return t.errorUnsupportedImage;
  return t.errorGeneric;
}

function videoErrorMessage(error: unknown, t: UiCopy): string {
  const code = error instanceof Error ? error.message : "";
  if (code === "video_too_large") return t.errorVideoTooLarge;
  if (code === "video_too_long") return t.errorVideoTooLong;
  if (code === "unsupported_video") return t.errorUnsupportedVideo;
  return t.errorGeneric;
}

function friendlyErrorMessage(code: string, t: UiCopy): string {
  switch (code) {
    case "rate_limited":
      return t.errorRateLimited;
    case "invalid_input":
      return t.errorInvalidInput;
    case "invalid_cover":
      return t.errorInvalidCover;
    case "store_unconfigured":
      return t.errorStoreUnconfigured;
    case "server_error":
      return t.errorServer;
    case "file_too_large":
      return t.errorFileTooLarge;
    case "unsupported_type":
      return t.errorUnsupportedType;
    case "invalid_upload":
      return t.errorInvalidUpload;
    case "errorUploadFailed":
      return t.errorUploadFailed;
    case "errorUploadUnconfigured":
      return t.errorUploadUnconfigured;
    case "errorNetwork":
      return t.errorNetwork;
    case "errorInvalidUpload":
      return t.errorInvalidUpload;
    case "not_found":
    case "http_404":
      return t.errorManageNotFound;
    case "audio_too_large":
      return formatUiCopy(t.errorAudioTooLarge, {
        mb: AUDIO_MAX_BYTES / (1024 * 1024),
      });
    case "audio_too_long":
      return formatUiCopy(t.errorAudioTooLong, {
        seconds: AUDIO_MAX_SECONDS,
      });
    case "unsupported_audio":
      return t.errorUnsupportedAudio;
    default:
      return t.errorGeneric;
  }
}

export default function WishForm(props: WishFormProps) {
  const isEdit = props.mode === "edit";
  const initialWish = props.mode === "edit" ? props.initialWish : null;
  const initialBooth = initialWish ? sanitizeBooth(initialWish.booth) : null;
  const initialVibe =
    props.mode === "create" ? (props.initialVibe ?? "romantic") : null;
  const initialOccasion =
    props.mode === "create" ? props.initialOccasion : undefined;
  const initialExperience =
    props.mode === "create" ? props.initialExperience : undefined;
  const initialBoothExperience =
    initialExperience && initialExperience !== "waterfall"
      ? initialExperience
      : null;
  const manageToken = props.mode === "edit" ? props.manageToken : "";
  const { locale, t } = useUiLocale();

  const steps = [
    t.stepWho,
    t.stepMessage,
    t.stepPhotos,
    t.stepMusic,
    t.stepReview,
  ];
  const [step, setStep] = useState(0);
  const [maxVisitedStep, setMaxVisitedStep] = useState(0);

  const [recipientName, setRecipientName] = useState(
    initialWish?.recipientName ?? "",
  );
  const [senderName, setSenderName] = useState(initialWish?.senderName ?? "");
  const [vibe, setVibe] = useState<VibeId>(
    initialWish?.vibe ?? initialVibe ?? "romantic",
  );
  const [occasion, setOccasion] = useState<Occasion>(() =>
    normalizeOccasion(initialWish?.occasion ?? initialOccasion),
  );
  const [wishLanguageOverride, setWishLanguageOverride] = useState<Locale | null>(
    initialWish?.language ?? null,
  );
  const language = wishLanguageOverride ?? locale;
  const [message, setMessage] = useState(
    initialWish?.messageParagraphs.join("\n\n") ?? "",
  );
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);

  const [photos, setPhotos] = useState<PhotoItem[]>(() =>
    (initialWish?.photos ?? []).map((photo, index) => ({
      id: `existing-${index}`,
      file: null,
      objectUrl: null,
      existingUrl: photo.url,
      previewUrl: photo.url,
    })),
  );
  const [coverIndex, setCoverIndex] = useState(() => {
    const urls = initialWish?.photos.map((photo) => photo.url) ?? [];
    const index = initialWish?.coverUrl ? urls.indexOf(initialWish.coverUrl) : -1;
    return index >= 0 ? index : 0;
  });
  const [boothEnabled, setBoothEnabled] = useState(
    Boolean(initialBoothExperience) ||
      (Boolean(initialBooth) && (initialWish?.photos.length ?? 0) === 3),
  );
  const [boothExperience, setBoothExperience] = useState<BoothExperience>(
    initialBoothExperience ??
      initialBooth?.experience ??
      "vintage",
  );
  const [boothStyle, setBoothStyle] = useState<BoothStyle>(
    initialBooth?.style ?? "classic",
  );
  const [boothPaper, setBoothPaper] = useState<BoothPaper>(
    initialBooth?.paper ?? "cream",
  );
  const [boothCaption, setBoothCaption] = useState(initialBooth?.caption ?? "");
  const [boothFocus, setBoothFocus] = useState<BoothFocus>(
    initialBooth?.focus ?? [0.5, 0.5, 0.5],
  );
  const [boothCaptionFits, setBoothCaptionFits] = useState(true);
  const [clip, setClip] = useState<ClipItem | null>(() =>
    initialWish?.videoUrl
      ? {
          file: null,
          objectUrl: null,
          existingUrl: initialWish.videoUrl,
          previewUrl: initialWish.videoUrl,
        }
      : null,
  );
  const [featuredFlower, setFeaturedFlower] = useState<FeaturedFlower | null>(initialWish?.featuredFlower ?? null);
  const [flowerNote, setFlowerNote] = useState(initialWish?.flowerNote ?? "");
  const [musicId, setMusicId] = useState<string | null>(
    initialWish?.musicId ?? null,
  );
  const [customMusic, setCustomMusic] = useState<CustomMusicItem | null>(() => {
    const url = initialWish?.musicUrl ?? null;
    if (!url) return null;
    return {
      file: null,
      objectUrl: null,
      existingUrl: url,
      name: customMusicNameFromUrl(url),
      durationSeconds: null,
      previewUrl: url,
    };
  });
  const [validatingAudio, setValidatingAudio] = useState(false);

  const [compressing, setCompressing] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorAction, setErrorAction] = useState<"save" | "delete" | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [success, setSuccess] = useState<PublishResult | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [copiedKind, setCopiedKind] = useState<"share" | "manage" | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const nativeShareSupported = useSyncExternalStore(
    noopSubscribe,
    getNativeShareSnapshot,
    getNativeShareServerSnapshot,
  );

  const objectUrlsRef = useRef<string[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const handoffConsumedRef = useRef(false);
  const experienceTouchedRef = useRef(false);
  const tRef = useRef(t);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    const audio = audioRef.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      audio?.pause();
    };
  }, []);

  useEffect(() => {
    if (isEdit || handoffConsumedRef.current) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (handoffConsumedRef.current) return;
      handoffConsumedRef.current = true;
      const draft = takeBoothHandoff();
      if (!draft) return;
      void (async () => {
        setCompressing(true);
        const added: PhotoItem[] = [];
        const errors: string[] = [];
        for (let i = 0; i < draft.photos.length; i++) {
          try {
            const file = new File([draft.photos[i]], `booth-photo-${i + 1}.jpg`, {
              type: "image/jpeg",
            });
            const compressed = await compressImage(file);
            if (!active) return;
            const objectUrl = URL.createObjectURL(compressed);
            objectUrlsRef.current.push(objectUrl);
            added.push({
              id: `photo-booth-${i}-${Date.now()}`,
              file: compressed,
              objectUrl,
              previewUrl: objectUrl,
            });
          } catch (error) {
            errors.push(photoErrorMessage(error, tRef.current));
          }
        }
        if (!active) return;
        if (added.length > 0) {
          setPhotos(added);
          setCoverIndex(0);
          if (added.length === 3) {
            experienceTouchedRef.current = true;
            setBoothEnabled(true);
            setBoothExperience(draft.booth.experience ?? "vintage");
            setBoothStyle(draft.booth.style);
            setBoothPaper(draft.booth.paper);
            setBoothCaption(draft.booth.caption);
            setBoothFocus(draft.booth.focus);
            setBoothCaptionFits(true);
          }
        }
        if (errors.length > 0) setMediaError(errors.join(" "));
        setCompressing(false);
      })();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [isEdit]);

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen]);

  const vibeConfig = getVibe(vibe);
  const vibeCopy = getVibeCopy(vibe, language, occasion);
  const starterMessages = getStarterMessages(vibe, language, occasion);
  const paragraphs = useMemo(
    () => splitMessageParagraphs(message),
    [message],
  );
  const tracks = getTracksForVibe(vibe);
  const selectedTrack = tracks.find((track) => track.id === musicId) ?? null;
  const activeBoothSettings: BoothSettings | null = useMemo(() => {
    if (!boothEnabled || photos.length !== 3) return null;
    return {
      style: boothStyle,
      paper: boothPaper,
      caption: boothCaption.trim(),
      focus: boothFocus,
      experience: boothExperience,
    };
  }, [
    boothEnabled,
    photos.length,
    boothExperience,
    boothStyle,
    boothPaper,
    boothCaption,
    boothFocus,
  ]);
  const boothPhotoUrls = useMemo(
    () => photos.map((photo) => photo.previewUrl),
    [photos],
  );

  const draftWish: Wish = useMemo(() => {
    const now = new Date().toISOString();
    return {
      slug: "preview",
      booth: activeBoothSettings,
      vibe,
      language,
      occasion,
      recipientName: recipientName.trim() || t.previewRecipientName,
      senderName: senderName.trim(),
      messageParagraphs: paragraphs,
      photos: photos.map((photo, index) => ({
        url: photo.previewUrl,
        label: vibeCopy.photoLabels[index % vibeCopy.photoLabels.length] ?? "",
        side: PHOTO_SIDES[index % PHOTO_SIDES.length],
      })),
      videoUrl: clip?.previewUrl ?? null,
      coverUrl: photos[coverIndex]?.previewUrl ?? photos[0]?.previewUrl ?? null,
      featuredFlower,
      flowerNote: flowerNote.trim(),
      musicId: customMusic ? null : musicId,
      musicUrl: customMusic?.previewUrl ?? null,
      createdAt: now,
      updatedAt: now,
    };
  }, [
    activeBoothSettings,
    vibe,
    language,
    occasion,
    recipientName,
    senderName,
    paragraphs,
    photos,
    vibeCopy,
    clip,
    coverIndex,
    featuredFlower,
    flowerNote,
    musicId,
    customMusic,
    t.previewRecipientName,
  ]);

  const revokeObjectUrl = (objectUrl: string | null) => {
    if (!objectUrl) return;
    URL.revokeObjectURL(objectUrl);
    objectUrlsRef.current = objectUrlsRef.current.filter(
      (url) => url !== objectUrl,
    );
  };

  const validateStep = (index: number): string | null => {
    if (index === 0) {
      const name = recipientName.trim();
      if (name.length === 0) return t.errorRecipientRequired;
      if (name.length > RECIPIENT_NAME_MAX) return t.errorRecipientTooLong;
      if (senderName.trim().length > SENDER_NAME_MAX) {
        return t.errorSenderTooLong;
      }
      return null;
    }
    if (index === 1) {
      if (message.trim().length === 0 || paragraphs.length === 0) {
        return t.errorMessageRequired;
      }
      if (message.length > MESSAGE_MAX_CHARS) return t.errorMessageTooLong;
      if (paragraphs.length > MAX_PARAGRAPHS) {
        return t.errorMessageTooManyParagraphs;
      }
      if (paragraphs.some((paragraph) => paragraph.length > PARAGRAPH_MAX_CHARS)) {
        return t.errorParagraphTooLong;
      }
      return null;
    }
    if (index === 2) {
      if (photos.length < MIN_PHOTOS) {
        return formatUiCopy(t.errorPhotosMin, { min: MIN_PHOTOS });
      }
      if (photos.length > MAX_PHOTOS) {
        return formatUiCopy(t.errorPhotosMax, { max: MAX_PHOTOS });
      }
      if (activeBoothSettings) {
        if (activeBoothSettings.caption.length > BOOTH_CAPTION_MAX) {
          return formatUiCopy(t.boothCaptionMax, { max: BOOTH_CAPTION_MAX });
        }
        if (!boothCaptionFits) return t.boothCaptionLong;
      }
      return null;
    }
    return null;
  };

  const goToStep = (target: number) => {
    setStep(target);
    setMaxVisitedStep((previous) => Math.max(previous, target));
    setStepError(null);
    setMediaError(null);
    setReplaceIndex(null);
  };

  const goNext = () => {
    const validationError = validateStep(step);
    if (validationError) {
      setStepError(validationError);
      return;
    }
    goToStep(Math.min(step + 1, steps.length - 1));
  };

  const handlePhotoInput = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    setStepError(null);
    setMediaError(null);
    if (photos.length + files.length > MAX_PHOTOS) {
      setMediaError(formatUiCopy(t.errorPhotosMax, { max: MAX_PHOTOS }));
      return;
    }

    setCompressing(true);
    const added: PhotoItem[] = [];
    const errors: string[] = [];
    for (const file of files) {
      try {
        const compressed = await compressImage(file);
        const objectUrl = URL.createObjectURL(compressed);
        objectUrlsRef.current.push(objectUrl);
        added.push({
          id: `photo-${Date.now()}-${added.length}`,
          file: compressed,
          objectUrl,
          previewUrl: objectUrl,
        });
      } catch (compressionError) {
        errors.push(photoErrorMessage(compressionError, t));
      }
    }
    setCompressing(false);
    if (added.length > 0) {
      const nextCount = photos.length + added.length;
      if (nextCount !== 3) {
        setBoothEnabled(false);
      } else if (initialBoothExperience && !experienceTouchedRef.current) {
        setBoothEnabled(true);
        setBoothExperience(initialBoothExperience);
      }
      setPhotos((previous) => [...previous, ...added]);
    }
    if (errors.length > 0) setMediaError(errors.join(" "));
  };

  const removePhoto = (index: number) => {
    const removed = photos[index];
    revokeObjectUrl(removed?.objectUrl ?? null);
    const next = photos.filter((_, itemIndex) => itemIndex !== index);
    if (next.length !== 3) {
      setBoothEnabled(false);
    } else if (initialBoothExperience && !experienceTouchedRef.current) {
      setBoothEnabled(true);
      setBoothExperience(initialBoothExperience);
    }
    setBoothFocus((previous) => {
      const shifted = [...previous];
      shifted.splice(index, 1);
      shifted.push(0.5);
      return [shifted[0], shifted[1], shifted[2]] as BoothFocus;
    });
    setPhotos(next);
    setCoverIndex((current) => {
      if (next.length === 0) return 0;
      if (index < current) return current - 1;
      if (index === current) return Math.min(current, next.length - 1);
      return current;
    });
    setStepError(null);
    setMediaError(null);
  };

  const handleClipInput = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setMediaError(null);
    try {
      await validateVideoFile(file);
      if (clip) revokeObjectUrl(clip.objectUrl);
      const objectUrl = URL.createObjectURL(file);
      objectUrlsRef.current.push(objectUrl);
      setClip({ file, objectUrl, previewUrl: objectUrl });
    } catch (validationError) {
      setMediaError(videoErrorMessage(validationError, t));
    }
  };

  const removeClip = () => {
    if (clip) revokeObjectUrl(clip.objectUrl);
    setClip(null);
    setMediaError(null);
  };

  const applyStarterMessage = (index: number) => {
    const starter = starterMessages[index] ?? "";
    if (message.trim().length > 0) {
      setReplaceIndex(index);
      return;
    }
    setMessage(starter);
    setStepError(null);
  };

  const confirmStarterReplace = () => {
    if (replaceIndex === null) return;
    setMessage(starterMessages[replaceIndex] ?? "");
    setReplaceIndex(null);
    setStepError(null);
  };

  const toggleTrackPreview = (track: MusicTrack) => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playingTrackId === track.id) {
      audio.pause();
      setPlayingTrackId(null);
      return;
    }
    audio.pause();
    audio.src = track.url;
    audio.currentTime = 0;
    void audio
      .play()
      .then(() => setPlayingTrackId(track.id))
      .catch(() => setPlayingTrackId(null));
  };

  const stopCustomPreview = () => {
    if (playingTrackId === CUSTOM_AUDIO_TRACK_ID) {
      audioRef.current?.pause();
      setPlayingTrackId(null);
    }
  };

  const selectMusicChoice = (id: string | null) => {
    if (customMusic) {
      if (customMusic.objectUrl) revokeObjectUrl(customMusic.objectUrl);
      stopCustomPreview();
      setCustomMusic(null);
    }
    setMusicId(id);
  };

  const removeCustomMusic = () => {
    if (customMusic?.objectUrl) revokeObjectUrl(customMusic.objectUrl);
    stopCustomPreview();
    setCustomMusic(null);
    setMediaError(null);
  };

  const toggleCustomPreview = () => {
    const audio = audioRef.current;
    if (!audio || !customMusic) return;
    if (playingTrackId === CUSTOM_AUDIO_TRACK_ID) {
      audio.pause();
      setPlayingTrackId(null);
      return;
    }
    audio.pause();
    audio.src = customMusic.previewUrl;
    audio.currentTime = 0;
    void audio
      .play()
      .then(() => setPlayingTrackId(CUSTOM_AUDIO_TRACK_ID))
      .catch(() => setPlayingTrackId(null));
  };

  const handleAudioInput = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setMediaError(null);
    setStepError(null);
    setValidatingAudio(true);
    try {
      const { durationSeconds } = await validateAudioFile(file);
      if (customMusic?.objectUrl) revokeObjectUrl(customMusic.objectUrl);
      stopCustomPreview();
      const objectUrl = URL.createObjectURL(file);
      objectUrlsRef.current.push(objectUrl);
      setMusicId(null);
      setCustomMusic({
        file,
        objectUrl,
        name: file.name.replace(/\.[^.]+$/, "") || "music",
        durationSeconds,
        previewUrl: objectUrl,
      });
    } catch (audioError) {
      const code = audioError instanceof Error ? audioError.message : "";
      if (code === "audio_too_large") {
        setMediaError(
          formatUiCopy(t.errorAudioTooLarge, {
            mb: AUDIO_MAX_BYTES / (1024 * 1024),
          }),
        );
      } else if (code === "audio_too_long") {
        setMediaError(
          formatUiCopy(t.errorAudioTooLong, {
            seconds: AUDIO_MAX_SECONDS,
          }),
        );
      } else {
        setMediaError(t.errorUnsupportedAudio);
      }
    } finally {
      setValidatingAudio(false);
    }
  };

  const uploadPhotosAndClip = async (): Promise<{
    photoUrls: string[];
    videoUrl: string | null;
    musicUrl: string | null;
  }> => {
    const photoUrls: string[] = [];
    for (let i = 0; i < photos.length; i++) {
      const item = photos[i];
      if (item.existingUrl) {
        photoUrls.push(item.existingUrl);
        continue;
      }
      if (!item.file) throw new UploadClientError("errorUploadFailed");
      setProgressText(
        formatUiCopy(t.uploadingPhoto, {
          current: i + 1,
          total: photos.length,
        }),
      );
      photoUrls.push(await uploadMedia(item.file, "photo"));
    }
    let videoUrl: string | null = clip?.existingUrl ?? null;
    if (clip?.file) {
      setProgressText(t.uploadingClip);
      videoUrl = await uploadMedia(clip.file, "video");
    }
    let musicUrl: string | null = customMusic?.existingUrl ?? null;
    if (customMusic?.file) {
      setProgressText(t.uploadingMusic);
      musicUrl = await uploadMedia(customMusic.file, "audio");
    }
    return { photoUrls, videoUrl, musicUrl };
  };

  const handlePublish = async () => {
    for (let index = 0; index < steps.length - 1; index++) {
      const validationError = validateStep(index);
      if (validationError) {
        goToStep(index);
        setStepError(validationError);
        return;
      }
    }

    setPublishing(true);
    setError(null);
    setErrorAction(null);
    setStepError(null);
    setProgressText(isEdit ? t.saving : t.creatingWish);
    try {
      const { photoUrls, videoUrl, musicUrl } = await uploadPhotosAndClip();
      setProgressText(isEdit ? t.saving : t.creatingWish);
      const input: WishInput = {
        booth: activeBoothSettings,
        vibe,
        language,
        occasion,
        recipientName: recipientName.trim(),
        senderName: senderName.trim(),
        message,
        photoUrls,
        videoUrl,
        coverUrl: photoUrls[coverIndex] ?? photoUrls[0] ?? null,
        featuredFlower,
        flowerNote: flowerNote.trim(),
        musicId: musicUrl ? null : musicId,
        musicUrl,
      };
      const endpoint = isEdit
        ? `/api/manage/${encodeURIComponent(manageToken)}`
        : "/api/wishes";
      let response: Response;
      try {
        response = await fetch(endpoint, {
          method: isEdit ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(input),
        });
      } catch {
        throw new PublishApiError("errorNetwork");
      }
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        throw new PublishApiError(
          responseErrorCode(body) ?? `http_${response.status}`,
        );
      }
      if (!body || typeof body !== "object") {
        throw new PublishApiError("errorGeneric");
      }
      const data = body as { slug?: unknown; manageToken?: unknown };
      const slug =
        typeof data.slug === "string" ? data.slug : (initialWish?.slug ?? null);
      const resultToken =
        typeof data.manageToken === "string"
          ? data.manageToken
          : isEdit
            ? manageToken
            : null;
      if (!slug || !resultToken) throw new PublishApiError("errorGeneric");

      if (!isEdit) saveManagedEntry(slug, resultToken);
      const origin = window.location.origin;
      setSuccess({
        slug,
        manageToken: resultToken,
        shareUrl: `${origin}/w/${slug}`,
        manageUrl: `${origin}/manage/${resultToken}`,
      });
    } catch (caught) {
      const code =
        caught instanceof PublishApiError || caught instanceof UploadClientError
          ? caught.code
          : caught instanceof Error
            ? caught.message
            : "errorGeneric";
      setErrorAction("save");
      setError(friendlyErrorMessage(code, t));
    } finally {
      setPublishing(false);
      setProgressText(null);
    }
  };

  const handleDelete = async (skipConfirm = false) => {
    if (!isEdit || (!skipConfirm && !window.confirm(t.confirmDelete))) return;
    setPublishing(true);
    setError(null);
    setErrorAction(null);
    try {
      const response = await fetch(
        `/api/manage/${encodeURIComponent(manageToken)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        throw new PublishApiError(
          responseErrorCode(body) ?? `http_${response.status}`,
        );
      }
      removeManagedEntry(manageToken);
      setDeleted(true);
    } catch (caught) {
      const code =
        caught instanceof PublishApiError
          ? caught.code
          : "errorNetwork";
      setErrorAction("delete");
      setError(friendlyErrorMessage(code, t));
    } finally {
      setPublishing(false);
    }
  };

  const handleCopy = async (kind: "share" | "manage") => {
    if (!success) return;
    const value = kind === "share" ? success.shareUrl : success.manageUrl;
    if (await copyToClipboard(value)) {
      setCopiedKind(kind);
      window.setTimeout(() => setCopiedKind(null), 2000);
    }
  };

  const handleNativeShare = async () => {
    if (!success || !nativeShareSupported) return;
    try {
      const shareTitle = getShareTitleCopy(t, occasion);
      await navigator.share({
        title: formatUiCopy(shareTitle, { name: recipientName.trim() }),
        url: success.shareUrl,
      });
    } catch {
      // Dismissed share sheet or unsupported share target; link remains visible.
    }
  };

  const resetForm = () => {
    for (const url of objectUrlsRef.current) URL.revokeObjectURL(url);
    objectUrlsRef.current = [];
    setStep(0);
    setMaxVisitedStep(0);
    setRecipientName("");
    setSenderName("");
    setVibe("romantic");
    setOccasion(DEFAULT_OCCASION);
    setWishLanguageOverride(null);
    setMessage("");
    setFeaturedFlower(null);
    setFlowerNote("");
    setReplaceIndex(null);
    setPhotos([]);
    setCoverIndex(0);
    experienceTouchedRef.current = true;
    setBoothEnabled(false);
    setBoothStyle("classic");
    setBoothPaper("cream");
    setBoothCaption("");
    setBoothFocus([0.5, 0.5, 0.5]);
    setBoothCaptionFits(true);
    setClip(null);
    setMusicId(null);
    setCustomMusic(null);
    setValidatingAudio(false);
    setCompressing(false);
    setMediaError(null);
    setStepError(null);
    setError(null);
    setErrorAction(null);
    setPublishing(false);
    setProgressText(null);
    setSuccess(null);
    setDeleted(false);
    setCopiedKind(null);
    setPreviewOpen(false);
    setPlayingTrackId(null);
  };

  if (deleted) {
    return (
      <section className="create-form create-form__success" role="status">
        <h2>{t.deletedMessage}</h2>
        {isEdit ? (
          <a
            className="create-form__button create-form__button--primary create-form__button--link"
            href="/create"
          >
            {t.deletedCreateLink}
          </a>
        ) : (
          <button
            type="button"
            className="create-form__button create-form__button--primary"
            onClick={resetForm}
          >
            {t.createAnother}
          </button>
        )}
      </section>
    );
  }

  if (success) {
    const shareTitle = formatUiCopy(getShareTitleCopy(t, occasion), {
      name: recipientName.trim(),
    });
    return (
      <section className="create-form create-form__success" role="status">
        <h2>{isEdit ? t.savedTitle : t.successTitle}</h2>
        <p className="create-form__success-lead">
          {formatUiCopy(isEdit ? t.savedBody : t.successBody, {
            name: recipientName.trim(),
          })}
        </p>

        <div className="create-form__success-card create-form__success-card--share">
          <div className="create-form__success-card-head">
            <span className="create-form__success-badge">
              {formatUiCopy(t.shareBadge, { name: recipientName.trim() })}
            </span>
            <h3>{t.shareLinkLabel}</h3>
            <p className="create-form__success-help">{t.shareLinkHelp}</p>
          </div>
          <a
            className="create-form__link"
            href={success.shareUrl}
            target="_blank"
            rel="noreferrer"
          >
            {success.shareUrl}
          </a>
          <div className="create-form__success-actions">
            {isEdit && (
              <a
                className="create-form__button create-form__button--primary create-form__button--link"
                href={success.shareUrl}
              >
                {t.viewWish}
              </a>
            )}
            <button
              type="button"
              className={
                isEdit
                  ? "create-form__button"
                  : "create-form__button create-form__button--primary"
              }
              onClick={() => handleCopy("share")}
            >
              {copiedKind === "share" ? t.copied : t.copyLink}
            </button>
            {nativeShareSupported && (
              <button
                type="button"
                className="create-form__button"
                onClick={handleNativeShare}
              >
                {t.share}
              </button>
            )}
          </div>
          <ShareQr
            shareUrl={success.shareUrl}
            slug={success.slug}
            title={shareTitle}
            t={t}
          />
        </div>

        <ShareCard
          shareUrl={success.shareUrl}
          slug={success.slug}
          recipientName={recipientName.trim()}
          coverUrl={
            photos[coverIndex]?.previewUrl ?? photos[0]?.previewUrl ?? null
          }
          vibe={vibe}
          title={shareTitle}
          t={t}
        />

        <div className="create-form__success-card create-form__success-card--manage">
          <div className="create-form__success-card-head">
            <span className="create-form__success-badge create-form__success-badge--private">
              {t.manageBadge}
            </span>
            <h3>{t.manageLinkLabel}</h3>
            <p className="create-form__success-help">
              {formatUiCopy(t.manageLinkHelp, { name: recipientName.trim() })}
            </p>
          </div>
          <div className="create-form__success-actions">
            <a
              className="create-form__button create-form__button--link"
              href={success.manageUrl}
            >
              {t.manageOpen}
            </a>
            <button
              type="button"
              className="create-form__button"
              onClick={() => handleCopy("manage")}
            >
              {copiedKind === "manage" ? t.copied : t.copyManageLink}
            </button>
          </div>
          <p className="create-form__success-warning">
            <span aria-hidden="true">⚠</span>
            <span>{t.keepManageSafe}</span>
          </p>
        </div>

        {!isEdit && (
          <div className="create-form__success-actions create-form__success-footer">
            <button
              type="button"
              className="create-form__button"
              onClick={resetForm}
            >
              {t.createAnother}
            </button>
            <Link
              className="create-form__button create-form__button--link"
              href="/"
            >
              {t.backToHome}
            </Link>
          </div>
        )}
      </section>
    );
  }

  return (
    <>
      <form
        className="create-form"
        onSubmit={(event) => event.preventDefault()}
        noValidate
        inert={previewOpen}
      >
        <p className="create-form__step-counter">
          {formatUiCopy(t.stepCounter, {
            current: step + 1,
            total: steps.length,
          })}
        </p>
        <ol className="create-form__steps" aria-label={t.stepsLabel}>
          {steps.map((label, index) => (
            <li
              key={label}
              className={[
                index === step ? "is-active" : "",
                index < step ? "is-complete" : "",
                index <= maxVisitedStep && index !== step ? "is-visited" : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <button
                type="button"
                disabled={index > maxVisitedStep || publishing}
                aria-current={index === step ? "step" : undefined}
                onClick={() => goToStep(index)}
              >
                {index < step && (
                  <span aria-hidden="true">{"✓ "}</span>
                )}
                {label}
              </button>
            </li>
          ))}
        </ol>
        <div
          className={
            step === 2 && !isEdit
              ? "create-form__layout create-form__layout--split"
              : "create-form__layout"
          }
        >

        {step === 0 && (
          <section className="create-form__panel">
            <h2>{t.whoHeading}</h2>
            <p className="create-form__hint">{t.whoDescription}</p>
            <div className="create-form__field">
              <span className="create-form__label">{t.occasionLabel}</span>
              <div className="create-form__cards create-form__cards--compact">
                {OCCASION_IDS.map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={`create-form__card ${occasion === option ? "is-selected" : ""}`}
                    aria-pressed={occasion === option}
                    onClick={() => setOccasion(option)}
                  >
                    {getOccasionLabel(t, option)}
                  </button>
                ))}
              </div>
            </div>
            <div className="create-form__field">
              <label className="create-form__label" htmlFor="wish-recipient">
                {t.recipientLabel}
              </label>
              <input
                id="wish-recipient"
                className="create-form__input"
                type="text"
                maxLength={RECIPIENT_NAME_MAX}
                value={recipientName}
                placeholder={t.recipientPlaceholder}
                onChange={(event) => {
                  setRecipientName(event.target.value);
                  setStepError(null);
                  setError(null);
                }}
              />
            </div>
            <div className="create-form__field">
              <label className="create-form__label" htmlFor="wish-sender">
                {t.senderLabel}
              </label>
              <input
                id="wish-sender"
                className="create-form__input"
                type="text"
                maxLength={SENDER_NAME_MAX}
                value={senderName}
                placeholder={t.senderPlaceholder}
                onChange={(event) => {
                  setSenderName(event.target.value);
                  setStepError(null);
                  setError(null);
                }}
              />
              <p className="create-form__hint">
                {formatUiCopy(t.senderHint, { name: senderName.trim() || t.previewRecipientName })}
              </p>
            </div>
            <div className="create-form__field">
              <span className="create-form__label">{t.vibeLabel}</span>
              <div className="create-form__cards">
                {VIBE_IDS.map((id) => {
                  const config = getVibe(id);
                  const palette = [
                    config.colors.cream,
                    config.colors.blush,
                    config.colors.rose,
                    config.colors.gold,
                  ];
                  return (
                    <button
                      type="button"
                      key={id}
                      className={`create-form__card ${vibe === id ? "is-selected" : ""}`}
                      aria-pressed={vibe === id}
                      onClick={() => setVibe(id)}
                    >
                      <span className="create-form__card-name">
                        {config.name[language]}
                      </span>
                      <span className="create-form__card-tagline">
                        {config.tagline[language]}
                      </span>
                      <span className="create-form__dots">
                        {palette.map((color) => (
                          <span
                            key={color}
                            className="create-form__dot"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="create-form__field">
              <span className="create-form__label">{t.wishLanguageLabel}</span>
              <div className="create-form__cards create-form__cards--compact">
                {(["en", "my"] as const).map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={`create-form__card ${language === option ? "is-selected" : ""}`}
                    aria-pressed={language === option}
                    onClick={() => setWishLanguageOverride(option)}
                  >
                    {option === "en" ? t.languageEnglish : t.languageBurmese}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {step === 1 && (
          <section className="create-form__panel">
            <h2>{t.messageHeading}</h2>
            <p className="create-form__hint">{t.messageDescription}</p>
            <div className="create-form__field">
              <label className="create-form__label" htmlFor="wish-message">
                {t.messageLabel}
              </label>
              <textarea
                id="wish-message"
                className="create-form__textarea"
                rows={8}
                maxLength={MESSAGE_MAX_CHARS}
                value={message}
                placeholder={t.messagePlaceholder}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setStepError(null);
                  setError(null);
                }}
              />
              <p className="create-form__hint">
                {formatUiCopy(t.paragraphCount, {
                  count: paragraphs.length,
                  max: MAX_PARAGRAPHS,
                })}
              </p>
            </div>
            <div className="create-form__field">
              <span className="create-form__label">{t.starterHeading}</span>
              <p className="create-form__hint">{t.starterHint}</p>
              <div className="create-form__starter-list">
                {starterMessages.map((starter, index) => (
                  <button
                    type="button"
                    key={`${occasion}-${vibe}-${language}-${index}-${starter.slice(0, 16)}`}
                    className="create-form__starter"
                    onClick={() => applyStarterMessage(index)}
                  >
                    {formatUiCopy(t.starterButton, { n: index + 1 })}
                  </button>
                ))}
              </div>
              {replaceIndex !== null && (
                <div className="create-form__alert create-form__alert--confirm">
                  <p>{t.confirmReplace}</p>
                  <div className="create-form__success-actions">
                    <button
                      type="button"
                      className="create-form__button create-form__button--primary"
                      onClick={confirmStarterReplace}
                    >
                      {t.confirmReplaceYes}
                    </button>
                    <button
                      type="button"
                      className="create-form__button"
                      onClick={() => setReplaceIndex(null)}
                    >
                      {t.cancel}
                    </button>
                  </div>
                </div>
              )}
            </div>
            <fieldset className="create-form__bouquets">
              <legend className="create-form__label">{t.bouquet}</legend>
              <div>
                {[null, ...FEATURED_FLOWERS].map(kind => (
                  <label key={kind ?? "default"}>
                    <input type="radio" name="bouquet" checked={featuredFlower === kind}
                      onChange={() => setFeaturedFlower(kind)} />
                    <BouquetArt vibeId={vibe} flower={vibeConfig.colors.flower} featuredFlower={kind} />
                    {kind ? t[kind] : t.bouquetDefault}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="create-form__field">
              <label className="create-form__label" htmlFor="flower-note">{t.flowerNote}</label>
              <input id="flower-note" className="create-form__input" maxLength={FLOWER_NOTE_MAX}
                value={flowerNote} onChange={event => setFlowerNote(event.target.value)} />
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="create-form__panel">
            <h2>{t.photosHeading}</h2>
            <p className="create-form__hint">{t.photosDescription}</p>
            <div className="create-form__field">
              <div className="create-form__upload-head">
                <span className="create-form__label">{t.photosLabel}</span>
                <span
                  className={`create-form__count${photos.length > 0 ? " has-photos" : ""}`}
                >
                  {formatUiCopy(t.photosSelected, {
                    count: photos.length,
                    max: MAX_PHOTOS,
                  })}
                </span>
              </div>
              <input
                id="wish-photos-input"
                data-testid="photo-input"
                className="create-form__file-input"
                type="file"
                accept={PHOTO_TYPES.join(",")}
                multiple
                disabled={compressing || photos.length >= MAX_PHOTOS}
                onChange={handlePhotoInput}
              />
              <label
                htmlFor="wish-photos-input"
                className={`create-form__dropzone${photos.length > 0 ? " create-form__dropzone--compact" : ""}${compressing || photos.length >= MAX_PHOTOS ? " is-disabled" : ""}`}
                aria-disabled={compressing || photos.length >= MAX_PHOTOS}
              >
                <span className="create-form__dropzone-icon" aria-hidden="true">
                  {compressing ? (
                    <span className="create-form__spinner" />
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      width="24"
                      height="24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="3.5" />
                      <circle cx="8.6" cy="10" r="1.4" />
                      <path d="M21 15.2l-4.8-4.6L8 18.4" />
                    </svg>
                  )}
                </span>
                <span className="create-form__dropzone-text">
                  <span className="create-form__dropzone-title">
                    {compressing
                      ? t.compressingPhotos
                      : photos.length === 0
                        ? t.choosePhotos
                        : t.addMorePhotos}
                  </span>
                  {!compressing && photos.length < MAX_PHOTOS && (
                    <span className="create-form__dropzone-hint">
                      {t.photosUploadHint}
                    </span>
                  )}
                </span>
              </label>
              {photos.length > 0 && (
                <div className="create-form__photos">
                  {photos.map((photo, index) => (
                    <div className="create-form__photo" key={photo.id}>
                      <img
                        src={photo.previewUrl}
                        alt={formatUiCopy(vibeCopy.photoAlt, { n: index + 1 })}
                      />
                      <label className="create-form__cover">
                        <input
                          type="radio"
                          name="wish-cover"
                          checked={coverIndex === index}
                          onChange={() => setCoverIndex(index)}
                        />
                        {formatUiCopy(t.photoCoverLabel, { n: index + 1 })}
                      </label>
                      <button
                        type="button"
                        className="create-form__link-button"
                        onClick={() => removePhoto(index)}
                      >
                        {t.remove}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="create-form__field">
              <span className="create-form__label">
                {t.photoExperienceLabel}
              </span>
              {photos.length === 3 ? (
                <>
                  <div className="create-form__cards create-form__cards--compact">
                    <button
                      type="button"
                      className={`create-form__card ${!boothEnabled ? "is-selected" : ""}`}
                      aria-pressed={!boothEnabled}
                      onClick={() => {
                        experienceTouchedRef.current = true;
                        setBoothEnabled(false);
                        setStepError(null);
                      }}
                    >
                      {t.photoExperienceWaterfall}
                    </button>
                    {BOOTH_EXPERIENCES.map((id) => (
                      <button
                        key={id}
                        type="button"
                        className={`create-form__card ${boothEnabled && boothExperience === id ? "is-selected" : ""}`}
                        aria-pressed={boothEnabled && boothExperience === id}
                        onClick={() => {
                          experienceTouchedRef.current = true;
                          setBoothEnabled(true);
                          setBoothExperience(id);
                          setStepError(null);
                        }}
                      >
                        {id === "polaroid"
                          ? t.photoExperiencePolaroid
                          : id === "scrapbook"
                            ? t.photoExperienceScrapbook
                            : t.photoExperienceBooth}
                      </button>
                    ))}
                  </div>
                  {boothEnabled && (
                    <BoothStripEditor
                      photoUrls={boothPhotoUrls}
                      style={boothStyle}
                      paper={boothPaper}
                      caption={boothCaption}
                      focus={boothFocus}
                      onStyleChange={setBoothStyle}
                      onPaperChange={setBoothPaper}
                      onCaptionChange={(value) => {
                        setBoothCaption(value);
                        setStepError(null);
                      }}
                      onFocusChange={(index, value) =>
                        setBoothFocus((previous) => {
                          const next = [...previous] as BoothFocus;
                          next[index] = Math.min(1, Math.max(0, value));
                          return next;
                        })
                      }
                      onFitChange={setBoothCaptionFits}
                    />
                  )}
                </>
              ) : (
                <>
                  <div className="create-form__cards create-form__cards--compact">
                    <button
                      type="button"
                      className={`create-form__card ${!boothEnabled ? "is-selected" : ""}`}
                      aria-pressed={!boothEnabled}
                      onClick={() => {
                        experienceTouchedRef.current = true;
                        setBoothEnabled(false);
                        setStepError(null);
                      }}
                    >
                      {t.photoExperienceWaterfall}
                    </button>
                    {BOOTH_EXPERIENCES.map((id) => (
                      <button
                        key={id}
                        type="button"
                        className="create-form__card is-locked"
                        disabled
                        aria-disabled="true"
                      >
                        <span aria-hidden="true">🔒 </span>
                        {id === "polaroid"
                          ? t.photoExperiencePolaroid
                          : id === "scrapbook"
                            ? t.photoExperienceScrapbook
                            : t.photoExperienceBooth}
                      </button>
                    ))}
                  </div>
                  <p className="create-form__hint">{t.boothNeedsThree}</p>
                </>
              )}
            </div>
            <div className="create-form__field">
              <span className="create-form__label">{t.clipLabel}</span>
              {!clip && (
                <>
                  <input
                    id="wish-clip-input"
                    data-testid="clip-input"
                    className="create-form__file-input"
                    type="file"
                    accept={VIDEO_TYPES.join(",")}
                    onChange={handleClipInput}
                  />
                  <label
                    htmlFor="wish-clip-input"
                    className="create-form__dropzone create-form__dropzone--compact"
                  >
                    <span
                      className="create-form__dropzone-icon"
                      aria-hidden="true"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="22"
                        height="22"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="2.5" y="6" width="13" height="12" rx="3.5" />
                        <path d="M15.5 10.6l5.5-3.1v9l-5.5-3.1z" />
                      </svg>
                    </span>
                    <span className="create-form__dropzone-text">
                      <span className="create-form__dropzone-title">
                        {t.chooseClip}
                      </span>
                      <span className="create-form__dropzone-hint">
                        {t.clipDescription}
                      </span>
                    </span>
                  </label>
                </>
              )}
              {clip && (
                <div className="create-form__clip">
                  <span>{t.clipSelected}</span>
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    src={clip.previewUrl}
                  />
                  <button
                    type="button"
                    className="create-form__link-button"
                    onClick={removeClip}
                  >
                    {t.remove}
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {step === 2 && !isEdit && (
          <aside className="create-form__sidebar" aria-label={t.progressHeading}>
            <section className="create-form__side-card">
              <h3>{t.progressHeading}</h3>
              <ol className="create-form__progress-list">
                {steps.map((label, index) => (
                  <li
                    key={label}
                    className={
                      index === step
                        ? "is-active"
                        : index < step
                          ? "is-complete"
                          : ""
                    }
                  >
                    <button
                      type="button"
                      disabled={index > maxVisitedStep || publishing}
                      aria-current={index === step ? "step" : undefined}
                      onClick={() => goToStep(index)}
                    >
                      <span className="create-form__progress-step">
                        {index < step ? "✓" : index + 1}
                      </span>
                      <span className="create-form__progress-label">
                        {label}
                      </span>
                      {index < step && (
                        <span className="create-form__progress-edit">
                          {t.progressEdit}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ol>
            </section>
            <section className="create-form__side-card">
              <h3>{t.peekHeading}</h3>
              <p className="create-form__peek-for">
                {formatUiCopy(t.peekFor, {
                  name: recipientName.trim() || t.previewRecipientName,
                })}
              </p>
              <div className="create-form__chips">
                <span>{vibeConfig.name[language]}</span>
                <span>{getOccasionLabel(t, occasion)}</span>
                <span>
                  {language === "en" ? t.languageEnglish : t.languageBurmese}
                </span>
              </div>
              <dl className="create-form__peek-rows">
                <div>
                  <dt>{t.summaryPhotos}</dt>
                  <dd>
                    {formatUiCopy(t.photosSelected, {
                      count: photos.length,
                      max: MAX_PHOTOS,
                    })}
                    {" · "}
                    {activeBoothSettings
                      ? activeBoothSettings.experience === "polaroid"
                        ? t.photoExperiencePolaroid
                        : activeBoothSettings.experience === "scrapbook"
                          ? t.photoExperienceScrapbook
                          : t.photoExperienceBooth
                      : t.photoExperienceWaterfall}
                  </dd>
                </div>
                <div>
                  <dt>{t.summaryClip}</dt>
                  <dd>{clip ? t.yes : t.no}</dd>
                </div>
                <div>
                  <dt>{t.summaryMusic}</dt>
                  <dd>
                    {customMusic
                      ? customMusic.name
                      : selectedTrack
                        ? selectedTrack.title[language]
                        : t.noMusic}
                  </dd>
                </div>
              </dl>
              <p className="create-form__hint">{t.reviewPrivacy}</p>
            </section>
            <section className="create-form__side-card">
              <h3 className="create-form__side-eyebrow">{t.goodToKnow}</h3>
              <ul className="create-form__tips">
                <li>{t.tipCover}</li>
                <li>{t.tipSong}</li>
              </ul>
            </section>
          </aside>
        )}

        {step === 3 && (
          <section className="create-form__panel">
            <h2>{t.musicHeading}</h2>
            <p className="create-form__hint">{t.musicDescription}</p>
            <div className="create-form__tracks">
              <div
                className={`create-form__track ${musicId === null && customMusic === null ? "is-selected" : ""}`}
              >
                <label>
                  <input
                    type="radio"
                    name="wish-music"
                    checked={musicId === null && customMusic === null}
                    onChange={() => selectMusicChoice(null)}
                  />
                  {t.noMusic}
                </label>
              </div>
              {tracks.map((track) => (
                <div
                  key={track.id}
                  className={`create-form__track ${customMusic === null && musicId === track.id ? "is-selected" : ""}`}
                >
                  <label>
                    <input
                      type="radio"
                      name="wish-music"
                      checked={customMusic === null && musicId === track.id}
                      onChange={() => selectMusicChoice(track.id)}
                    />
                    {track.title[language]}
                  </label>
                  <button
                    type="button"
                    className={`create-form__play-button${playingTrackId === track.id ? " is-playing" : ""}`}
                    onClick={() => toggleTrackPreview(track)}
                    aria-label={`${playingTrackId === track.id ? t.pausePreview : t.playPreview}: ${track.title[language]}`}
                    aria-pressed={playingTrackId === track.id}
                    title={
                      playingTrackId === track.id
                        ? t.pausePreview
                        : t.playPreview
                    }
                  >
                    {playingTrackId === track.id ? (
                      <svg
                        viewBox="0 0 24 24"
                        width="16"
                        height="16"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <rect x="6" y="5" width="4" height="14" rx="1.2" />
                        <rect x="14" y="5" width="4" height="14" rx="1.2" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        width="16"
                        height="16"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.5-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5z" />
                      </svg>
                    )}
                  </button>
                </div>
              ))}
            </div>

            <div className="create-form__field create-form__custom-music">
              {customMusic ? (
                <>
                  <div className="create-form__upload-head">
                    <span className="create-form__label">
                      {t.uploadMusicTitle}
                    </span>
                    {customMusic.durationSeconds !== null && (
                      <span className="create-form__count has-photos">
                        {formatAudioDuration(customMusic.durationSeconds)}
                      </span>
                    )}
                  </div>
                  <div className="create-form__track create-form__custom-track is-selected">
                    <div className="create-form__custom-meta">
                      <span className="create-form__custom-name">
                        {customMusic.name}
                      </span>
                    </div>
                    <div className="create-form__custom-actions">
                      <button
                        type="button"
                        className={`create-form__play-button${playingTrackId === CUSTOM_AUDIO_TRACK_ID ? " is-playing" : ""}`}
                        onClick={toggleCustomPreview}
                        aria-label={`${playingTrackId === CUSTOM_AUDIO_TRACK_ID ? t.pausePreview : t.playPreview}: ${customMusic.name}`}
                        aria-pressed={
                          playingTrackId === CUSTOM_AUDIO_TRACK_ID
                        }
                        title={
                          playingTrackId === CUSTOM_AUDIO_TRACK_ID
                            ? t.pausePreview
                            : t.playPreview
                        }
                      >
                        {playingTrackId === CUSTOM_AUDIO_TRACK_ID ? (
                          <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <rect x="6" y="5" width="4" height="14" rx="1.2" />
                            <rect x="14" y="5" width="4" height="14" rx="1.2" />
                          </svg>
                        ) : (
                          <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path d="M8 5.5v13a1 1 0 0 0 1.52.85l10.5-6.5a1 1 0 0 0 0-1.7L9.52 4.65A1 1 0 0 0 8 5.5z" />
                          </svg>
                        )}
                      </button>
                      <button
                        type="button"
                        className="create-form__link-button"
                        onClick={removeCustomMusic}
                      >
                        {t.remove}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <input
                    id="wish-music-input"
                    data-testid="music-input"
                    className="create-form__file-input"
                    type="file"
                    accept={`${AUDIO_TYPES.join(",")},.mp3,.m4a,.wav,.ogg`}
                    disabled={validatingAudio}
                    onChange={handleAudioInput}
                  />
                  <label
                    htmlFor="wish-music-input"
                    className={`create-form__dropzone create-form__dropzone--compact${validatingAudio ? " is-disabled" : ""}`}
                    aria-disabled={validatingAudio}
                  >
                    <span
                      className="create-form__dropzone-icon"
                      aria-hidden="true"
                    >
                      {validatingAudio ? (
                        <span className="create-form__spinner" />
                      ) : (
                        <svg
                          viewBox="0 0 24 24"
                          width="22"
                          height="22"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M9 18V6l10-2v12" />
                          <circle cx="6.5" cy="18" r="2.5" />
                          <circle cx="16.5" cy="16" r="2.5" />
                        </svg>
                      )}
                    </span>
                    <span className="create-form__dropzone-text">
                      <span className="create-form__dropzone-title">
                        {t.uploadMusicTitle}
                      </span>
                      <span className="create-form__dropzone-hint">
                        {formatUiCopy(t.uploadMusicHint, {
                          seconds: AUDIO_MAX_SECONDS,
                          mb: AUDIO_MAX_BYTES / (1024 * 1024),
                        })}
                      </span>
                    </span>
                  </label>
                </>
              )}
            </div>
            <p className="create-form__selected-music" role="status">
              {formatUiCopy(t.selectedMusic, {
                name: customMusic
                  ? customMusic.name
                  : selectedTrack
                    ? selectedTrack.title[language]
                    : t.noMusic,
              })}
            </p>
            <audio
              ref={audioRef}
              onEnded={() => setPlayingTrackId(null)}
              preload="none"
            />
          </section>
        )}

        {step === 4 && (
          <section className="create-form__panel">
            <h2>{t.reviewHeading}</h2>
            <p className="create-form__hint">{t.reviewDescription}</p>
            <p className="create-form__peek-for create-form__review-for">
              {formatUiCopy(t.peekFor, {
                name: recipientName.trim() || t.previewRecipientName,
              })}
            </p>
            <div className="create-form__chips">
              <span>{vibeConfig.name[language]}</span>
              <span>{getOccasionLabel(t, occasion)}</span>
              <span>
                {language === "en" ? t.languageEnglish : t.languageBurmese}
              </span>
            </div>
            <dl className="create-form__summary">
              <div>
                <dt>{t.summaryRecipient}</dt>
                <dd>{recipientName.trim()}</dd>
              </div>
              {senderName.trim().length > 0 && (
                <div>
                  <dt>{t.summaryFrom}</dt>
                  <dd>{senderName.trim()}</dd>
                </div>
              )}
              <div>
                <dt>{t.summaryOccasion}</dt>
                <dd>
                  {getOccasionLabel(t, occasion)}
                </dd>
              </div>
              <div>
                <dt>{t.summaryVibe}</dt>
                <dd>{vibeConfig.name[language]}</dd>
              </div>
              <div>
                <dt>{t.summaryLanguage}</dt>
                <dd>
                  {language === "en" ? t.languageEnglish : t.languageBurmese}
                </dd>
              </div>
              <div>
                <dt>{t.summaryPhotos}</dt>
                <dd>{photos.length}</dd>
              </div>
              <div>
                <dt>{t.summaryExperience}</dt>
                <dd>
                  {activeBoothSettings
                    ? activeBoothSettings.experience === "polaroid"
                      ? t.photoExperiencePolaroid
                      : activeBoothSettings.experience === "scrapbook"
                        ? t.photoExperienceScrapbook
                        : t.photoExperienceBooth
                    : t.photoExperienceWaterfall}
                </dd>
              </div>
              <div>
                <dt>{t.summaryClip}</dt>
                <dd>{clip ? t.yes : t.no}</dd>
              </div>
              <div>
                <dt>{t.summaryMusic}</dt>
                <dd>
                  {customMusic
                    ? `${customMusic.name}${
                        customMusic.durationSeconds !== null
                          ? ` · ${formatAudioDuration(customMusic.durationSeconds)}`
                          : ""
                      }`
                    : selectedTrack
                      ? selectedTrack.title[language]
                      : t.noMusic}
                </dd>
              </div>
            </dl>
            <p className="create-form__hint create-form__review-privacy">
              {t.reviewPrivacy}
            </p>
            <button
              type="button"
              className="create-form__button"
              onClick={() => setPreviewOpen(true)}
            >
              {t.previewWish}
            </button>
          </section>
        )}

        </div>

        {(stepError || mediaError) && (
          <div className="create-form__alert" role="alert">
            {stepError ?? mediaError}
          </div>
        )}

        {error && (
          <div className="create-form__alert" role="alert">
            <strong>{t.errorTitle}: </strong>
            {error}
            <button
              type="button"
              className="create-form__link-button"
              disabled={publishing}
              onClick={() =>
                errorAction === "delete" ? handleDelete(true) : handlePublish()
              }
            >
              {t.retry}
            </button>
          </div>
        )}

        {publishing && progressText && (
          <div className="create-form__progress" role="status" aria-live="polite">
            <span className="create-form__progress-row">
              <span className="create-form__spinner" aria-hidden="true" />
              <span>{progressText}</span>
            </span>
            <span className="create-form__progress-bar" aria-hidden="true" />
          </div>
        )}

        <div className="create-form__actions">
          {step > 0 && (
            <button
              type="button"
              className="create-form__button"
              disabled={publishing}
              onClick={() => goToStep(step - 1)}
            >
              {t.back}
            </button>
          )}
          {step < steps.length - 1 ? (
            <button
              type="button"
              className="create-form__button create-form__button--primary"
              disabled={compressing || publishing}
              onClick={goNext}
            >
              {t.next}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="create-form__button create-form__button--primary"
                disabled={publishing}
                onClick={handlePublish}
              >
                {publishing
                  ? isEdit
                    ? t.saving
                    : t.publishing
                  : isEdit
                    ? t.save
                    : t.publish}
              </button>
              {isEdit && (
                <button
                  type="button"
                  className="create-form__button create-form__button--danger"
                  disabled={publishing}
                  onClick={() => handleDelete()}
                >
                  {t.delete}
                </button>
              )}
            </>
          )}
        </div>
      </form>

      {previewOpen && (
        <div
          className="create-wizard__preview-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={t.previewWish}
        >
          <button
            type="button"
            className="create-wizard__preview-close"
            onClick={() => setPreviewOpen(false)}
          >
            {t.closePreview}
          </button>
          <WishExperience wish={draftWish} preview />
        </div>
      )}
    </>
  );
}
