import * as THREE from "three";
import type { CinematicPhoto } from "../../types";
import {
  BULB_POINTS,
  MEMORIES,
  STRIP_READY_FRAC,
  drawBackdropTexture,
  drawEnvTexture,
  drawGlowTexture,
  drawShadowTexture,
  drawSignTexture,
  drawStripTexture,
  drawViewfinderTexture,
} from "./vintage-art";

export const COUNT_STEP_MS = 760;
export const SMILE_MS = 620;
export const FEED_MS = 1450;
export const COLLECT_MS = 680;

export type VintagePhase = "idle" | "counting" | "feeding" | "pull" | "done";
export type VintageCount = "3" | "2" | "1" | "smile" | null;

export interface VintageCallbacks {
  onStartRequest: () => void;
  onCollected: () => void;
  onFailure: () => void;
}

export interface VintageSceneOptions {
  photos?: readonly CinematicPhoto[];
  stripFooter?: string;
  smileLabel?: string;
}

export interface VintageHandle {
  setPhase: (phase: VintagePhase) => void;
  setCount: (count: VintageCount) => void;
  destroy: () => void;
}

/* ---------- scene constants (world units) ---------- */
const TABLE_TOP = -1.5;
const CAB_W = 1.8;
const CAB_H = 2.38;
const CAB_CY = -0.21; // cabinet spans -1.40 .. 0.98
const CAB_D = 0.98;
const BOOTH_Z = -0.05;
const FRONT_Z = CAB_D / 2 + 0.025; // 0.515 incl. bevel
const VIEW_Y = 0.47;
const BTN_Y = -0.13;
const SLOT_Y = -0.6;
const STRIP_Z_LOCAL = FRONT_Z + 0.105; // just in front of the rollers
const HINGE_Z = STRIP_Z_LOCAL + BOOTH_Z; // 0.57: slot exit plane
const STRIP_W = 0.6;
const STRIP_LEN = 1.8375; // 600 × (1176 / 384): matches the strip canvas aspect
const READY_FRAC = STRIP_READY_FRAC;
const READY_LEN = STRIP_LEN * READY_FRAC;
// While hanging from the slot the strip sweeps forward to HANG_Z, well clear of
// the table's front edge (z ≈ 0.478) so the free end never meets the tabletop.
const HANG_Z = 0.8;
const SWEEP_Z = HANG_Z - HINGE_Z;
const SWEEP_LEN = 0.26;
const ROLLER_RADIUS = 0.042;
const SHOW_Z = 1.45;
const SHOW_SCALE = 1.5;
const SHOW_TILT_X = 0.05;
const SHOW_TILT_Y = 0.07;
const SHOW_TILT_Z = -0.045;
const REST_BEND = 0.028;
const REST_CUP = 0.032;
const SHOW_BEND = 0.036;
const SHOW_CUP = 0.028;

const VIEW_DIR = new THREE.Vector3(0.13, 0.05, 1).normalize();

interface FitBox {
  w: number;
  h: number;
  cy: number;
}
const FIT_IDLE: FitBox = { w: 2.5, h: 3.6, cy: 0.02 };
const FIT_ACTIVE: FitBox = { w: 2.46, h: 4.5, cy: -0.37 };
const FIT_DONE: FitBox = { w: 2.25, h: 4.02, cy: -0.1 };

const showRayK = SHOW_Z / VIEW_DIR.z;
const SHOW_X = VIEW_DIR.x * showRayK;
const SHOW_CENTER_Y = FIT_DONE.cy + VIEW_DIR.y * showRayK;
const SHOW_PIVOT_Y = SHOW_CENTER_Y + (STRIP_LEN * SHOW_SCALE) / 2;

/* ---------- small helpers ---------- */
function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const radius = Math.min(r, w / 2, h / 2);
  shape.moveTo(x + radius, y);
  shape.lineTo(x + w - radius, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + radius);
  shape.lineTo(x + w, y + h - radius);
  shape.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  shape.lineTo(x + radius, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function roundedRectHole(w: number, h: number, r: number): THREE.Path {
  // Opposite winding to roundedRectShape so ExtrudeGeometry cuts a clean hole.
  const points = roundedRectShape(w, h, r).getPoints(10).reverse();
  const path = new THREE.Path();
  path.setFromPoints(points);
  return path;
}

function extrudeRounded(
  w: number,
  h: number,
  depth: number,
  r: number,
  bevel: number,
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function roundedFrame(
  outerW: number,
  outerH: number,
  outerR: number,
  innerW: number,
  innerH: number,
  innerR: number,
  depth: number,
  bevel: number,
): THREE.ExtrudeGeometry {
  const shape = roundedRectShape(outerW, outerH, outerR);
  shape.holes.push(roundedRectHole(innerW, innerH, innerR));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function crownGeometry(): THREE.ExtrudeGeometry {
  const hw = 0.93;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0.98);
  shape.lineTo(hw, 0.98);
  shape.lineTo(hw, 1.22);
  shape.quadraticCurveTo(hw, 1.62, 0.36, 1.665);
  shape.quadraticCurveTo(0.17, 1.692, 0, 1.695);
  shape.quadraticCurveTo(-0.17, 1.692, -0.36, 1.665);
  shape.quadraticCurveTo(-hw, 1.62, -hw, 1.22);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.94,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 3,
    curveSegments: 18,
  });
  geo.translate(0, 0, -0.47);
  return geo;
}

function haptic(ms: number): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(ms);
    }
  } catch {
    /* Haptics are optional. */
  }
}

interface Tween {
  elapsed: number;
  delay: number;
  dur: number;
  ease: (t: number) => number;
  step: (eased: number, raw: number) => void;
  done?: () => void;
}

type WaveKind = "chase" | "flash";
interface BulbWave {
  kind: WaveKind;
  start: number;
  dur: number;
  amp: number;
  passes: number;
}

interface StripState {
  len: number;
  bend: number;
  cup: number;
  tip: number;
  show: number;
  sway: number;
}

type Gesture =
  | {
      kind: "strip";
      pointerId: number;
      startX: number;
      startY: number;
      startLen: number;
      startTime: number;
      travelPx: number;
      maxMove: number;
      reachedFull: boolean;
    }
  | {
      kind: "press";
      pointerId: number;
      startX: number;
      startY: number;
      startTime: number;
      maxMove: number;
    };

