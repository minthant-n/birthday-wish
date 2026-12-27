"use client";

import { useEffect, useRef, useState } from "react";
import { captionFont, drawStrip, loadStripImage, papers, type StripPhoto } from "../../lib/booth/classic";
import { layouts, styles } from "../../lib/booth/layout";
import { BOOTH_CAPTION_MAX } from "../../lib/booth/settings";
import { formatUiCopy } from "../../lib/i18n";
import type { BoothFocus, BoothPaper, BoothStyle } from "../../lib/types";
import { BOOTH_PAPERS, BOOTH_STYLES } from "../../lib/types";
import { useUiLocale } from "../../lib/use-ui-locale";
import "./BoothStripEditor.scss";

interface BoothStripEditorProps {
  photoUrls: string[];
  style: BoothStyle;
  paper: BoothPaper;
  caption: string;
  focus: BoothFocus;
  onStyleChange: (style: BoothStyle) => void;
  onPaperChange: (paper: BoothPaper) => void;
  onCaptionChange: (caption: string) => void;
  onFocusChange: (index: number, focus: number) => void;
  onFitChange: (fits: boolean) => void;
}

export default function BoothStripEditor({
  photoUrls,
  style,
  paper,
  caption,
  focus,
  onStyleChange,
  onPaperChange,
  onCaptionChange,
  onFocusChange,
  onFitChange,
}: BoothStripEditorProps) {
  const { t } = useUiLocale();
  const previewRef = useRef<HTMLCanvasElement>(null);
  const thumbRefs = useRef<Array<HTMLCanvasElement | null>>([]);
  const photoKey = photoUrls.join("|");
  const [loaded, setLoaded] = useState<{
    key: string;
    images: Array<HTMLImageElement | undefined>;
  } | null>(null);
  const loadedImages = loaded?.key === photoKey ? loaded.images : null;
  const [selected, setSelected] = useState(0);
  const [overflow, setOverflow] = useState(false);
  const styleLabels: Record<BoothStyle, string> = {
    classic: t.boothClassic,
    polaroid: t.boothPolaroid,
    scrapbook: t.boothScrapbook,
    minimal: t.boothMinimal,
  };
  const paperLabels: Record<BoothPaper, string> = {
    cream: t.boothPaperCream,
    rose: t.boothPaperRose,
    sage: t.boothPaperSage,
  };

  useEffect(() => {
    let active = true;
    Promise.allSettled(photoUrls.map((url) => loadStripImage(url))).then(
      (results) => {
        if (!active) return;
        setLoaded({
          key: photoKey,
          images: results.map((result) =>
            result.status === "fulfilled" ? result.value : undefined,
          ),
        });
      },
    );
    return () => {
      active = false;
    };
  }, [photoUrls, photoKey]);

  useEffect(() => {
    if (!loadedImages) return;
    const pictures: Array<StripPhoto | undefined> = loadedImages.map(
      (image, i) => (image ? { image, focus: focus[i] ?? 0.5 } : undefined),
    );
    thumbRefs.current.forEach((thumb, i) => {
      if (!thumb) return;
      try {
        drawStrip(thumb, pictures, paper, "", styles[i]);
      } catch {
        // Thumbnail drawing is decorative; keep the editor usable.
      }
    });
  }, [loadedImages, paper, focus]);

  useEffect(() => {
    if (!loadedImages) return;
    const canvas = previewRef.current;
    if (!canvas) return;
    let active = true;
    const text = caption;
    const pictures: Array<StripPhoto | undefined> = loadedImages.map(
      (image, i) => (image ? { image, focus: focus[i] ?? 0.5 } : undefined),
    );
    document.fonts
      .load(captionFont(text, 48), text)
      .catch(() => [])
      .then(() => {
        if (!active || !previewRef.current) return;
        try {
          const fits = drawStrip(
            previewRef.current,
            pictures,
            paper,
            text,
            style,
          );
          setOverflow(!fits);
          onFitChange(fits);
        } catch {
          setOverflow(false);
          onFitChange(true);
        }
      });
    return () => {
      active = false;
    };
  }, [loadedImages, paper, caption, style, focus, onFitChange]);

  const selectedImage = loadedImages?.[selected];
  const frame = layouts[style][selected];
  const ratio = selectedImage ? selectedImage.naturalWidth / selectedImage.naturalHeight : null;
  const frameRatio = frame.width / frame.height;
  const canCrop =
    ratio !== null && Math.abs(ratio - frameRatio) > 0.001;

  return (
    <div className="booth-editor">
      <div className="booth-editor__top">
        <figure className="booth-editor__preview">
          <canvas
            ref={previewRef}
            width={1080}
            height={1920}
            aria-label={t.photoExperienceBooth}
          />
        </figure>

        <div className="booth-editor__controls">
          <div className="booth-editor__group" role="group" aria-label={t.boothStyleLabel}>
            <span className="create-form__label">{t.boothStyleLabel}</span>
            <div className="booth-editor__styles">
              {BOOTH_STYLES.map((key, i) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={style === key}
                  onClick={() => onStyleChange(key)}
                >
                  <canvas
                    ref={(node) => {
                      thumbRefs.current[i] = node;
                    }}
                    width={90}
                    height={160}
                    aria-hidden="true"
                  />
                  <span>{styleLabels[key]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="booth-editor__group" role="group" aria-label={t.boothPaperLabel}>
            <span className="create-form__label">{t.boothPaperLabel}</span>
            <div className="booth-editor__papers">
              {BOOTH_PAPERS.map((key) => (
                <button
                  key={key}
                  type="button"
                  style={{ background: papers[key] }}
                  aria-pressed={paper === key}
                  onClick={() => onPaperChange(key)}
                >
                  {paperLabels[key]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="booth-editor__photos" role="group" aria-label={t.photosLabel}>
        {photoUrls.map((url, i) => (
          <button
            key={`${url}-${i}`}
            type="button"
            aria-pressed={selected === i}
            aria-label={formatUiCopy(t.boothPhotoLabel, { n: i + 1 })}
            onClick={() => setSelected(i)}
          >
            <img
              src={url}
              alt={formatUiCopy(t.boothPhotoLabel, { n: i + 1 })}
            />
          </button>
        ))}
      </div>

      {canCrop && ratio !== null && (
        <label className="booth-editor__crop">
          {ratio > frameRatio
            ? `${formatUiCopy(t.boothPhotoLabel, { n: selected + 1 })} · ${t.boothCropHorizontal}`
            : `${formatUiCopy(t.boothPhotoLabel, { n: selected + 1 })} · ${t.boothCropVertical}`}
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round((focus[selected] ?? 0.5) * 100)}
            onChange={(event) =>
              onFocusChange(selected, event.target.valueAsNumber / 100)
            }
          />
        </label>
      )}

      <div className="booth-editor__caption">
        <label className="create-form__label" htmlFor="wish-booth-caption">
          {t.boothCaptionLabel}
        </label>
        <input
          id="wish-booth-caption"
          className="create-form__input"
          type="text"
          maxLength={BOOTH_CAPTION_MAX}
          value={caption}
          placeholder={t.boothCaptionPlaceholder}
          onChange={(event) => onCaptionChange(event.target.value)}
        />
        {overflow && (
          <p className="create-form__alert" role="alert">
            {t.boothCaptionLong}
          </p>
        )}
      </div>

      <p className="create-form__hint">{t.boothPrivacyNote}</p>
    </div>
  );
}
