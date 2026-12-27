import assert from "node:assert/strict";
import { test } from "node:test";
import { frames, layouts, sourceCrop, styles } from "../src/lib/booth/layout";

test("Classic Booth leaves a caption area and equal photo gaps", () => {
  assert.deepEqual(frames.map(f => f.y), [56, 596, 1136]);
  for (const frame of frames) {
    assert.equal(frame.width + 2 * frame.x, 1080);
    assert.equal(frame.height, 514);
  }
  assert.equal(1920 - frames[2].y - frames[2].height, 270);
});

test("crop covers each frame without distortion at either edge or center", () => {
  for (const [w, h] of [[1000, 1200], [2200, 1028], [968, 968], [484, 257]]) {
    for (const focus of [0, 0.5, 1]) {
      const rect = sourceCrop(w, h, focus, focus);
      assert.ok(Math.abs(rect.width / rect.height - 968 / 514) < 1e-9);
      assert.ok(Math.abs(rect.width - w) < 1e-9 || Math.abs(rect.height - h) < 1e-9);
      assert.equal(rect.x, (w - rect.width) * focus);
      assert.equal(rect.y, (h - rect.height) * focus);
    }
  }
});

test("every strip fits three photos above the caption and crops to each frame", () => {
  for (const style of styles) {
    assert.equal(layouts[style].length, 3);
    for (const frame of layouts[style]) {
      assert.ok(frame.x >= 0 && frame.x + frame.width <= 1080);
      assert.ok(frame.y >= 0 && frame.y + frame.height <= 1650);
      for (const [w, h] of [[720, 1280], [1920, 1080]]) {
        const crop = sourceCrop(w, h, 0.5, 0.5, frame);
        assert.ok(Math.abs(crop.width / crop.height - frame.width / frame.height) < 1e-9);
        assert.ok(crop.x >= 0 && crop.y >= 0);
      }
    }
  }
});
