import QRCode from "qrcode";
import type { QRCodeToDataURLOptions } from "qrcode";

/** PNG options for the public wish share QR; margin 4 is the QR quiet zone. */
export const SHARE_QR_OPTIONS: QRCodeToDataURLOptions = {
  errorCorrectionLevel: "M",
  margin: 4,
  width: 640,
  type: "image/png",
  color: { dark: "#000000", light: "#ffffff" },
};

export function shareQrFileName(slug: string): string {
  return `wishbooth-${slug}-qr.png`;
}

/** Generates a local QR PNG data URL for the public share URL only. */
export function createShareQrDataUrl(shareUrl: string): Promise<string> {
  return QRCode.toDataURL(shareUrl, SHARE_QR_OPTIONS);
}

export async function shareQrDataUrlToFile(
  dataUrl: string,
  fileName: string,
): Promise<File> {
  const blob = await (await fetch(dataUrl)).blob();
  return new File([blob], fileName, { type: "image/png" });
}
