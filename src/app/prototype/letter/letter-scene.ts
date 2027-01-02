import * as THREE from "three";

/**
 * F001 letter stationery scene.
 *
 * A tri-fold sheet of ivory stationery (procedural paper grain, crease
 * shading, a rose wax seal with a gold heart) unfolds in two hinge stages
 * under warm window light and settles into the exact CSS rectangle where the
 * real HTML letter is mounted. World units are CSS pixels: the orthographic
 * camera maps 1 world unit to 1 CSS pixel, so the unfolded paper lines up with
 * the HTML sheet by construction.
 */

export interface SceneLayout {
  viewportW: number;
  viewportH: number;
  sheetLeft: number;
  sheetTop: number;
  sheetW: number;
  sheetH: number;
}

export interface SceneCallbacks {
  onUnfolded: () => void;
  onContextLost: () => void;
}

export interface LetterSceneHandle {
  setLayout(layout: SceneLayout): void;
  finish(): void;
  replay(): void;
  dispose(): void;
}

const BASE_W = 1000;
const BASE_H = 1400;
const PANEL_H = BASE_H / 3;
const PAPER_T = 1.2;
const TEX_W = 1024;
const TEX_H = 1434;
const SLICE_H = TEX_H / 3;

const UNFOLD_MS = 2540;
const HOLD_MS = 450;
const FLAP_MS = 950;
const STAGE2_START_MS = 1520;
const SETTLE_END_MS = 2440;

const GRAIN_DATA_SIZE = 160;

export function probeWebGL(): boolean {
  try {
    const probe = document.createElement("canvas");
    return Boolean(
      probe.getContext("webgl2") ?? probe.getContext("webgl"),
    );
  } catch {
    return false;
  }
}

