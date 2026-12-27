"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { UiCopy } from "../../lib/i18n";
import {
  createShareQrDataUrl,
  shareQrDataUrlToFile,
  shareQrFileName,
} from "../../lib/share-qr";

interface ShareQrProps {
  shareUrl: string;
  slug: string;
  title: string;
  t: UiCopy;
}

const noopSubscribe = () => () => {};
const getServerSnapshot = () => false;

function canShareQrFile(): boolean {
  if (
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function"
  ) {
    return false;
  }
  try {
    return navigator.canShare({
      files: [new File(["qr"], "wish-qr.png", { type: "image/png" })],
    });
  } catch {
    return false;
  }
}

export default function ShareQr({ shareUrl, slug, title, t }: ShareQrProps) {
  const [qr, setQr] = useState<{ shareUrl: string; dataUrl: string } | null>(
    null,
  );
  const fileShareSupported = useSyncExternalStore(
    noopSubscribe,
    canShareQrFile,
    getServerSnapshot,
  );

  useEffect(() => {
    let active = true;
    createShareQrDataUrl(shareUrl)
      .then((url) => {
        if (active) setQr({ shareUrl, dataUrl: url });
      })
      .catch(() => {
        // Keep the link and copy/share actions usable if QR rendering fails.
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  const dataUrl = qr?.shareUrl === shareUrl ? qr.dataUrl : null;
  if (!dataUrl) return null;

  const fileName = shareQrFileName(slug);

  const handleDownload = async () => {
    try {
      const file = await shareQrDataUrlToFile(dataUrl, fileName);
      const objectUrl = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
    } catch {
      // Browser blocked the download; the QR stays visible to scan.
    }
  };

  const handleShareQr = async () => {
    if (!fileShareSupported) return;
    try {
      const file = await shareQrDataUrlToFile(dataUrl, fileName);
      await navigator.share({ title, files: [file] });
    } catch {
      // Share sheet dismissed or unsupported target; PNG download remains.
    }
  };

  return (
    <div className="create-form__share-qr">
      <img
        className="create-form__share-qr-image"
        src={dataUrl}
        alt={t.shareQrAlt}
        width={200}
        height={200}
      />
      <p className="create-form__share-qr-help">{t.shareQrHelp}</p>
      <div className="create-form__success-actions create-form__share-qr-actions">
        <button
          type="button"
          className="create-form__button"
          onClick={handleDownload}
        >
          {t.downloadQr}
        </button>
        {fileShareSupported && (
          <button
            type="button"
            className="create-form__button"
            onClick={handleShareQr}
          >
            {t.shareQr}
          </button>
        )}
      </div>
    </div>
  );
}