export function createVintageScene(
  container: HTMLElement,
  safeEl: HTMLElement,
  reducedMotion: boolean,
  callbacks: VintageCallbacks,
  options: VintageSceneOptions = {},
): VintageHandle | null {
  // Probe before constructing WebGLRenderer so unsupported devices stay quiet.
  const probe = document.createElement("canvas");
  const probeGl = probe.getContext("webgl2") ?? probe.getContext("webgl");
  if (!probeGl) return null;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  let destroyed = false;
  let reduce = reducedMotion;
  let phase: VintagePhase = "idle";
  let committing = false;
  let gesture: Gesture | null = null;

  let raf = 0;
  let lastTs = 0;
  let cycleTimer: number | null = null;
  let animTime = 0;
  let wave: BulbWave | null = null;
  let bulbBase = 0.8;
  let tweens: Tween[] = [];

  let vw = 1;
  let vh = 1;
  let safeW = 1;
  let safeH = 1;
  let safeCx = 0.5;
  let safeCy = 0.5;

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

  renderer.setClearColor(0xdcae90, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const canvas = renderer.domElement;
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.touchAction = "none";
  canvas.style.outline = "none";
  container.appendChild(canvas);

  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe6bb9d);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 40);

  /* ---------- texture canvases ---------- */
  const stripCanvas = document.createElement("canvas");
  const viewCanvas = document.createElement("canvas");
  const signCanvas = document.createElement("canvas");
  const backdropCanvas = document.createElement("canvas");
  const envCanvas = document.createElement("canvas");
  const glowCanvas = document.createElement("canvas");
  const shadowCanvas = document.createElement("canvas");

  drawSignTexture(signCanvas);
  drawBackdropTexture(backdropCanvas);
  drawEnvTexture(envCanvas);
  drawGlowTexture(glowCanvas);
  drawShadowTexture(shadowCanvas);

  const makeTex = (
    source: HTMLCanvasElement,
    srgb: boolean,
    anisotropy = 1,
  ): THREE.CanvasTexture => {
    const tex = trackTex(new THREE.CanvasTexture(source));
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = anisotropy;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  };

  const stripTex = makeTex(stripCanvas, true, maxAnisotropy);
  const viewTex = makeTex(viewCanvas, true, maxAnisotropy);
  const signTex = makeTex(signCanvas, true, maxAnisotropy);
  const backdropTex = makeTex(backdropCanvas, true, 1);
  const glowTex = makeTex(glowCanvas, true, 1);
  const shadowTex = makeTex(shadowCanvas, true, 1);
  const envSourceTex = new THREE.CanvasTexture(envCanvas);
  envSourceTex.mapping = THREE.EquirectangularReflectionMapping;
  envSourceTex.colorSpace = THREE.SRGBColorSpace;

  let envTarget: THREE.WebGLRenderTarget | null = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    envTarget = pmrem.fromEquirectangular(envSourceTex);
    scene.environment = envTarget.texture;
    pmrem.dispose();
  } catch {
    envTarget = null;
  }
  envSourceTex.dispose();

  /* ---------- memory images ---------- */
  const photos = (options.photos ?? MEMORIES).slice(0, 3);
  const stripFooter = options.stripFooter ?? "a little memory, kept forever";
  const smileLabel = options.smileLabel ?? "Smile!";
  const images: Array<HTMLImageElement | null> = photos.map(() => null);
  const imageEls = photos.map((memory, index) => {
    const img = new Image();
    img.decoding = "async";
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (destroyed) return;
      images[index] = img;
      redrawArt();
      requestRenderNow();
    };
    img.onerror = () => {
      if (!destroyed) {
        images[index] = null;
        redrawArt();
        requestRenderNow();
      }
    };
    img.src = memory.src;
    return img;
  });

  /* ---------- viewfinder state ---------- */
  const view = {
    aIndex: 0,
    bIndex: 0,
    mix: 1,
    overlay: null as string | null,
    dotIndex: 0,
    flash: 0,
  };

  function drawView(): void {
    if (destroyed) return;
    drawViewfinderTexture(viewCanvas, images, view, photos);
    viewTex.needsUpdate = true;
  }

  function redrawArt(): void {
    drawStripTexture(stripCanvas, images, photos, stripFooter);
    stripTex.needsUpdate = true;
    drawSignTexture(signCanvas);
    signTex.needsUpdate = true;
    drawView();
  }
  drawStripTexture(stripCanvas, images, photos, stripFooter);
  drawView();

  /* ---------- backdrop, table, booth ---------- */
  const backdropGeo = trackGeo(new THREE.PlaneGeometry(18, 9));
  const backdropMat = trackMat(
    new THREE.MeshBasicMaterial({ map: backdropTex, toneMapped: false }),
  );
  const backdrop = new THREE.Mesh(backdropGeo, backdropMat);
  backdrop.position.set(0, 0.2, -3.4);
  scene.add(backdrop);

  const matCream = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4e4ca,
      roughness: 0.3,
      metalness: 0.0,
      clearcoat: 0.7,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.55,
    }),
  );
  const matCherry = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xb3212b,
      roughness: 0.28,
      metalness: 0.0,
      clearcoat: 0.75,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.6,
    }),
  );
  const matChrome = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe4e8ec,
      roughness: 0.16,
      metalness: 1.0,
      envMapIntensity: 1.5,
    }),
  );
  const matBrass = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd3a24b,
      roughness: 0.27,
      metalness: 1.0,
      envMapIntensity: 1.15,
    }),
  );
  const matDark = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x24150f,
      roughness: 0.72,
      metalness: 0.15,
      envMapIntensity: 0.4,
    }),
  );

  // Table console with chrome rim and pedestal.
  const tableSlab = new THREE.Mesh(
    trackGeo(extrudeRounded(2.72, 1.92, 0.12, 0.3, 0.018)),
    matCream,
  );
  tableSlab.rotation.x = -Math.PI / 2;
  tableSlab.position.set(0, TABLE_TOP - 0.078, -0.5);
  tableSlab.castShadow = true;
  tableSlab.receiveShadow = true;
  scene.add(tableSlab);

  const tableRim = new THREE.Mesh(
    trackGeo(extrudeRounded(2.77, 1.97, 0.035, 0.32, 0.01)),
    matChrome,
  );
  tableRim.rotation.x = -Math.PI / 2;
  tableRim.position.set(0, TABLE_TOP - 0.105, -0.5);
  tableRim.castShadow = true;
  scene.add(tableRim);

  const pedestal = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.3, 0.44, 1.3, 40)),
    matCream,
  );
  pedestal.position.set(0, TABLE_TOP - 0.1 - 0.65, -0.52);
  pedestal.castShadow = true;
  scene.add(pedestal);
  const pedestalRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.315, 0.315, 0.05, 40)),
    matBrass,
  );
  pedestalRing.position.set(0, TABLE_TOP - 0.15, -0.52);
  scene.add(pedestalRing);

  const contactMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const contact = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1, 1)), contactMat);
  contact.rotation.x = -Math.PI / 2;
  contact.scale.set(2.25, 1.25, 1);
  contact.position.set(0.02, TABLE_TOP + 0.004, -0.28);
  scene.add(contact);

  /* ---------- booth ---------- */
  const booth = new THREE.Group();
  booth.position.set(0, 0, BOOTH_Z);
  scene.add(booth);

  const addMesh = (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    shadow: boolean,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(trackGeo(geometry), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Chrome-trimmed cherry plinth.
  addMesh(
    booth,
    extrudeRounded(1.88, 0.1, 1.02, 0.04, 0.01),
    matCherry,
    0,
    -1.45,
    0,
    true,
  );
  addMesh(
    booth,
    extrudeRounded(1.9, 0.025, 1.04, 0.01, 0.006),
    matChrome,
    0,
    -1.405,
    0,
    false,
  );

  // Cream enamel cabinet.
  addMesh(booth, extrudeRounded(CAB_W, CAB_H, CAB_D, 0.2, 0.025), matCream, 0, CAB_CY, 0, true);

  // Cherry kick band and chrome trim.
  addMesh(booth, extrudeRounded(1.7, 0.24, 0.05, 0.09, 0.012), matCherry, 0, -1.26, FRONT_Z + 0.005, false);
  addMesh(booth, extrudeRounded(1.64, 0.028, 0.035, 0.012, 0.006), matChrome, 0, -1.09, FRONT_Z + 0.004, false);

  // Viewfinder: chrome bezel, dark recess, lit screen, glass.
  const bezel = addMesh(
    booth,
    roundedFrame(1.04, 0.82, 0.18, 0.9, 0.675, 0.11, 0.055, 0.012),
    matChrome,
    0,
    VIEW_Y,
    FRONT_Z + 0.006,
    true,
  );
  bezel.castShadow = true;
  addMesh(booth, new THREE.PlaneGeometry(0.97, 0.72), matDark, 0, VIEW_Y, FRONT_Z + 0.002, false);
  const viewMat = trackMat(
    new THREE.MeshBasicMaterial({ map: viewTex, toneMapped: false }),
  );
  addMesh(booth, new THREE.PlaneGeometry(0.93, 0.7), viewMat, 0, VIEW_Y, FRONT_Z + 0.022, false);
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff6e8,
      roughness: 0.06,
      metalness: 0.1,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      envMapIntensity: 1.2,
    }),
  );
  const glass = addMesh(booth, new THREE.PlaneGeometry(0.93, 0.7), glassMat, 0, VIEW_Y, FRONT_Z + 0.04, false);
  glass.renderOrder = 2;

  // Brass rosettes and chrome rivets.
  for (const side of [-1, 1]) {
    const rosette = addMesh(
      booth,
      new THREE.CylinderGeometry(0.085, 0.085, 0.035, 28).rotateX(Math.PI / 2),
      matBrass,
      side * 0.7,
      VIEW_Y,
      FRONT_Z + 0.008,
      false,
    );
    rosette.receiveShadow = false;
    addMesh(
      booth,
      new THREE.SphereGeometry(0.036, 18, 12),
      matChrome,
      side * 0.7,
      VIEW_Y,
      FRONT_Z + 0.03,
      false,
    );
    const discRivets: Array<[number, number]> = [
      [0.78, 0.9],
      [0.78, -1.02],
    ];
    for (const [rx, ry] of discRivets) {
      addMesh(
        booth,
        new THREE.SphereGeometry(0.026, 16, 10),
        matChrome,
        side * rx,
        ry,
        FRONT_Z + 0.012,
        false,
      );
    }
  }

  // Mechanical press: chrome collar + cherry mushroom cap that travels in Z.
  const pressCollar = addMesh(
    booth,
    new THREE.CylinderGeometry(0.15, 0.17, 0.11, 32).rotateX(Math.PI / 2),
    matChrome,
    0,
    BTN_Y,
    FRONT_Z + 0.03,
    false,
  );
  pressCollar.receiveShadow = false;
  const pressCap = new THREE.Group();
  pressCap.position.set(0, BTN_Y, FRONT_Z + 0.09);
  booth.add(pressCap);
  addMesh(
    pressCap,
    new THREE.CylinderGeometry(0.118, 0.128, 0.075, 32).rotateX(Math.PI / 2),
    matCherry,
    0,
    0,
    0,
    true,
  );
  const pressDome = addMesh(
    pressCap,
    new THREE.SphereGeometry(0.118, 26, 16),
    matCherry,
    0,
    0,
    0.034,
    true,
  );
  pressDome.scale.z = 0.48;
  const PRESS_Z = pressCap.position.z;

  // Output slot plate, dark recess and two chrome rollers.
  addMesh(
    booth,
    roundedFrame(1.06, 0.18, 0.07, 0.86, 0.06, 0.03, 0.05, 0.01),
    matChrome,
    0,
    SLOT_Y,
    FRONT_Z + 0.01,
    false,
  );
  addMesh(booth, new THREE.PlaneGeometry(0.98, 0.14), matDark, 0, SLOT_Y, FRONT_Z + 0.004, false);
  const rollers: THREE.Mesh[] = [];
  for (const offset of [0.036, -0.036]) {
    const roller = addMesh(
      booth,
      new THREE.CylinderGeometry(ROLLER_RADIUS, ROLLER_RADIUS, 0.9, 22).rotateZ(Math.PI / 2),
      matChrome,
      0,
      SLOT_Y + offset,
      FRONT_Z + 0.05,
      false,
    );
    rollers.push(roller);
  }

  // Side crank wheel (right face, visible from the camera's 3/4 angle).
  const crankMount = addMesh(
    booth,
    new THREE.CylinderGeometry(0.095, 0.095, 0.03, 24).rotateZ(Math.PI / 2),
    matBrass,
    0.928,
    -0.36,
    0.08,
    false,
  );
  crankMount.receiveShadow = false;
  const crankSpin = new THREE.Group();
  crankSpin.position.set(0.952, -0.36, 0.08);
  booth.add(crankSpin);
  addMesh(
    crankSpin,
    new THREE.CylinderGeometry(0.15, 0.15, 0.032, 32).rotateZ(Math.PI / 2),
    matBrass,
    0,
    0,
    0,
    true,
  );
  addMesh(
    crankSpin,
    new THREE.CylinderGeometry(0.042, 0.042, 0.07, 20).rotateZ(Math.PI / 2),
    matChrome,
    0.025,
    0,
    0,
    false,
  );
  addMesh(
    crankSpin,
    new THREE.CylinderGeometry(0.02, 0.02, 0.1, 14).rotateZ(Math.PI / 2),
    matChrome,
    0.06,
    0.105,
    0,
    false,
  );
  addMesh(
    crankSpin,
    new THREE.SphereGeometry(0.036, 18, 12),
    matCherry,
    0.115,
    0.105,
    0,
    true,
  );

  // Cherry arch crown with chrome base band and enamel sign.
  addMesh(booth, crownGeometry(), matCherry, 0, 0, 0, true);
  addMesh(
    booth,
    extrudeRounded(1.87, 0.05, 0.98, 0.02, 0.008),
    matChrome,
    0,
    1.0,
    0,
    false,
  );
  const signMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xffffff,
      emissiveMap: signTex,
      emissiveIntensity: 0.22,
      transparent: true,
      roughness: 0.42,
      metalness: 0.0,
      envMapIntensity: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const signPlane = addMesh(
    booth,
    new THREE.PlaneGeometry(1.18, 0.4056),
    signMat,
    0,
    1.3,
    0.508,
    false,
  );
  signPlane.receiveShadow = false;

  /* ---------- marquee bulbs ---------- */
  const bulbMats: THREE.MeshStandardMaterial[] = [];
  const glowMats: THREE.SpriteMaterial[] = [];
  const glowSprites: THREE.Sprite[] = [];
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.043, 16, 12));
  const socketGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.026, 20).rotateX(Math.PI / 2));
  for (const [bx, by] of BULB_POINTS) {
    addMesh(booth, socketGeo, matChrome, bx, by, 0.505, false).receiveShadow = false;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffdfa8,
        emissive: new THREE.Color(0xff9440),
        emissiveIntensity: 0.9,
        roughness: 0.3,
        metalness: 0.0,
        envMapIntensity: 0.3,
      }),
    );
    const bulb = addMesh(booth, bulbGeo, mat, bx, by, 0.532, false);
    bulb.receiveShadow = false;
    const glowMat = trackMat(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffa458,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    );
    const sprite = new THREE.Sprite(glowMat);
    sprite.position.set(bx, by, 0.62);
    sprite.scale.set(0.2, 0.2, 1);
    booth.add(sprite);
    bulbMats.push(mat);
    glowMats.push(glowMat);
    glowSprites.push(sprite);
  }

  /* ---------- flexible photo strip ---------- */
  const stripPivot = new THREE.Group();
  stripPivot.position.set(0, SLOT_Y, HINGE_Z);
  scene.add(stripPivot);

  const SEG_U = 6;
  const SEG_V = 28;
  const VERT_COUNT = (SEG_U + 1) * (SEG_V + 1);
  const stripGeo = trackGeo(new THREE.BufferGeometry());
  const posArr = new Float32Array(VERT_COUNT * 3);
  const uvArr = new Float32Array(VERT_COUNT * 2);
  const indexArr: number[] = [];
  for (let j = 0; j < SEG_V; j++) {
    for (let i = 0; i < SEG_U; i++) {
      const a = j * (SEG_U + 1) + i;
      const b = a + 1;
      const c = a + (SEG_U + 1);
      const d = c + 1;
      indexArr.push(a, c, b, b, c, d);
    }
  }
  stripGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
  stripGeo.setAttribute("uv", new THREE.BufferAttribute(uvArr, 2));
  stripGeo.setIndex(indexArr);

  const stripMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: stripTex,
      roughness: 0.6,
      metalness: 0.0,
      side: THREE.DoubleSide,
      envMapIntensity: 0.35,
      shadowSide: THREE.DoubleSide,
    }),
  );
  const stripMesh = new THREE.Mesh(stripGeo, stripMat);
  stripMesh.castShadow = true;
  stripMesh.receiveShadow = false;
  stripMesh.frustumCulled = false;
  stripMesh.visible = false;
  stripPivot.add(stripMesh);

  const strip: StripState = {
    len: 0,
    bend: REST_BEND,
    cup: REST_CUP,
    tip: 0,
    show: 0,
    sway: 0,
  };
  let geoKey = "";

  function updateStripGeometry(): void {
    const key = `${strip.len.toFixed(4)}|${strip.bend.toFixed(4)}|${strip.cup.toFixed(4)}|${strip.tip.toFixed(4)}|${strip.show.toFixed(3)}`;
    if (key === geoKey) return;
    geoKey = key;
    const len = Math.max(0.0001, Math.min(STRIP_LEN, strip.len));
    const sweep = 1 - strip.show;
    let idx = 0;
    for (let j = 0; j <= SEG_V; j++) {
      const v = j / SEG_V;
      const s = v * len;
      const sFrac = s / STRIP_LEN;
      const sweepT = clamp01(s / SWEEP_LEN);
      const sweepZ = sweep * SWEEP_Z * sweepT * sweepT * (3 - 2 * sweepT);
      for (let i = 0; i <= SEG_U; i++) {
        const u = i / SEG_U;
        const ux = u - 0.5;
        const bulge = strip.cup * (1 - 4 * ux * ux);
        const ripple = strip.bend * Math.sin(s * 2.2 + 0.6) * Math.min(1, s * 2.4);
        const tip = strip.tip * Math.pow(v, 3);
        posArr[idx * 3] = ux * STRIP_W;
        posArr[idx * 3 + 1] = -s;
        posArr[idx * 3 + 2] = sweepZ + bulge + ripple + tip;
        uvArr[idx * 2] = u;
        uvArr[idx * 2 + 1] = 1 - sFrac;
        idx++;
      }
    }
    const posAttr = stripGeo.getAttribute("position") as THREE.BufferAttribute;
    const uvAttr = stripGeo.getAttribute("uv") as THREE.BufferAttribute;
    posAttr.needsUpdate = true;
    uvAttr.needsUpdate = true;
    stripGeo.computeVertexNormals();
    const normAttr = stripGeo.getAttribute("normal") as THREE.BufferAttribute;
    if (normAttr) normAttr.needsUpdate = true;
    stripGeo.computeBoundingSphere();
  }

  function applyStripPose(): void {
    const show = strip.show;
    stripPivot.position.set(SHOW_X * show, lerp(SLOT_Y, SHOW_PIVOT_Y, show), lerp(HINGE_Z, SHOW_Z, show));
    const scale = lerp(1, SHOW_SCALE, show);
    stripPivot.scale.setScalar(scale);
    stripPivot.rotation.set(SHOW_TILT_X * show, SHOW_TILT_Y * show, SHOW_TILT_Z * show + strip.sway);
    stripMesh.visible = strip.len > 0.002;
  }

  function updateVisuals(): void {
    applyStripPose();
    updateStripGeometry();
    const spin = strip.len / ROLLER_RADIUS;
    for (const roller of rollers) roller.rotation.x = spin;
    crankSpin.rotation.x = -strip.len / 0.15;
  }

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(0xfff1dc, 0x7a4a3a, 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe3c2, 2.5);
  keyLight.position.set(-3.4, 4.8, 5.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -3.2;
  keyLight.shadow.camera.right = 3.2;
  keyLight.shadow.camera.top = 3.4;
  keyLight.shadow.camera.bottom = -3.2;
  keyLight.shadow.camera.near = 1.5;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.camera.updateProjectionMatrix();
  keyLight.target.position.set(0, -0.2, 0);
  scene.add(keyLight);
  scene.add(keyLight.target);

  const fillLight = new THREE.DirectionalLight(0xffd2b0, 0.72);
  fillLight.position.set(4.2, 1.6, 3.2);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffc48a, 1.2);
  rimLight.position.set(1.8, 3.2, -3.6);
  scene.add(rimLight);

  const crownGlow = new THREE.PointLight(0xffb066, 1.3, 3.6, 2);
  crownGlow.position.set(0, 1.32, 1.15);
  scene.add(crownGlow);

  /* ---------- bulbs ---------- */
  function applyBulbs(): void {
    const t = wave ? clamp01((animTime - wave.start) / Math.max(0.001, wave.dur)) : 1;
    for (let i = 0; i < bulbMats.length; i++) {
      let level = bulbBase;
      if (wave && wave.kind === "flash") {
        level += wave.amp * Math.sin(Math.PI * t);
      } else if (wave && wave.kind === "chase") {
        const raw = t * wave.passes - i / bulbMats.length;
        const p = ((raw % 1) + 1) % 1;
        const bell = Math.pow(Math.max(0, Math.cos((p - 0.5) * Math.PI)), 3);
        level += wave.amp * (1 - t * 0.35) * bell;
      }
      bulbMats[i].emissiveIntensity = 0.08 + level * 0.95;
      glowMats[i].opacity = 0.05 + level * 0.26;
      const s = 0.12 + level * 0.075;
      glowSprites[i].scale.set(s, s, 1);
    }
    crownGlow.intensity = 0.9 + bulbBase * 0.7;
  }

  function startWave(kind: WaveKind, dur: number, amp: number, passes = 1): void {
    if (reduce) {
      wave = null;
      applyBulbs();
      return;
    }
    wave = { kind, start: animTime, dur, amp, passes };
    applyBulbs();
    scheduleFrame();
  }

  /* ---------- camera framing ---------- */
  const camBox: FitBox = { ...FIT_IDLE };

  function applyCamera(): void {
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const fracW = Math.max(0.2, (safeW * 0.92) / vw);
    const fracH = Math.max(0.2, (safeH * 0.92) / vh);
    const distH = camBox.h / (2 * tanHalf * fracH);
    const distW = camBox.w / (2 * tanHalf * camera.aspect * fracW);
    const dist = Math.max(distH, distW);
    camera.position.set(
      VIEW_DIR.x * dist,
      camBox.cy + VIEW_DIR.y * dist,
      VIEW_DIR.z * dist,
    );
    camera.lookAt(0, camBox.cy, 0);
    camera.updateMatrixWorld();
  }

  function applyViewOffset(): void {
    camera.setViewOffset(vw, vh, vw / 2 - safeCx, vh / 2 - safeCy, vw, vh);
  }

  function startCamera(target: FitBox, dur: number): void {
    const alreadyThere =
      Math.abs(camBox.w - target.w) < 0.005 &&
      Math.abs(camBox.h - target.h) < 0.005 &&
      Math.abs(camBox.cy - target.cy) < 0.005 &&
      !tweens.some((tw) => (tw as Tween & { channel?: string }).channel === "cam");
    cancelChannel("cam");
    if (alreadyThere && dur > 0) return;
    if (reduce || dur <= 0) {
      camBox.w = target.w;
      camBox.h = target.h;
      camBox.cy = target.cy;
      applyCamera();
      return;
    }
    const from = { ...camBox };
    addTween("cam", {
      dur,
      ease: easeInOutCubic,
      step: (e) => {
        camBox.w = lerp(from.w, target.w, e);
        camBox.h = lerp(from.h, target.h, e);
        camBox.cy = lerp(from.cy, target.cy, e);
        applyCamera();
      },
    });
  }

  /* ---------- tween loop ---------- */
  function addTween(
    channel: string,
    opts: {
      dur: number;
      delay?: number;
      ease?: (t: number) => number;
      step: (eased: number, raw: number) => void;
      done?: () => void;
    },
  ): Tween {
    const tw: Tween = {
      elapsed: 0,
      delay: opts.delay ?? 0,
      dur: opts.dur,
      ease: opts.ease ?? easeOutCubic,
      step: opts.step,
      done: opts.done,
    };
    (tw as Tween & { channel?: string }).channel = channel;
    tweens.push(tw);
    scheduleFrame();
    return tw;
  }

  function cancelChannel(channel: string): void {
    tweens = tweens.filter(
      (tw) => (tw as Tween & { channel?: string }).channel !== channel,
    );
  }

  function cancelAllTweens(): void {
    tweens = [];
  }

  function scheduleFrame(): void {
    if (destroyed || raf || document.hidden) return;
    lastTs = 0;
    raf = requestAnimationFrame(frame);
  }

  function requestRenderNow(): void {
    if (destroyed || document.hidden) return;
    if (raf) return;
    renderNow();
  }

  function renderNow(): void {
    if (destroyed || document.hidden) return;
    updateVisuals();
    renderer.render(scene, camera);
  }

  function frame(ts: number): void {
    raf = 0;
    if (destroyed) return;
    if (document.hidden) return;
    const dt = lastTs === 0 ? 1 / 60 : Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    let running = false;
    const finished: Tween[] = [];
    for (const tw of tweens) {
      tw.elapsed += dt;
      if (tw.elapsed < tw.delay) {
        running = true;
        continue;
      }
      const raw = Math.min(1, (tw.elapsed - tw.delay) / Math.max(0.001, tw.dur));
      tw.step(tw.ease(raw), raw);
      if (raw >= 1) finished.push(tw);
      else running = true;
    }
    if (finished.length > 0) {
      tweens = tweens.filter((tw) => !finished.includes(tw));
      for (const tw of finished) tw.done?.();
    }

    if (wave) {
      animTime += dt;
      if (animTime >= wave.start + wave.dur) wave = null;
      applyBulbs();
    }

    updateVisuals();
    renderer.render(scene, camera);

    if (!destroyed && (running || tweens.length > 0 || wave)) {
      scheduleFrame();
    }
  }

  /* ---------- viewfinder helpers ---------- */
  const COUNT_INDEX: Record<Exclude<VintageCount, null>, number> = {
    "3": 0,
    "2": 1,
    "1": 2,
    smile: 2,
  };

  function cycleStep(): void {
    cycleTimer = null;
    if (destroyed || reduce || phase !== "idle" || document.hidden) return;
    const current = view.bIndex;
    const next = (current + 1) % 3;
    view.aIndex = current;
    view.bIndex = next;
    view.dotIndex = next;
    view.overlay = null;
    view.mix = 0;
    drawView();
    addTween("view", {
      dur: 0.52,
      ease: easeInOutQuad,
      step: (e) => {
        view.mix = e;
        drawView();
      },
      done: () => {
        view.aIndex = next;
        view.mix = 1;
        drawView();
        scheduleCycle();
      },
    });
  }

  function clearCycle(): void {
    if (cycleTimer !== null) {
      window.clearTimeout(cycleTimer);
      cycleTimer = null;
    }
  }

  function scheduleCycle(): void {
    clearCycle();
    if (destroyed || reduce || phase !== "idle" || document.hidden) return;
    cycleTimer = window.setTimeout(cycleStep, 2400);
  }

  /* ---------- press / strip helpers ---------- */
  const press = { p: 0 };

  function setPress(target: number, dur: number): void {
    cancelChannel("press");
    if (reduce || dur <= 0) {
      press.p = target;
      pressCap.position.z = PRESS_Z - press.p * 0.055;
      return;
    }
    const from = press.p;
    addTween("press", {
      dur,
      ease: easeOutCubic,
      step: (e) => {
        press.p = lerp(from, target, e);
        pressCap.position.z = PRESS_Z - press.p * 0.055;
      },
    });
  }

  function releaseGestureCapture(): void {
    if (!gesture) return;
    const id = gesture.pointerId;
    gesture = null;
    canvas.style.cursor = "";
    try {
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    } catch {
      /* ignore */
    }
  }

  function springBackToReady(): void {
    cancelChannel("pull");
    if (reduce) {
      strip.len = READY_LEN;
      strip.bend = REST_BEND;
      strip.cup = REST_CUP;
      strip.tip = 0;
      strip.sway = 0;
      renderNow();
      return;
    }
    const fromLen = strip.len;
    const fromBend = strip.bend;
    const fromCup = strip.cup;
    addTween("pull", {
      dur: 0.4,
      ease: easeOutCubic,
      step: (e) => {
        strip.len = lerp(fromLen, READY_LEN, e);
        const settle = Math.sin(e * Math.PI * 2) * (1 - e) * 0.012;
        strip.bend = lerp(fromBend, REST_BEND, e) + settle;
        strip.cup = lerp(fromCup, REST_CUP, e);
        strip.tip = 0;
      },
      done: () => {
        strip.len = READY_LEN;
        strip.bend = REST_BEND;
        strip.cup = REST_CUP;
        strip.tip = 0;
        renderNow();
      },
    });
    if (!reduce) {
      cancelChannel("sway");
      addTween("sway", {
        dur: 1.1,
        ease: (t) => t,
        step: (_e, raw) => {
          strip.sway = Math.sin(raw * Math.PI * 4) * (1 - raw) * 0.055;
        },
        done: () => {
          strip.sway = 0;
        },
      });
    }
  }

  function commitCollect(): void {
    if (committing || phase !== "pull") return;
    committing = true;
    releaseGestureCapture();
    haptic(12);
    callbacks.onCollected();
  }

  /* ---------- phase transitions ---------- */
  function setPhase(next: VintagePhase): void {
    if (destroyed) return;
    if (next === phase) return;
    phase = next;
    committing = false;
    releaseGestureCapture();
    cancelChannel("view");
    cancelChannel("flash");
    cancelChannel("strip");
    cancelChannel("pull");
    cancelChannel("sway");
    cancelChannel("press");
    view.overlay = null;
    view.flash = 0;
    view.mix = 1;
    view.aIndex = view.bIndex;

    if (next === "idle") {
      clearCycle();
      setPress(0, 0);
      startCamera(FIT_IDLE, 0.55);
      bulbBase = 0.8;
      wave = null;
      applyBulbs();
      view.aIndex = 0;
      view.bIndex = 0;
      view.dotIndex = 0;
      drawView();

      if (reduce) {
        strip.len = 0;
        strip.show = 0;
        strip.sway = 0;
        strip.bend = REST_BEND;
        strip.cup = REST_CUP;
        strip.tip = 0;
        renderNow();
        return;
      }
      if (strip.len > 0.002 || strip.show > 0.002) {
        const fromLen = strip.len;
        const fromShow = strip.show;
        addTween("strip", {
          dur: 0.32,
          ease: easeOutCubic,
          step: (e) => {
            strip.len = lerp(fromLen, 0, e);
            strip.show = lerp(fromShow, 0, e);
            strip.tip = 0;
          },
          done: () => {
            strip.len = 0;
            strip.show = 0;
            strip.sway = 0;
            strip.bend = REST_BEND;
            strip.cup = REST_CUP;
            strip.tip = 0;
            renderNow();
          },
        });
      } else {
        strip.len = 0;
        strip.show = 0;
        strip.sway = 0;
        renderNow();
      }
      scheduleCycle();
      return;
    }

    if (next === "counting") {
      clearCycle();
      startCamera(FIT_IDLE, 0.4);
      setPress(1, 0.14);
      bulbBase = 0.66;
      startWave("chase", 0.7, 0.42, 1.35);
      drawView();
      renderNow();
      return;
    }

    if (next === "feeding") {
      clearCycle();
      setPress(0, 0.42);
      startCamera(FIT_ACTIVE, 0.55);
      bulbBase = 0.88;
      startWave("chase", 0.9, 0.16, 2);
      drawView();
      if (reduce) {
        strip.len = READY_LEN;
        strip.tip = 0;
        strip.bend = REST_BEND;
        strip.cup = REST_CUP;
        strip.sway = 0;
        renderNow();
        return;
      }
      const startLen = Math.min(strip.len, READY_LEN);
      addTween("strip", {
        dur: FEED_MS / 1000,
        ease: easeOutCubic,
        step: (e) => {
          strip.len = lerp(startLen, READY_LEN, e);
          const p = Math.sin(Math.PI * e);
          strip.tip = 0.085 * p;
          strip.bend = REST_BEND + 0.03 * p;
          strip.cup = REST_CUP + 0.008 * p;
          strip.sway = Math.sin(e * Math.PI * 4) * 0.03 * e;
        },
        done: () => {
          strip.len = READY_LEN;
          strip.tip = 0;
          strip.bend = REST_BEND;
          strip.cup = REST_CUP;
          strip.sway = 0;
          renderNow();
        },
      });
      renderNow();
      return;
    }

    if (next === "pull") {
      clearCycle();
      startCamera(FIT_ACTIVE, 0.4);
      if (press.p > 0.001) setPress(0, 0.2);
      strip.show = 0;
      strip.len = READY_LEN;
      strip.bend = REST_BEND;
      strip.cup = REST_CUP;
      strip.tip = 0;
      strip.sway = 0;
      bulbBase = 0.84;
      startWave("chase", 1.05, 0.26, 2);
      drawView();
      if (!reduce) {
        addTween("sway", {
          dur: 1.5,
          ease: (t) => t,
          step: (_e, raw) => {
            strip.sway = Math.sin(raw * Math.PI * 3) * (1 - raw) * 0.07;
          },
          done: () => {
            strip.sway = 0;
          },
        });
      }
      renderNow();
      return;
    }

    // done
    clearCycle();
    startCamera(FIT_DONE, 0.68);
    if (press.p > 0.001) setPress(0, 0.18);
    bulbBase = 0.84;
    startWave("chase", 1.25, 0.32, 2);
    drawView();

    if (reduce) {
      strip.len = STRIP_LEN;
      strip.show = 1;
      strip.bend = SHOW_BEND;
      strip.cup = SHOW_CUP;
      strip.tip = 0;
      strip.sway = 0;
      renderNow();
      return;
    }

    const fromLen = Math.max(strip.len, READY_LEN);
    const fromBend = strip.bend;
    const fromCup = strip.cup;
    const fromTip = strip.tip;
    addTween("strip", {
      dur: COLLECT_MS / 1000,
      ease: easeOutCubic,
      step: (e) => {
        strip.show = e;
        strip.len = lerp(fromLen, STRIP_LEN, Math.min(1, e * 1.8));
        strip.bend = lerp(fromBend, SHOW_BEND, e);
        strip.cup = lerp(fromCup, SHOW_CUP, e);
        strip.tip = lerp(fromTip, 0, Math.min(1, e * 2));
      },
      done: () => {
        strip.len = STRIP_LEN;
        strip.show = 1;
        strip.bend = SHOW_BEND;
        strip.cup = SHOW_CUP;
        strip.tip = 0;
        renderNow();
      },
    });
    addTween("sway", {
      dur: 2.2,
      delay: 0.1,
      ease: (t) => t,
      step: (_e, raw) => {
        strip.sway = Math.sin(raw * Math.PI * 4) * (1 - raw) * 0.075;
      },
      done: () => {
        strip.sway = 0;
      },
    });
  }

  function setCount(count: VintageCount): void {
    if (destroyed) return;
    if (phase !== "counting") {
      // Only the countdown drives the overlay; ignore other phases.
      if (count === null) {
        view.overlay = null;
        drawView();
      }
      return;
    }
    if (count === null) {
      view.overlay = null;
      drawView();
      return;
    }
    const target = COUNT_INDEX[count];
    const overlay = count === "smile" ? smileLabel : count;
    const prev = view.bIndex;
    view.aIndex = prev;
    view.bIndex = target;
    view.dotIndex = target;
    view.overlay = overlay;
    view.mix = reduce ? 1 : 0;
    drawView();

    cancelChannel("view");
    cancelChannel("flash");
    if (!reduce) {
      addTween("view", {
        dur: 0.3,
        ease: easeOutCubic,
        step: (e) => {
          view.mix = e;
          drawView();
        },
        done: () => {
          view.aIndex = target;
          view.mix = 1;
          drawView();
        },
      });
      if (count === "smile") {
        view.flash = 0.85;
        addTween("flash", {
          dur: 0.46,
          ease: easeOutCubic,
          step: (e) => {
            view.flash = 0.85 * (1 - e);
            drawView();
          },
          done: () => {
            view.flash = 0;
            drawView();
          },
        });
      }
    } else {
      view.aIndex = target;
      view.mix = 1;
    }

    if (count === "smile") {
      startWave("flash", 0.42, 0.42);
    } else {
      startWave("chase", 0.7, 0.42, 1.35);
    }
    requestRenderNow();
  }

  /* ---------- pointer interaction ---------- */
  const tmpVec = new THREE.Vector3();

  function toScreen(x: number, y: number, z: number, matrix: THREE.Matrix4): { x: number; y: number } {
    tmpVec.set(x, y, z).applyMatrix4(matrix).project(camera);
    return {
      x: (tmpVec.x * 0.5 + 0.5) * vw,
      y: (-tmpVec.y * 0.5 + 0.5) * vh,
    };
  }

  function eventPos(event: PointerEvent): { x: number; y: number } {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (vw / Math.max(1, rect.width)),
      y: (event.clientY - rect.top) * (vh / Math.max(1, rect.height)),
    };
  }

  function hitStrip(x: number, y: number, margin: number): boolean {
    if (strip.len < 0.05 || strip.show > 0.4) return false;
    // Measure the projected bounds of the actual deformed vertices so the touch
    // target tracks the curved, forward-swept strip and its hanging grip.
    updateStripGeometry();
    stripPivot.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    const m = stripPivot.matrixWorld;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < VERT_COUNT; i++) {
      tmpVec
        .set(posArr[i * 3], posArr[i * 3 + 1], posArr[i * 3 + 2])
        .applyMatrix4(m)
        .project(camera);
      const sx = (tmpVec.x * 0.5 + 0.5) * vw;
      const sy = (-tmpVec.y * 0.5 + 0.5) * vh;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }
    return (
      x >= minX - margin &&
      x <= maxX + margin &&
      y >= minY - margin &&
      y <= maxY + margin
    );
  }

  function hitPressButton(x: number, y: number, margin: number): boolean {
    if (phase !== "idle") return false;
    camera.updateMatrixWorld();
    const identity = new THREE.Matrix4();
    const buttonZ = FRONT_Z + BOOTH_Z + 0.09;
    const center = toScreen(0, BTN_Y, buttonZ, identity);
    const edge = toScreen(0.16, BTN_Y, buttonZ, identity);
    const radius = Math.hypot(edge.x - center.x, edge.y - center.y);
    return Math.hypot(x - center.x, y - center.y) <= Math.max(radius + margin, margin + 26);
  }

  function computeTravelPx(): number {
    camera.updateMatrixWorld();
    const identity = new THREE.Matrix4();
    const top = toScreen(0, SLOT_Y, HINGE_Z, identity);
    const bottom = toScreen(0, SLOT_Y - STRIP_LEN, HANG_Z, identity);
    const fullPx = Math.hypot(bottom.x - top.x, bottom.y - top.y);
    return Math.max(64, fullPx * (1 - READY_FRAC) * 0.92);
  }

  function applyDragLen(nextLen: number): void {
    const progress = clamp01((nextLen - READY_LEN) / (STRIP_LEN - READY_LEN));
    strip.len = nextLen;
    strip.bend = lerp(REST_BEND, 0.015, progress);
    strip.cup = lerp(REST_CUP, 0.02, progress);
    strip.tip = 0;
    strip.show = 0;
    strip.sway = 0;
    renderNow();
  }

  function onPointerDown(event: PointerEvent): void {
    if (destroyed || gesture) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (committing) return;
    const pos = eventPos(event);
    const margin = event.pointerType === "touch" ? 30 : 14;

    if (phase === "pull" && hitStrip(pos.x, pos.y, margin)) {
      event.preventDefault();
      cancelChannel("pull");
      cancelChannel("sway");
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
      const startProgress = clamp01((strip.len - READY_LEN) / (STRIP_LEN - READY_LEN));
      if (startProgress > 0.02) {
        // Grabbing mid-spring: keep the current length.
      }
      gesture = {
        kind: "strip",
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startLen: strip.len,
        startTime: performance.now(),
        travelPx: computeTravelPx(),
        maxMove: 0,
        reachedFull: startProgress >= 0.98,
      };
      canvas.style.cursor = "grabbing";
      haptic(5);
      return;
    }

    if (phase === "idle" && hitPressButton(pos.x, pos.y, margin)) {
      event.preventDefault();
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        /* ignore */
      }
      gesture = {
        kind: "press",
        pointerId: event.pointerId,
        startX: pos.x,
        startY: pos.y,
        startTime: performance.now(),
        maxMove: 0,
      };
      return;
    }
  }

  function onPointerMove(event: PointerEvent): void {
    if (destroyed) return;
    const pos = eventPos(event);
    if (!gesture) {
      if (event.pointerType === "mouse") {
        const margin = 12;
        if (phase === "pull" && hitStrip(pos.x, pos.y, margin)) {
          canvas.style.cursor = "grab";
        } else if (phase === "idle" && hitPressButton(pos.x, pos.y, margin)) {
          canvas.style.cursor = "pointer";
        } else {
          canvas.style.cursor = "";
        }
      }
      return;
    }
    if (gesture.pointerId !== event.pointerId) return;

    if (gesture.kind === "strip") {
      event.preventDefault();
      const dy = event.clientY - gesture.startY;
      const dxClient = event.clientX - gesture.startX;
      gesture.maxMove = Math.max(gesture.maxMove, Math.hypot(dxClient, dy));
      const extra = (STRIP_LEN - READY_LEN) * (dy / gesture.travelPx);
      const next = Math.min(STRIP_LEN, Math.max(READY_LEN, gesture.startLen + extra));
      if (next >= STRIP_LEN - 0.0005 && !gesture.reachedFull) {
        gesture.reachedFull = true;
        haptic(8);
      }
      applyDragLen(next);
      return;
    }

    const dxPress = pos.x - gesture.startX;
    const dyPress = pos.y - gesture.startY;
    gesture.maxMove = Math.max(gesture.maxMove, Math.hypot(dxPress, dyPress));
  }

  function endGesture(event: PointerEvent, cancelled: boolean): void {
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const active = gesture;
    gesture = null;
    canvas.style.cursor = "";
    try {
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    } catch {
      /* ignore */
    }

    if (active.kind === "press") {
      if (cancelled) return;
      const elapsed = performance.now() - active.startTime;
      if (active.maxMove < 14 && elapsed < 750) {
        callbacks.onStartRequest();
      }
      return;
    }

    if (cancelled) {
      springBackToReady();
      return;
    }

    const elapsed = performance.now() - active.startTime;
    const isTap = active.maxMove < 10 && elapsed < 650;
    const progress = (strip.len - READY_LEN) / (STRIP_LEN - READY_LEN);
    if (isTap || progress >= 0.82) {
      commitCollect();
    } else {
      springBackToReady();
    }
  }

  function onPointerUp(event: PointerEvent): void {
    endGesture(event, false);
  }
  function onPointerCancel(event: PointerEvent): void {
    endGesture(event, true);
  }
  function onLostPointerCapture(event: PointerEvent): void {
    if (gesture && gesture.pointerId === event.pointerId) {
      endGesture(event, true);
    }
  }
  function onPointerLeave(): void {
    if (!gesture) canvas.style.cursor = "";
  }
  function onContextLost(event: Event): void {
    event.preventDefault();
    if (destroyed) return;
    callbacks.onFailure();
  }

  /* ---------- sizing & lifecycle ---------- */
  function measure(): void {
    if (destroyed) return;
    const cRect = container.getBoundingClientRect();
    const sRect = safeEl.getBoundingClientRect();
    vw = Math.max(1, Math.round(cRect.width));
    vh = Math.max(1, Math.round(cRect.height));
    let sx = sRect.left - cRect.left;
    let sy = sRect.top - cRect.top;
    let sw = sRect.width;
    let sh = sRect.height;
    if (sw < 10 || sh < 10) {
      sx = 0;
      sy = Math.min(56, vh * 0.15);
      sw = vw;
      sh = Math.max(40, vh - sy - vh * 0.2);
    }
    safeW = sw;
    safeH = sh;
    safeCx = sx + sw / 2;
    safeCy = sy + sh / 2;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    applyViewOffset();
    applyCamera();
    renderNow();
  }

  const motionQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  const onMotionChange = (event: MediaQueryListEvent): void => {
    reduce = event.matches;
    if (reduce) {
      clearCycle();
    } else if (phase === "idle") {
      scheduleCycle();
    }
    renderNow();
  };
  if (motionQuery) {
    reduce = motionQuery.matches || reduce;
    motionQuery.addEventListener?.("change", onMotionChange);
  }

  const onVisibility = (): void => {
    if (destroyed) return;
    if (document.hidden) {
      clearCycle();
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      return;
    }
    if (tweens.length > 0 || wave) {
      scheduleFrame();
    } else {
      renderNow();
    }
    if (phase === "idle") scheduleCycle();
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);
  canvas.addEventListener("lostpointercapture", onLostPointerCapture);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("webglcontextlost", onContextLost, false);
  document.addEventListener("visibilitychange", onVisibility);

  const resizeObserver =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => measure())
      : null;
  resizeObserver?.observe(container);
  resizeObserver?.observe(safeEl);
  window.addEventListener("resize", measure);

  // Redraw canvas lettering once the page fonts are ready.
  const fonts = typeof document !== "undefined" ? document.fonts : undefined;
  if (fonts && typeof fonts.ready?.then === "function") {
    fonts.ready
      .then(() => {
        if (destroyed) return;
        redrawArt();
        renderNow();
      })
      .catch(() => {
        /* Keep the fallback lettering. */
      });
  }

  // Initial paint: steady ready lights, first memory in the viewfinder.
  try {
    pressCap.position.z = PRESS_Z;
    bulbBase = 0.8;
    applyBulbs();
    measure();
    scheduleCycle();
  } catch {
    destroy();
    return null;
  }

  function destroy(): void {
    if (destroyed) return;
    destroyed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    clearCycle();
    cancelAllTweens();
    wave = null;
    gesture = null;

    resizeObserver?.disconnect();
    window.removeEventListener("resize", measure);
    document.removeEventListener("visibilitychange", onVisibility);
    motionQuery?.removeEventListener?.("change", onMotionChange);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerCancel);
    canvas.removeEventListener("lostpointercapture", onLostPointerCapture);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("webglcontextlost", onContextLost, false);

    for (const img of imageEls) {
      img.onload = null;
      img.onerror = null;
    }

    for (const geo of geometries) geo.dispose();
    for (const mat of materials) mat.dispose();
    for (const tex of textures) tex.dispose();
    envTarget?.dispose();
    scene.environment = null;

    renderer.dispose();
    try {
      renderer.forceContextLoss();
    } catch {
      /* ignore */
    }
    if (canvas.parentElement === container) {
      container.removeChild(canvas);
    }
  }

  return { setPhase, setCount, destroy };
}