export function createPaperGrainDataUrl(): string | null {
  try {
    const { canvas, ctx } = makeCanvas(GRAIN_DATA_SIZE, GRAIN_DATA_SIZE);
    const rnd = mulberry32(0xc0ffee);
    for (let i = 0; i < 1100; i += 1) {
      const x = rnd() * GRAIN_DATA_SIZE;
      const y = rnd() * GRAIN_DATA_SIZE;
      const warm = rnd() < 0.55;
      ctx.fillStyle = warm
        ? `rgba(113, 61, 70, ${(0.02 + rnd() * 0.05).toFixed(3)})`
        : `rgba(197, 161, 106, ${(0.03 + rnd() * 0.07).toFixed(3)})`;
      const s = 0.5 + rnd() * 1.2;
      ctx.fillRect(x, y, s, s);
    }
    for (let i = 0; i < 90; i += 1) {
      const x = rnd() * GRAIN_DATA_SIZE;
      const y = rnd() * GRAIN_DATA_SIZE;
      const len = 4 + rnd() * 12;
      const a = rnd() * Math.PI;
      ctx.strokeStyle = `rgba(113, 61, 70, ${(0.02 + rnd() * 0.045).toFixed(3)})`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Canvas helpers                                                      */
/* ------------------------------------------------------------------ */

interface CanvasPair {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

function makeCanvas(width: number, height: number): CanvasPair {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2d canvas unavailable");
  return { canvas, ctx };
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  fiberCount: number,
  speckCount: number,
): void {
  const rnd = mulberry32(seed);

  for (let i = 0; i < fiberCount; i += 1) {
    const x = rnd() * w;
    const y = rnd() * h;
    const len = 7 + rnd() * 30;
    const angle = rnd() * Math.PI;
    const bend = (rnd() - 0.5) * 8;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + c * len * 0.5 - s * bend,
      y + s * len * 0.5 + c * bend,
      x + c * len,
      y + s * len,
    );
    const warm = rnd() < 0.55;
    ctx.strokeStyle = warm
      ? `rgba(113, 61, 70, ${(0.025 + rnd() * 0.045).toFixed(3)})`
      : `rgba(197, 161, 106, ${(0.035 + rnd() * 0.06).toFixed(3)})`;
    ctx.lineWidth = 0.5 + rnd() * 0.7;
    ctx.stroke();
  }

  for (let i = 0; i < speckCount; i += 1) {
    const x = rnd() * w;
    const y = rnd() * h;
    const warm = rnd() < 0.55;
    ctx.fillStyle = warm
      ? `rgba(113, 61, 70, ${(0.02 + rnd() * 0.04).toFixed(3)})`
      : `rgba(197, 161, 106, ${(0.03 + rnd() * 0.06).toFixed(3)})`;
    const size = 0.5 + rnd() * 1.1;
    ctx.fillRect(x, y, size, size);
  }
}

function drawEdgeShade(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
): void {
  const depth = Math.max(26, w * 0.04);
  let g = ctx.createLinearGradient(0, 0, 0, depth);
  g.addColorStop(0, "rgba(113, 61, 70, 0.085)");
  g.addColorStop(1, "rgba(113, 61, 70, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, depth);

  g = ctx.createLinearGradient(0, h, 0, h - depth);
  g.addColorStop(0, "rgba(113, 61, 70, 0.085)");
  g.addColorStop(1, "rgba(113, 61, 70, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, h - depth, w, depth);

  const side = depth * 0.72;
  g = ctx.createLinearGradient(0, 0, side, 0);
  g.addColorStop(0, "rgba(113, 61, 70, 0.07)");
  g.addColorStop(1, "rgba(113, 61, 70, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, side, h);

  g = ctx.createLinearGradient(w, 0, w - side, 0);
  g.addColorStop(0, "rgba(113, 61, 70, 0.07)");
  g.addColorStop(1, "rgba(113, 61, 70, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(w - side, 0, side, h);
}

function drawPaperBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  rose: boolean,
): void {
  const base = ctx.createLinearGradient(0, 0, w, h);
  if (rose) {
    base.addColorStop(0, "#FAEDE6");
    base.addColorStop(0.5, "#F4DED7");
    base.addColorStop(1, "#EBCBC4");
  } else {
    base.addColorStop(0, "#FFFCF5");
    base.addColorStop(0.45, "#FFF8ED");
    base.addColorStop(1, "#F4E3D1");
  }
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  let rad = ctx.createRadialGradient(
    w * 0.2,
    h * 0.14,
    10,
    w * 0.2,
    h * 0.14,
    Math.max(w, h) * 1.05,
  );
  rad.addColorStop(0, "rgba(255, 248, 230, 0.9)");
  rad.addColorStop(0.4, "rgba(255, 233, 204, 0.24)");
  rad.addColorStop(1, "rgba(255, 233, 204, 0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  rad = ctx.createRadialGradient(
    w * 0.9,
    h * 0.95,
    10,
    w * 0.9,
    h * 0.95,
    Math.max(w, h) * 0.8,
  );
  rad.addColorStop(
    0,
    rose ? "rgba(197, 128, 141, 0.28)" : "rgba(199, 131, 145, 0.17)",
  );
  rad.addColorStop(1, "rgba(199, 131, 145, 0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  drawGrain(ctx, w, h, seed, 210, 5400);
  drawEdgeShade(ctx, w, h);
}

function drawCrease(ctx: CanvasRenderingContext2D, w: number, y: number): void {
  const band = 18;
  const g = ctx.createLinearGradient(0, y - band, 0, y + band);
  g.addColorStop(0, "rgba(113, 61, 70, 0)");
  g.addColorStop(0.42, "rgba(113, 61, 70, 0.035)");
  g.addColorStop(0.495, "rgba(113, 61, 70, 0.16)");
  g.addColorStop(0.505, "rgba(113, 61, 70, 0.22)");
  g.addColorStop(0.535, "rgba(255, 252, 244, 0.35)");
  g.addColorStop(0.64, "rgba(113, 61, 70, 0.03)");
  g.addColorStop(1, "rgba(113, 61, 70, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, y - band, w, band * 2);
  ctx.fillStyle = "rgba(113, 61, 70, 0.12)";
  ctx.fillRect(0, y - 0.5, w, 1);
}

function drawGoldFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  inset: number,
  alpha: number,
  lineWidth: number,
): void {
  ctx.strokeStyle = `rgba(197, 161, 106, ${alpha})`;
  ctx.lineWidth = lineWidth;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
}

function drawCornerDiamonds(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  inset: number,
  alpha: number,
): void {
  const points: Array<[number, number]> = [
    [inset, inset],
    [w - inset, inset],
    [inset, h - inset],
    [w - inset, h - inset],
  ];
  ctx.fillStyle = `rgba(197, 161, 106, ${alpha})`;
  for (const [cx, cy] of points) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 6, cy);
    ctx.lineTo(cx, cy + 6);
    ctx.lineTo(cx - 6, cy);
    ctx.closePath();
    ctx.fill();
  }
}

function drawInsideMaster(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(TEX_W, TEX_H);

  drawPaperBase(ctx, TEX_W, TEX_H, 0x51a7c3, false);

  // Deeper warm window light from the upper left.
  const rad = ctx.createRadialGradient(210, 170, 30, 210, 170, 1220);
  rad.addColorStop(0, "rgba(255, 248, 230, 0.75)");
  rad.addColorStop(0.45, "rgba(255, 232, 202, 0.22)");
  rad.addColorStop(1, "rgba(255, 232, 202, 0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  drawCrease(ctx, TEX_W, SLICE_H);
  drawCrease(ctx, TEX_W, SLICE_H * 2);

  return canvas;
}

function drawBackA(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(TEX_W, SLICE_H);
  // Panel A flips 180° around its horizontal hinge when folded, so author
  // the exterior upside down to land upright in the closed view.
  ctx.save();
  ctx.translate(TEX_W, SLICE_H);
  ctx.rotate(Math.PI);

  drawPaperBase(ctx, TEX_W, SLICE_H, 0x7a11c9, false);
  drawGoldFrame(ctx, TEX_W, SLICE_H, 44, 0.55, 2);
  drawGoldFrame(ctx, TEX_W, SLICE_H, 64, 0.24, 1.2);
  drawCornerDiamonds(ctx, TEX_W, SLICE_H, 44, 0.5);

  // Soft pressed bed where the wax seal sits.
  const cx = TEX_W / 2;
  const cy = SLICE_H / 2;
  const bed = ctx.createRadialGradient(cx, cy, 56, cx, cy, 120);
  bed.addColorStop(0, "rgba(113, 61, 70, 0.16)");
  bed.addColorStop(0.7, "rgba(113, 61, 70, 0.06)");
  bed.addColorStop(1, "rgba(113, 61, 70, 0)");
  ctx.fillStyle = bed;
  ctx.fillRect(0, 0, TEX_W, SLICE_H);

  ctx.restore();
  return canvas;
}

function drawBackC(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(TEX_W, SLICE_H);
  ctx.save();
  ctx.translate(TEX_W, SLICE_H);
  ctx.rotate(Math.PI);

  drawPaperBase(ctx, TEX_W, SLICE_H, 0x3c9b21, true);
  drawGoldFrame(ctx, TEX_W, SLICE_H, 42, 0.42, 1.8);
  drawGoldFrame(ctx, TEX_W, SLICE_H, 60, 0.2, 1.1);

  const cx = TEX_W / 2;
  const cy = SLICE_H / 2;
  ctx.strokeStyle = "rgba(197, 161, 106, 0.34)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(197, 161, 106, 0.22)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(197, 161, 106, 0.4)";
  ctx.beginPath();
  ctx.moveTo(cx, cy - 16);
  ctx.lineTo(cx + 16, cy);
  ctx.lineTo(cx, cy + 16);
  ctx.lineTo(cx - 16, cy);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  return canvas;
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */

function makeSealGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const outer = 66;
  const steps = 72;
  for (let i = 0; i < steps; i += 1) {
    const angle = (i / steps) * Math.PI * 2;
    const r =
      outer *
      (1 + 0.045 * Math.sin(angle * 11 + 0.4) + 0.022 * Math.sin(angle * 17 + 1.3));
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 4.4,
    bevelEnabled: true,
    bevelThickness: 1.4,
    bevelSize: 1.4,
    bevelSegments: 2,
    curveSegments: 6,
    steps: 1,
  });
  geo.center();
  return geo;
}

function makeHeartGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const s = 62;
  shape.moveTo(0, -0.42 * s);
  shape.bezierCurveTo(-0.24 * s, -0.24 * s, -0.5 * s, 0, -0.5 * s, 0.22 * s);
  shape.bezierCurveTo(-0.5 * s, 0.44 * s, -0.22 * s, 0.5 * s, 0, 0.26 * s);
  shape.bezierCurveTo(0.22 * s, 0.5 * s, 0.5 * s, 0.44 * s, 0.5 * s, 0.22 * s);
  shape.bezierCurveTo(0.5 * s, 0, 0.24 * s, -0.24 * s, 0, -0.42 * s);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 2.2,
    bevelEnabled: true,
    bevelThickness: 0.7,
    bevelSize: 0.7,
    bevelSegments: 2,
    curveSegments: 14,
    steps: 1,
  });
  geo.center();
  return geo;
}

/* ------------------------------------------------------------------ */
/* Scene controller                                                    */
/* ------------------------------------------------------------------ */

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function createLetterScene(
  container: HTMLElement,
  initialLayout: SceneLayout,
  callbacks: SceneCallbacks,
): LetterSceneHandle {
  const canvas = document.createElement("canvas");
  canvas.className = "letter-scene__canvas";
  canvas.setAttribute("aria-hidden", "true");
  container.appendChild(canvas);

  const removeCanvas = () => {
    if (canvas.parentNode === container) container.removeChild(canvas);
  };

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch (error) {
    removeCanvas();
    throw error;
  }

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  try {
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 3000);
    camera.position.set(0, 0, 700);
    camera.lookAt(0, 0, 0);

    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const shadowSize = window.innerWidth < 720 ? 1024 : 2048;

    /* ---------- lights & shadow catcher ---------- */

    const keyLight = new THREE.DirectionalLight(0xffe6c2, 2.35);
    keyLight.position.set(-620, 820, 1250);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.camera.near = 500;
    keyLight.shadow.camera.far = 3000;
    keyLight.shadow.camera.left = -560;
    keyLight.shadow.camera.right = 560;
    keyLight.shadow.camera.top = 600;
    keyLight.shadow.camera.bottom = -600;
    keyLight.shadow.camera.updateProjectionMatrix();
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 1.4;
    keyLight.target.position.set(0, 0, 0);
    scene.add(keyLight);
    scene.add(keyLight.target);

    const hemiLight = new THREE.HemisphereLight(0xfff1dd, 0x5c313a, 1.05);
    scene.add(hemiLight);

    const fillLight = new THREE.DirectionalLight(0xc78391, 0.42);
    fillLight.position.set(520, -320, 720);
    scene.add(fillLight);

    const catcherGeo = trackGeo(new THREE.PlaneGeometry(4000, 4000));
    const catcherMat = trackMat(
      new THREE.ShadowMaterial({
        color: 0x2a1218,
        opacity: 0.36,
        transparent: true,
      }),
    );
    const catcher = new THREE.Mesh(catcherGeo, catcherMat);
    catcher.position.set(0, 0, -34);
    catcher.receiveShadow = true;
    scene.add(catcher);

    /* ---------- procedural paper textures ---------- */

    const makeTexture = (source: HTMLCanvasElement): THREE.CanvasTexture => {
      const tex = new THREE.CanvasTexture(source);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.needsUpdate = true;
      return trackTex(tex);
    };

    const insideMaster = drawInsideMaster();
    const sliceCanvas = (index: number): HTMLCanvasElement => {
      const { canvas: slice, ctx } = makeCanvas(TEX_W, SLICE_H);
      ctx.drawImage(
        insideMaster,
        0,
        index * SLICE_H,
        TEX_W,
        SLICE_H,
        0,
        0,
        TEX_W,
        SLICE_H,
      );
      return slice;
    };

    const frontA = makeTexture(sliceCanvas(0));
    const frontB = makeTexture(sliceCanvas(1));
    const frontC = makeTexture(sliceCanvas(2));
    const backA = makeTexture(drawBackA());
    const backC = makeTexture(drawBackC());

    const sideMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf2e0cb,
        roughness: 0.88,
        metalness: 0,
      }),
    );
    const faceMat = (map: THREE.Texture): THREE.MeshStandardMaterial =>
      trackMat(
        new THREE.MeshStandardMaterial({
          map,
          roughness: 0.94,
          metalness: 0,
        }),
      );

    const frontMatA = faceMat(frontA);
    const frontMatB = faceMat(frontB);
    const frontMatC = faceMat(frontC);
    const backMatA = faceMat(backA);
    const backMatC = faceMat(backC);

    /* ---------- folded stationery ---------- */

    const sheet = new THREE.Group();
    scene.add(sheet);

    const panelGeo = trackGeo(
      new THREE.BoxGeometry(BASE_W, PANEL_H, PAPER_T),
    );

    const makePanel = (
      frontMat: THREE.Material,
      backMat: THREE.Material,
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(panelGeo, [
        sideMat,
        sideMat,
        sideMat,
        sideMat,
        frontMat,
        backMat,
      ]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    const meshB = makePanel(frontMatB, sideMat);
    sheet.add(meshB);

    const hingeA = new THREE.Group();
    hingeA.position.set(0, PANEL_H / 2, 3.2);
    const meshA = makePanel(frontMatA, backMatA);
    meshA.position.set(0, PANEL_H / 2, 0);
    hingeA.add(meshA);
    sheet.add(hingeA);

    const hingeC = new THREE.Group();
    hingeC.position.set(0, -PANEL_H / 2, 1.6);
    const meshC = makePanel(frontMatC, backMatC);
    meshC.position.set(0, -PANEL_H / 2, 0);
    hingeC.add(meshC);
    sheet.add(hingeC);

    /* ---------- wax seal: rose wax + embossed gold heart ---------- */

    const sealAnchor = new THREE.Group();
    sealAnchor.rotation.y = Math.PI;
    meshA.add(sealAnchor);

    const sealGeo = trackGeo(makeSealGeometry());
    sealGeo.computeBoundingBox();
    const sealBox = sealGeo.boundingBox ?? new THREE.Box3();
    const sealThickness = Math.max(1, sealBox.max.z - sealBox.min.z);

    const heartGeo = trackGeo(makeHeartGeometry());
    heartGeo.computeBoundingBox();
    const heartBox = heartGeo.boundingBox ?? new THREE.Box3();
    const heartThickness = Math.max(1, heartBox.max.z - heartBox.min.z);

    const embed = 0.6;
    sealAnchor.position.set(
      0,
      0,
      -(PAPER_T / 2 + sealThickness / 2 - embed),
    );

    const waxMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xb55f70,
        roughness: 0.42,
        metalness: 0.05,
      }),
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc5a16a,
        roughness: 0.36,
        metalness: 0.4,
        emissive: 0x3a2610,
        emissiveIntensity: 0.28,
      }),
    );

    const sealMesh = new THREE.Mesh(sealGeo, waxMat);
    sealMesh.castShadow = true;
    sealMesh.receiveShadow = true;
    sealAnchor.add(sealMesh);

    const heartMesh = new THREE.Mesh(heartGeo, goldMat);
    heartMesh.position.z = sealThickness / 2 + heartThickness / 2 - 0.8;
    // Upside down in panel-local space so it lands upright when folded.
    heartMesh.rotation.z = Math.PI;
    heartMesh.castShadow = true;
    heartMesh.receiveShadow = true;
    sealAnchor.add(heartMesh);

    /* ---------- timeline & layout ---------- */

    let world = { offsetX: 0, offsetY: 0, scale: 1 };
    let raf = 0;
    let playing = false;
    let finished = false;
    let notified = false;
    let lastElapsed = 0;
    let startedAt = 0;
    let disposed = false;

    function applyFrame(elapsedMs: number): void {
      const t = Math.max(0, elapsedMs);
      const pA = clamp01((t - HOLD_MS) / FLAP_MS);
      const pC = clamp01((t - STAGE2_START_MS) / FLAP_MS);
      const easeA = easeInOutCubic(pA);
      const easeC = easeInOutCubic(pC);
      const settle = easeInOutCubic(clamp01(t / SETTLE_END_MS));

      sheet.position.set(
        world.offsetX,
        world.offsetY - 18 * (1 - settle),
        0,
      );
      sheet.rotation.set(
        -0.19 * (1 - settle),
        0.12 * (1 - settle),
        0,
      );
      sheet.scale.setScalar(world.scale * (0.92 + 0.08 * settle));

      hingeA.rotation.x = Math.PI * (1 - easeA);
      hingeA.position.z =
        (1 - easeA) * 3.2 + Math.sin(easeA * Math.PI) * 26;

      hingeC.rotation.x = easeC >= 1 ? 0 : -Math.PI * (1 - easeC);
      hingeC.position.z =
        (1 - easeC) * 1.6 + Math.sin(easeC * Math.PI) * 26;
    }

    function renderFrame(): void {
      renderer.render(scene, camera);
    }

    function applyLayout(layout: SceneLayout): void {
      if (disposed) return;
      const width = Math.max(1, layout.viewportW);
      const height = Math.max(1, layout.viewportH);

      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.updateProjectionMatrix();

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);

      world = {
        offsetX: layout.sheetLeft + layout.sheetW / 2 - width / 2,
        offsetY: height / 2 - (layout.sheetTop + layout.sheetH / 2),
        scale: layout.sheetW / BASE_W,
      };

      if (playing) {
        const elapsed = performance.now() - startedAt;
        lastElapsed = elapsed;
        applyFrame(elapsed);
      } else {
        applyFrame(finished ? UNFOLD_MS : lastElapsed);
      }
      renderFrame();
    }

    function frame(now: number): void {
      if (!playing || disposed) return;
      const elapsed = now - startedAt;
      lastElapsed = elapsed;
      applyFrame(elapsed);
      renderFrame();

      if (elapsed >= UNFOLD_MS) {
        playing = false;
        finished = true;
        lastElapsed = UNFOLD_MS;
        raf = 0;
        applyFrame(UNFOLD_MS);
        renderFrame();
        if (!notified) {
          notified = true;
          callbacks.onUnfolded();
        }
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    function play(): void {
      if (disposed) return;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      notified = false;
      finished = false;
      playing = true;
      startedAt = performance.now();
      lastElapsed = 0;
      applyFrame(0);
      renderFrame();
      raf = requestAnimationFrame(frame);
    }

    function finish(): void {
      if (disposed) return;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      playing = false;
      finished = true;
      notified = true;
      lastElapsed = UNFOLD_MS;
      applyFrame(UNFOLD_MS);
      renderFrame();
    }

    function handleLost(event: Event): void {
      event.preventDefault();
      if (disposed) return;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      playing = false;
      callbacks.onContextLost();
    }

    canvas.addEventListener("webglcontextlost", handleLost, false);

    function dispose(): void {
      if (disposed) return;
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      playing = false;
      canvas.removeEventListener("webglcontextlost", handleLost, false);
      for (const tex of textures) tex.dispose();
      for (const mat of materials) mat.dispose();
      for (const geo of geometries) geo.dispose();
      keyLight.shadow.map?.dispose();
      renderer.dispose();
      try {
        renderer.forceContextLoss();
      } catch {
        // Context is already gone.
      }
      removeCanvas();
    }

    applyLayout(initialLayout);

    return {
      setLayout: applyLayout,
      finish,
      replay: play,
      dispose,
    };
  } catch (error) {
    for (const tex of textures) tex.dispose();
    for (const mat of materials) mat.dispose();
    for (const geo of geometries) geo.dispose();
    renderer.dispose();
    try {
      renderer.forceContextLoss();
    } catch {
      // Context was never created.
    }
    removeCanvas();
    throw error;
  }
}
