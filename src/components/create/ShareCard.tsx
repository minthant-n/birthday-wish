"use client";

import {
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { UiCopy } from "../../lib/i18n";
import { formatUiCopy } from "../../lib/i18n";
import {
  renderShareCard,
  SHARE_CARD_SIZES,
  shareCardFileName,
  type ShareCardFormat,
} from "../../lib/share-card";
import type { VibeId } from "../../lib/types";
import { getVibe } from "../../lib/vibes";

interface ShareCardProps {
  shareUrl: string;
  slug: string;
  recipientName: string;
  coverUrl: string | null;
  vibe: VibeId;
  title: string;
  t: UiCopy;
}

const FORMATS: readonly ShareCardFormat[] = ["story", "portrait"];
const noopSubscribe = () => () => {};
const getServerSnapshot = () => false;

function canShareCardFile(): boolean {
  if (
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function"
  ) {
    return false;
  }
  try {
    return navigator.canShare({
      files: [new File(["card"], "wishbooth-card.png", { type: "image/png" })],
    });
  } catch {
    return false;
  }
}

type CardResult =
  | {
      key: string;
      status: "ready";
      blob: Blob;
      previewUrl: string;
      photoIncluded: boolean;
    }
  | { key: string; status: "error" };

export default function ShareCard({
  shareUrl,
  slug,
  recipientName,
  coverUrl,
  vibe,
  title,
  t,
}: ShareCardProps) {
  const headingId = useId();
  const [format, setFormat] = useState<ShareCardFormat>("story");
  const [result, setResult] = useState<CardResult | null>(null);
  const [shareFailed, setShareFailed] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);
  const fileShareSupported = useSyncExternalStore(
    noopSubscribe,
    canShareCardFile,
    getServerSnapshot,
  );

  const palette = getVibe(vibe).colors;
  const eyebrow = t.shareCardEyebrow;
  const scan = t.shareCardScan;
  const brand = t.appName;
  const copy = useMemo(() => ({ eyebrow, scan, brand }), [eyebrow, scan, brand]);
  const key = `${format}|${shareUrl}|${recipientName}|${coverUrl ?? ""}|${vibe}|${eyebrow}|${scan}|${brand}`;

  useEffect(() => {
    let active = true;
    let previewUrl: string | null = null;
    renderShareCard({
      format,
      shareUrl,
      recipientName,
      coverUrl,
      palette,
      copy,
    })
      .then(({ blob, photoIncluded }) => {
        if (!active) return;
        previewUrl = URL.createObjectURL(blob);
        setResult({
          key,
          status: "ready",
          blob,
          previewUrl,
          photoIncluded,
        });
      })
      .catch(() => {
        if (active) setResult({ key, status: "error" });
      });
    return () => {
      active = false;
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [
    format,
    shareUrl,
    recipientName,
    coverUrl,
    palette,
    copy,
    key,
  ]);

  const current =
    result?.key === key && result.status === "ready" ? result : null;
  const failed = result?.key === key && result.status === "error";

  const cardFile = () => {
    if (!current) return null;
    return new File([current.blob], shareCardFileName(slug, format), {
      type: "image/png",
    });
  };

  const handleFormat = (next: ShareCardFormat) => {
    setFormat(next);
    setShareFailed(false);
    setDownloadFailed(false);
  };

  const handleDownload = () => {
    const file = cardFile();
    if (!file) return;
    setDownloadFailed(false);
    try {
      const href = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = href;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      setDownloadFailed(true);
    }
  };

  const handleShare = async () => {
    const file = cardFile();
    if (!file || !fileShareSupported) return;
    setShareFailed(false);
    try {
      await navigator.share({ title, files: [file] });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setShareFailed(true);
    }
  };

  const size = SHARE_CARD_SIZES[format];

  return (
    <section
      className="create-form__success-card create-form__share-card"
      aria-labelledby={headingId}
    >
      <div className="create-form__success-card-head">
        <h3 id={headingId}>{t.shareCardHeading}</h3>
        <p className="create-form__success-help">{t.shareCardHelp}</p>
      </div>

      <div
        className="create-form__share-card-preview"
        data-format={format}
      >
        {current ? (
          <img
            className="create-form__share-card-image"
            src={current.previewUrl}
            alt={formatUiCopy(t.shareCardPreviewAlt, { name: recipientName })}
            width={size.width}
            height={size.height}
          />
        ) : failed ? (
          <p className="create-form__share-card-error" role="alert">
            {t.shareCardError}
          </p>
        ) : (
          <p className="create-form__share-card-loading" role="status">
            {t.shareCardGenerating}
          </p>
        )}
      </div>

      <div
        className="create-form__share-card-format"
        role="group"
        aria-label={t.shareCardFormatLabel}
      >
        {FORMATS.map((option) => (
          <button
            key={option}
            type="button"
            className={`create-form__share-card-option${format === option ? " is-active" : ""}`}
            aria-pressed={format === option}
            onClick={() => handleFormat(option)}
          >
            {option === "story" ? t.shareCardStory : t.shareCardPortrait}
          </button>
        ))}
      </div>

      {current && (
        <>
          <div className="create-form__share-card-actions">
            <button
              type="button"
              className="create-form__button create-form__button--primary"
              onClick={handleDownload}
            >
              {t.shareCardDownload}
            </button>
            {fileShareSupported && (
              <button
                type="button"
                className="create-form__button"
                onClick={handleShare}
              >
                {t.shareCardShare}
              </button>
            )}
          </div>
          {!fileShareSupported || shareFailed ? (
            <p className="create-form__share-card-note" role="status">
              {t.shareCardFallback}
            </p>
          ) : null}
          {downloadFailed ? (
            <p className="create-form__share-card-note" role="alert">
              {t.errorGeneric}
            </p>
          ) : null}
          {!current.photoIncluded ? (
            <p className="create-form__share-card-note" role="status">
              {t.shareCardPhotoFallback}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
