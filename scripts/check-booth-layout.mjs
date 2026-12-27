import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

// Run against the layout worker's checkout without merging it first.
const { frames, sourceCrop } = await import(
  pathToFileURL("src/lib/booth/layout.ts").href
);

assert.deepEqual(frames, [56, 596, 1136].map(y => ({
  x: 56, y, width: 968, height: 514,
})));

const cases = [
  // source width, height, focus X/Y, expected source rectangle
  [968, 514, 0, 1, [0, 0, 968, 514]],
  [484, 257, 1, 0, [0, 0, 484, 257]],
  [968, 1500, 1, 0, [0, 0, 968, 514]],
  [968, 1500, 0, 1, [0, 986, 968, 514]],
  [968, 968, 0.5, 0.5, [0, 227, 968, 514]],
  [2200, 1028, 0.25, 1, [66, 0, 1936, 1028]],
  [2200, 1028, 1, 0, [264, 0, 1936, 1028]],
  [1000, 1200, 0.5, 0.5, [0, 334.504132231405, 1000, 530.99173553719]],
];
for (const [width, height, fx, fy, expected] of cases) {
  const rect = sourceCrop(width, height, fx, fy);
  for (const [i, key] of ["x", "y", "width", "height"].entries()) {
    assert.ok(Math.abs(rect[key] - expected[i]) < 1e-6,
      `${width}×${height} focus ${fx},${fy}: ${key} expected ${expected[i]}, got ${rect[key]}`);
  }
}
console.log(`Verified three frames and ${cases.length} crop cases.`);
