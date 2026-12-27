import assert from "node:assert/strict";
import { test } from "node:test";
import {
  SHARE_QR_OPTIONS,
  createShareQrDataUrl,
  shareQrDataUrlToFile,
  shareQrFileName,
} from "../src/lib/share-qr";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function decodePngDataUrl(dataUrl: string): Buffer {
  const match = /^data:image\/png;base64,(.+)$/.exec(dataUrl);
  assert.ok(match, "expected an image/png data URL");
  return Buffer.from(match[1], "base64");
}

test("share QR PNG files are named from the public slug only", () => {
  assert.equal(
    shareQrFileName("abc234def567"),
    "wishbooth-abc234def567-qr.png",
  );
});

test("share QR keeps the quiet zone and encodes a PNG for the public URL", async () => {
  assert.equal(SHARE_QR_OPTIONS.margin, 4);
  assert.equal(SHARE_QR_OPTIONS.errorCorrectionLevel, "M");
  assert.equal(SHARE_QR_OPTIONS.width, 640);
  assert.deepEqual(SHARE_QR_OPTIONS.color, {
    dark: "#000000",
    light: "#ffffff",
  });

  const shareUrl = "https://wishbooth.example/w/abc234def567";
  const dataUrl = await createShareQrDataUrl(shareUrl);
  const png = decodePngDataUrl(dataUrl);
  assert.deepEqual([...png.subarray(0, 8)], PNG_SIGNATURE);
  assert.equal(png.readUInt32BE(16), 640);
  assert.equal(png.readUInt32BE(20), 640);

  const otherUrl = await createShareQrDataUrl(
    "https://wishbooth.example/w/abc234def568",
  );
  assert.notEqual(dataUrl, otherUrl);

  const file = await shareQrDataUrlToFile(dataUrl, shareQrFileName("abc234def567"));
  assert.equal(file.name, "wishbooth-abc234def567-qr.png");
  assert.equal(file.type, "image/png");
  assert.deepEqual(
    [...new Uint8Array(await file.arrayBuffer()).subarray(0, 8)],
    PNG_SIGNATURE,
  );
});
