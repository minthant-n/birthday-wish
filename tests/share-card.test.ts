import assert from "node:assert/strict";
import { test } from "node:test";
import {
  drawShareCard,
  fitShareCardText,
  hasMyanmarScript,
  shareCardFileName,
  shareCardLayout,
  shareCardNameFont,
  shareCardTextFont,
  SHARE_CARD_SIZES,
  withAlpha,
  wrapShareCardText,
} from "../src/lib/share-card";
import { getVibe } from "../src/lib/vibes";

function measureAt(fontSizes: Map<number, number>, text: string, size: number) {
  const factor = fontSizes.get(size) ?? 0.55;
  return [...text].length * size * factor;
}

function fakeContext() {
  const texts: string[] = [];
  let drawCount = 0;
  const gradient = { addColorStop() {} };
  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 0,
    font: "",
    textAlign: "",
    textBaseline: "",
    shadowColor: "",
    shadowBlur: 0,
    shadowOffsetY: 0,
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    arc() {},
    clip() {},
    fill() {},
    stroke() {},
    fillRect() {},
    fillText(text: string) {
      texts.push(text);
    },
    createLinearGradient() {
      return gradient;
    },
    createRadialGradient() {
      return gradient;
    },
    measureText(text: string) {
      const match = /(\d+(?:\.\d+)?)px/.exec(this.font);
      return { width: measureAt(new Map(), text, match ? Number(match[1]) : 16) };
    },
    drawImage() {
      drawCount += 1;
    },
  };
  return {
    ctx: ctx as unknown as CanvasRenderingContext2D,
    texts,
    getDrawCount: () => drawCount,
  };
}

test("share card sizes match the story and portrait exports", () => {
  assert.deepEqual(SHARE_CARD_SIZES.story, { width: 1080, height: 1920 });
  assert.deepEqual(SHARE_CARD_SIZES.portrait, { width: 1080, height: 1350 });
  assert.equal(shareCardFileName("abc234def567", "story"), "wishbooth-abc234def567-story.png");
  assert.equal(shareCardFileName("abc234def567", "portrait"), "wishbooth-abc234def567-portrait.png");
});

test("share card fonts use Padauk for Myanmar text and Georgia for Latin names", () => {
  assert.equal(hasMyanmarScript("Myat Noe"), false);
  assert.equal(hasMyanmarScript("မြတ်နိုး"), true);
  assert.match(shareCardNameFont("မြတ်နိုး", 80), /80px Padauk/);
  assert.match(shareCardNameFont("Myat Noe", 80), /Georgia/);
  assert.match(shareCardTextFont("A little surprise", 36, 500, "italic"), /Georgia/);
  assert.match(shareCardTextFont("အံ့အားသင့်စရာလေး", 36), /Padauk/);
  assert.equal(withAlpha("#8b4a5a", 0.5), "rgba(139, 74, 90, 0.5)");
});

test("long names shrink and wrap inside each format's name box", () => {
  const names = [
    "Alexandria Catherine Montgomery-Wellington the Third",
    "A".repeat(60),
    "မြတ်နိုးမြတ်နိုးမြတ်နိုးမြတ်နိုးမြတ်နိုးမြတ်နိုးမြတ်နိုးမြတ်နိုးမြတ်နိုးမြတ်နိုးမြတ်နိုးမြတ်နိုး",
  ];
  for (const format of ["story", "portrait"] as const) {
    const box = shareCardLayout(format).name;
    const minSize = Math.min(...box.sizes);
    for (const name of names) {
      const fitted = fitShareCardText(
        name,
        box.width,
        box.height,
        box.sizes,
        (text, size) => measureAt(new Map(), text, size),
        box.maxLines,
      );
      assert.ok(fitted.lines.length >= 1);
      assert.ok(fitted.lines.length <= box.maxLines);
      assert.ok(fitted.fontSize >= minSize);
      assert.ok(fitted.lines.length * fitted.lineHeight <= box.height);
      for (const line of fitted.lines) {
        assert.ok(
          measureAt(new Map(), line, fitted.fontSize) <= box.width + 0.001,
          `${format} line fits: ${line}`,
        );
      }
    }
  }
});

test("wrapping keeps short names on one line and breaks oversized words", () => {
  const measure = (text: string) => [...text].length * 10;
  assert.deepEqual(wrapShareCardText("Myat Noe", 200, measure), ["Myat Noe"]);
  const broken = wrapShareCardText("A".repeat(30), 100, measure);
  assert.equal(broken.length, 3);
  for (const line of broken) assert.ok(measure(line) <= 100);
  assert.deepEqual(
    wrapShareCardText("Alexandria Montgomery-Wellington", 200, measure),
    ["Alexandria", "Montgomery-", "Wellington"],
  );
});

test("card layouts keep all key elements inside the canvas", () => {
  for (const format of ["story", "portrait"] as const) {
    const layout = shareCardLayout(format);
    const { width, height } = SHARE_CARD_SIZES[format];
    assert.equal(layout.width, width);
    assert.equal(layout.height, height);
    for (const rect of [layout.photo, layout.name, layout.qrPanel, layout.scan]) {
      assert.ok(rect.x >= 0 && rect.y >= 0);
      assert.ok(rect.x + rect.width <= width, `${format} rect horizontal`);
      assert.ok(rect.y + rect.height <= height, `${format} rect vertical`);
    }
    assert.ok(layout.photo.y + layout.photo.height < layout.name.y);
    assert.ok(layout.name.y + layout.name.height < layout.qrPanel.y);
  }
});

test("drawShareCard draws the cover photo and QR, and falls back without a cover", () => {
  const palette = getVibe("romantic").colors;
  const copy = {
    eyebrow: "A little surprise for",
    scan: "Scan to open the wish",
    brand: "WishBooth",
  };
  const qr = {
    source: {} as CanvasImageSource,
    width: 640,
    height: 640,
  };
  const cover = {
    source: {} as CanvasImageSource,
    width: 1200,
    height: 800,
  };

  for (const format of ["story", "portrait"] as const) {
    const withCover = fakeContext();
    const included = drawShareCard(withCover.ctx, {
      format,
      recipientName: "Myat Noe",
      palette,
      copy,
      qr,
      cover,
    });
    assert.equal(included, true);
    assert.equal(withCover.getDrawCount(), 2);
    assert.ok(withCover.texts.some((text) => text.includes("Myat Noe")));
    assert.ok(withCover.texts.includes(copy.eyebrow));
    assert.ok(withCover.texts.includes(copy.scan));
    assert.ok(withCover.texts.includes("WISHBOOTH"));
    assert.ok(!withCover.texts.join(" ").toLowerCase().includes("manage"));

    const noCover = fakeContext();
    const fallback = drawShareCard(noCover.ctx, {
      format,
      recipientName: "Мият",
      palette,
      copy,
      qr,
      cover: null,
    });
    assert.equal(fallback, false);
    assert.equal(noCover.getDrawCount(), 1);
  }
});
