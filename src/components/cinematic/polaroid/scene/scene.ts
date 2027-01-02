import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ALBUM_PHOTOS } from "../../album/album-textures";
import type { CinematicPhoto } from "../../types";
import { drawBrandMark, drawPrintFace } from "./print-texture";

/** Eject animation length; the UI starts developing when this elapses. */
export const EJECT_MS = 900;
/** Auto-development time with no touches. */
export const DEVELOP_MS = 6500;

const PHOTO_COUNT = 3;
const FOV = 30;
const ELEV = 0.78;
const AZIMUTH = -0.055;
const UP = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);

const PRINT_W = 0.8;
const PRINT_H = 0.96;
const PRINT_TILT = 0.5;
const REST_Y = 0.032;
const LAYER_STEP = 0.004;
const SLOT_Y = 0.158;
const START_Z = -0.235;

interface RestPose {
  x: number;
  z: number;
  yaw: number;
}

/** Portrait fan: the back pair tucks its top corners together over the captions. */
const LAYOUT_PORTRAIT: readonly RestPose[] = [
  { x: -0.4, z: 0.56, yaw: -0.18 },
  { x: 0.4, z: 0.61, yaw: 0.18 },
  { x: 0.0, z: 1.95, yaw: 0.035 },
];

/** Wide stage: spread the prints across the tabletop instead of stacking depth. */
const LAYOUT_WIDE: readonly RestPose[] = [
  { x: -0.78, z: 0.84, yaw: 0.12 },
  { x: 0.78, z: 0.87, yaw: -0.12 },
  { x: 0.0, z: 1.0, yaw: 0.03 },
];

const INSPECT_MS = 420;
const REPLAY_MS = 360;
const TAP_MOVE_PX = 8;

export interface PolaroidCallbacks {
  /** Tap on the canvas; printIndex is the hit print or null for empty space. */
  onTap: (printIndex: number | null) => void;
  /** Drag / shake agitation while a print is developing, as progress delta. */
  onAgitate: (progressDelta: number) => void;
  /** WebGL context was lost; the component switches to the DOM fallback. */
  onContextLost: () => void;
}

export interface PolaroidHandle {
  takePhoto(index: number): void;
  showCompleted(): void;
  setDevelop(index: number, progress: number): void;
  pulseAgitate(index: number): void;
  setInspect(index: number | null): void;
  replay(): void;
  setReducedMotion(value: boolean): void;
  dispose(): void;
}

export interface PolaroidSceneOptions {
  reduced: boolean;
  callbacks: PolaroidCallbacks;
  photos?: readonly CinematicPhoto[];
}

const PRINT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalW;
  void main() {
    vUv = uv;
    vec3 p = position;
    // A whisper of paper bow so the print catches light like a real sheet.
    float bx = uv.x - 0.5;
    float by = uv.y - 0.5;
    p.z += (bx * bx * 0.05 + by * by * 0.032) * 0.42;
    vec3 n = normalize(vec3(-bx * 0.11, -by * 0.07, 1.0));
    vNormalW = normalize(mat3(modelMatrix) * n);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const PRINT_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uDevelop;
  varying vec2 vUv;
  varying vec3 vNormalW;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.55;
    for (int i = 0; i < 4; i++) {
      v += amp * vnoise(p);
      p = p * 2.03 + vec2(13.1, 7.7);
      amp *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 developed = texture2D(uMap, vUv).rgb;
    float p = clamp(uDevelop, 0.0, 1.0);

    // Undeveloped instant film: milky cream with faint cool halide mottling.
    float mott = fbm(vUv * vec2(3.4, 4.2) + 2.0);
    float fine = vnoise(vUv * 26.0);
    vec3 blank = mix(vec3(0.918, 0.882, 0.824), vec3(0.972, 0.949, 0.912), mott);
    blank = mix(blank, vec3(0.848, 0.878, 0.850), 0.20 * smoothstep(0.55, 0.86, mott));
    blank += (fine - 0.5) * 0.02;

    // Chemistry spreads unevenly: a mottled front while corners lag behind.
    float flow = fbm(vUv * vec2(2.7, 3.1) + vec2(4.3, 1.2)) * 0.62
      + fbm(vUv * 7.3 + 1.7) * 0.24;
    vec2 q = vUv - 0.5;
    float edgeLag = smoothstep(0.30, 0.74, length(q * vec2(1.06, 0.94))) * 0.22;
    float front = p * 1.98 - (0.52 + flow * 0.56 + edgeLag * (1.0 - p));
    float reveal = smoothstep(0.0, 0.26, front);
    reveal = mix(reveal, 1.0, smoothstep(0.88, 1.0, p));
    reveal = mix(reveal, 0.0, 1.0 - smoothstep(0.0, 0.06, p));

    // Pale silver band at the advancing edge with a cool cast that warms up.
    float band = smoothstep(0.0, 0.24, front) * (1.0 - smoothstep(0.24, 0.64, front));
    vec3 devTint = developed * mix(vec3(0.945, 0.968, 1.015), vec3(1.0), smoothstep(0.3, 1.0, p));
    vec3 col = mix(blank, devTint, reveal);
    col = mix(col, vec3(0.888, 0.902, 0.858), band * 0.28);

    // Static fine grain and a soft paper sheen (no frame-to-frame shimmer).
    float grain = (hash21(floor(vUv * vec2(512.0, 614.0))) - 0.5) * 0.02;
    col += grain * (0.4 + 0.6 * reveal);
    float sheen = smoothstep(0.85, 0.12, vUv.x + vUv.y * 0.9) * 0.045;
    col += sheen;

    vec3 keyDir = normalize(vec3(-0.42, 0.72, 0.54));
    float diff = max(dot(normalize(vNormalW), keyDir), 0.0);
    col *= 0.86 + 0.15 * diff;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function smoothstep01(value: number): number {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t: number): number {
  const p = clamp01(t);
  return 1 - Math.pow(1 - p, 3);
}

function easeInCubic(t: number): number {
  const p = clamp01(t);
  return p * p * p;
}

function easeInOutCubic(t: number): number {
  const p = clamp01(t);
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}

interface Spring {
  value: number;
  vel: number;
}

/** Integrates a damped spring; returns true while it is still in motion. */
function stepSpring(
  s: Spring,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
  snap = 0.0006,
): boolean {
  if (Math.abs(s.value - target) < snap && Math.abs(s.vel) < snap * 4) {
    const wasMoving = s.value !== target || s.vel !== 0;
    s.value = target;
    s.vel = 0;
    return wasMoving;
  }
  const acc = (target - s.value) * stiffness - s.vel * damping;
  s.vel += acc * dt;
  s.value += s.vel * dt;
  return true;
}

export function createPolaroidScene(
  host: HTMLElement,
  stageEl: HTMLElement,
  options: PolaroidSceneOptions,
): PolaroidHandle | null {
  // Probe before constructing the renderer so unsupported devices stay quiet.
  const probe = document.createElement("canvas");
  const probeGl = probe.getContext("webgl2") ?? probe.getContext("webgl");
  if (!probeGl) return null;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  const canvas = renderer.domElement;
  canvas.style.position = "absolute";
  canvas.style.inset = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  canvas.style.pointerEvents = "none";
  canvas.style.userSelect = "none";
  canvas.style.setProperty("-webkit-user-select", "none");
  canvas.setAttribute("aria-hidden", "true");
  host.appendChild(canvas);

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const coarse =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;

  let destroyed = false;
  let cleaned = false;
  let reduce = options.reduced;
  let activePoses: readonly RestPose[] = LAYOUT_PORTRAIT;
  const callbacks = options.callbacks;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const regGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const regMat = <T extends THREE.Material>(mat: T): T => {
    materials.push(mat);
    return mat;
  };
  const regTex = <T extends THREE.Texture>(tex: T): T => {
    textures.push(tex);
    return tex;
  };

  /* ---------- Canvas textures ---------- */

  function makeGlowTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(255, 255, 255, 1)");
      g.addColorStop(0.34, "rgba(255, 255, 255, 0.62)");
      g.addColorStop(0.68, "rgba(255, 255, 255, 0.16)");
      g.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeBlobTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, "rgba(58, 26, 35, 0.62)");
      g.addColorStop(0.48, "rgba(58, 26, 35, 0.42)");
      g.addColorStop(0.78, "rgba(58, 26, 35, 0.14)");
      g.addColorStop(1, "rgba(58, 26, 35, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeTableTexture(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (ctx) {
      const base = ctx.createLinearGradient(0, 0, 512, 512);
      base.addColorStop(0, "#fdf2e5");
      base.addColorStop(0.48, "#f5e0d0");
      base.addColorStop(1, "#ecd0c0");
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 512);

      const pool = ctx.createRadialGradient(170, 120, 10, 170, 120, 330);
      pool.addColorStop(0, "rgba(255, 250, 242, 0.68)");
      pool.addColorStop(0.55, "rgba(255, 248, 238, 0.22)");
      pool.addColorStop(1, "rgba(255, 248, 238, 0)");
      ctx.fillStyle = pool;
      ctx.fillRect(0, 0, 512, 512);

      const shade = ctx.createRadialGradient(440, 470, 20, 440, 470, 300);
      shade.addColorStop(0, "rgba(190, 126, 116, 0.3)");
      shade.addColorStop(1, "rgba(190, 126, 116, 0)");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 512, 512);

      // Soft seamless-paper mottling.
      let seed = 99173;
      const rnd = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < 420; i++) {
        const x = rnd() * 512;
        const y = rnd() * 512;
        const r = 1 + rnd() * 3.2;
        ctx.fillStyle =
          rnd() > 0.5 ? "rgba(255, 250, 242, 0.05)" : "rgba(150, 92, 86, 0.035)";
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeEnvSource(): THREE.CanvasTexture {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");
    if (ctx) {
      const sky = ctx.createLinearGradient(0, 0, 0, 256);
      sky.addColorStop(0, "#fff8ee");
      sky.addColorStop(0.46, "#f7ddd3");
      sky.addColorStop(0.72, "#e9c1b6");
      sky.addColorStop(1, "#cfa391");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 512, 256);

      const softbox = ctx.createRadialGradient(132, 74, 4, 132, 74, 86);
      softbox.addColorStop(0, "rgba(255, 255, 252, 1)");
      softbox.addColorStop(0.4, "rgba(255, 248, 236, 0.75)");
      softbox.addColorStop(1, "rgba(255, 248, 236, 0)");
      ctx.fillStyle = softbox;
      ctx.fillRect(20, 0, 240, 190);

      const fill = ctx.createRadialGradient(394, 106, 4, 394, 106, 70);
      fill.addColorStop(0, "rgba(255, 238, 224, 0.85)");
      fill.addColorStop(1, "rgba(255, 238, 224, 0)");
      ctx.fillStyle = fill;
      ctx.fillRect(300, 20, 200, 180);

      // Darker lower band gives the lens glass depth.
      const lower = ctx.createLinearGradient(0, 176, 0, 256);
      lower.addColorStop(0, "rgba(96, 48, 60, 0)");
      lower.addColorStop(1, "rgba(96, 48, 60, 0.48)");
      ctx.fillStyle = lower;
      ctx.fillRect(0, 176, 512, 80);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ---------- Renderer, scene, environment, lights ---------- */

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envSource = makeEnvSource();
  const envTarget = pmrem.fromEquirectangular(envSource);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.52;
  envSource.dispose();
  pmrem.dispose();

  const maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  const glowTex = regTex(makeGlowTexture());
  const blobTex = regTex(makeBlobTexture());
  const tableTex = regTex(makeTableTexture());
  tableTex.anisotropy = maxAnisotropy;

  const hemi = new THREE.HemisphereLight(0xfff4e8, 0xd7a696, 0.62);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xfff1de, 1.7);
  keyLight.position.set(-2.6, 4.6, 3.3);
  keyLight.target.position.set(0, 0.15, 0.55);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -3.2;
  keyLight.shadow.camera.right = 3.2;
  keyLight.shadow.camera.top = 3.2;
  keyLight.shadow.camera.bottom = -3.2;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.bias = -0.0006;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);
  scene.add(keyLight.target);
  const fillLight = new THREE.DirectionalLight(0xffd9d6, 0.42);
  fillLight.position.set(3.2, 2.2, 2.4);
  scene.add(fillLight);
  const rimLight = new THREE.DirectionalLight(0xf2b3c2, 0.5);
  rimLight.position.set(-1.6, 2.8, -2.6);
  scene.add(rimLight);
  const flashLight = new THREE.PointLight(0xfff3da, 0, 7, 2);
  flashLight.position.set(0.3, 0.8, 0.55);
  scene.add(flashLight);

  // Warm studio sweep.
  const tableMat = regMat(
    new THREE.MeshStandardMaterial({
      map: tableTex,
      roughness: 0.94,
      metalness: 0,
    }),
  );
  const table = new THREE.Mesh(regGeo(new THREE.PlaneGeometry(26, 22)), tableMat);
  table.rotation.x = -Math.PI / 2;
  table.position.set(0, 0, 3);
  table.receiveShadow = true;
  scene.add(table);

  // Baked contact shadow under the camera.
  const cameraShadowMat = regMat(
    new THREE.MeshBasicMaterial({
      map: blobTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const cameraShadow = new THREE.Mesh(
    regGeo(new THREE.PlaneGeometry(1.95, 1.45)),
    cameraShadowMat,
  );
  cameraShadow.rotation.x = -Math.PI / 2;
  cameraShadow.position.set(0.02, 0.0025, 0.16);
  scene.add(cameraShadow);

  /* ---------- Camera model ---------- */

  const cameraRig = new THREE.Group();
  const cameraModel = new THREE.Group();
  cameraModel.rotation.y = -0.045;
  cameraRig.add(cameraModel);
  scene.add(cameraRig);

  const creamMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf6e8d8,
      roughness: 0.42,
      metalness: 0,
      clearcoat: 0.55,
      clearcoatRoughness: 0.32,
      sheen: 0.3,
      sheenColor: new THREE.Color(0xffe7dc),
      sheenRoughness: 0.6,
    }),
  );
  const creamDeepMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf0ddcb,
      roughness: 0.46,
      metalness: 0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.38,
    }),
  );
  const blushMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xeba6b2,
      roughness: 0.38,
      metalness: 0,
      clearcoat: 0.7,
      clearcoatRoughness: 0.26,
    }),
  );
  const plumMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x4d2a37,
      roughness: 0.32,
      metalness: 0.45,
      clearcoat: 0.5,
      clearcoatRoughness: 0.3,
    }),
  );
  const goldMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xd7b37e,
      roughness: 0.26,
      metalness: 0.85,
    }),
  );
  const darkMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0x24141d,
      roughness: 0.4,
      metalness: 0.2,
    }),
  );
  const coralMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe88696,
      roughness: 0.28,
      metalness: 0,
      clearcoat: 0.85,
      clearcoatRoughness: 0.18,
    }),
  );
  const glassMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x221622,
      roughness: 0.05,
      metalness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.2,
      iridescence: 0.35,
      iridescenceIOR: 1.3,
      specularIntensity: 1,
    }),
  );
  const flashMat = regMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff8ec,
      roughness: 0.16,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      emissive: new THREE.Color(0xfff0d0),
      emissiveIntensity: 0.12,
    }),
  );

  function addRounded(
    w: number,
    h: number,
    d: number,
    segments: number,
    radius: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = true,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      regGeo(new RoundedBoxGeometry(w, h, d, segments, radius)),
      mat,
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    cameraModel.add(mesh);
    return mesh;
  }

  function addCylinder(
    rTop: number,
    rBottom: number,
    height: number,
    segments: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = true,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(
      regGeo(new THREE.CylinderGeometry(rTop, rBottom, height, segments)),
      mat,
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    cameraModel.add(mesh);
    return mesh;
  }

  // Cream shell, deeper front lip and blush face plate.
  addRounded(1.06, 0.78, 0.36, 6, 0.13, creamMat, 0, 0.59, 0);
  addRounded(1.0, 0.26, 0.42, 5, 0.075, creamDeepMat, 0, 0.165, 0.045);
  addRounded(0.92, 0.54, 0.05, 4, 0.07, blushMat, 0, 0.665, 0.172);

  // Lens barrel with gold ring and reflective dome.
  addCylinder(0.178, 0.186, 0.09, 44, plumMat, -0.09, 0.64, 0.238);
  addCylinder(0.158, 0.168, 0.096, 44, goldMat, -0.09, 0.64, 0.244);
  addCylinder(0.14, 0.146, 0.1, 44, darkMat, -0.09, 0.64, 0.248);
  const lens = new THREE.Mesh(regGeo(new THREE.SphereGeometry(0.132, 36, 24)), glassMat);
  lens.scale.z = 0.42;
  lens.position.set(-0.09, 0.64, 0.25);
  cameraModel.add(lens);

  const makeSprite = (
    mat: THREE.SpriteMaterial,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
  ): THREE.Sprite => {
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(sx, sy, 1);
    cameraModel.add(sprite);
    return sprite;
  };

  const glintBigMat = regMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  const glintSmallMat = regMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfff2e6,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  makeSprite(glintBigMat, -0.136, 0.686, 0.322, 0.1, 0.1);
  makeSprite(glintSmallMat, -0.04, 0.6, 0.324, 0.036, 0.036);

  // Viewfinder (top-left).
  addRounded(0.19, 0.13, 0.03, 3, 0.03, goldMat, -0.34, 0.845, 0.195);
  addRounded(0.145, 0.085, 0.034, 3, 0.025, glassMat, -0.34, 0.845, 0.198, false);

  // Flash window (top-right) with a glow sprite.
  addRounded(0.25, 0.135, 0.03, 3, 0.035, goldMat, 0.3, 0.8, 0.195);
  addRounded(0.205, 0.095, 0.036, 3, 0.03, flashMat, 0.3, 0.8, 0.198, false);
  const flashGlowMat = regMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xfff2d8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  const flashGlow = makeSprite(flashGlowMat, 0.3, 0.8, 0.25, 0.32, 0.32);

  // Status light.
  const statusMat = regMat(
    new THREE.MeshBasicMaterial({ color: 0xf0c27f, toneMapped: false }),
  );
  const statusLight = new THREE.Mesh(
    regGeo(new THREE.SphereGeometry(0.023, 20, 14)),
    statusMat,
  );
  statusLight.position.set(0.425, 0.855, 0.203);
  cameraModel.add(statusLight);
  const statusGlowMat = regMat(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xf0c27f,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  makeSprite(statusGlowMat, 0.425, 0.855, 0.236, 0.09, 0.09);

  // Shutter button on its own group so it can physically depress.
  const shutterGroup = new THREE.Group();
  shutterGroup.position.set(0.3, 0.565, 0);
  cameraModel.add(shutterGroup);
  const shutterCollar = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.035, 32)),
    goldMat,
  );
  shutterCollar.rotation.x = Math.PI / 2;
  shutterCollar.position.set(0, 0, 0.208);
  shutterCollar.castShadow = true;
  shutterCollar.receiveShadow = true;
  shutterGroup.add(shutterCollar);
  const shutterButton = new THREE.Mesh(
    regGeo(new THREE.CylinderGeometry(0.082, 0.082, 0.08, 36)),
    coralMat,
  );
  shutterButton.rotation.x = Math.PI / 2;
  shutterButton.position.set(0, 0, 0.228);
  shutterButton.castShadow = true;
  shutterButton.receiveShadow = true;
  shutterGroup.add(shutterButton);
  const shutterMark = new THREE.Mesh(
    regGeo(new THREE.RingGeometry(0.024, 0.034, 28)),
    regMat(
      new THREE.MeshBasicMaterial({
        color: 0xfff4ea,
        transparent: true,
        opacity: 0.72,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  shutterMark.position.set(0, 0, 0.2705);
  shutterGroup.add(shutterMark);

  // Palette stripe left of the lens.
  const stripeColors = [0xd77f92, 0xe89a86, 0xe7c489, 0xa4bda0];
  stripeColors.forEach((color, i) => {
    const mat = regMat(
      new THREE.MeshStandardMaterial({ color, roughness: 0.48, metalness: 0 }),
    );
    addRounded(
      0.03,
      0.38,
      0.014,
      2,
      0.007,
      mat,
      -0.415 + i * 0.038,
      0.63,
      0.202,
      false,
    );
  });

  // Embossed wordmark under the lens.
  const brandCanvas = drawBrandMark();
  const brandTex = regTex(new THREE.CanvasTexture(brandCanvas));
  brandTex.colorSpace = THREE.SRGBColorSpace;
  brandTex.anisotropy = maxAnisotropy;
  const brandMat = regMat(
    new THREE.MeshBasicMaterial({
      map: brandTex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const brandMesh = new THREE.Mesh(
    regGeo(new THREE.PlaneGeometry(0.26, 0.052)),
    brandMat,
  );
  brandMesh.position.set(0, 0.423, 0.2);
  cameraModel.add(brandMesh);

  // Eject slot on the front lip.
  addRounded(0.86, 0.055, 0.02, 3, 0.022, darkMat, 0, SLOT_Y, 0.2485, false);

  /* ---------- Prints ---------- */

  const printBackGeo = regGeo(
    new RoundedBoxGeometry(PRINT_W, PRINT_H, 0.018, 3, 0.03),
  );
  const printBackMat = regMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbf5ea,
      roughness: 0.82,
      metalness: 0,
    }),
  );
  const printFaceGeo = regGeo(new THREE.PlaneGeometry(PRINT_W, PRINT_H, 12, 14));

  interface PrintObject {
    root: THREE.Group;
    inner: THREE.Group;
    face: THREE.Mesh;
    material: THREE.ShaderMaterial;
    hitMeshes: THREE.Object3D[];
  }

  const photos = (options.photos ?? ALBUM_PHOTOS).slice(0, PHOTO_COUNT);

  interface ImageState {
    img: HTMLImageElement;
    ready: boolean;
  }

  const printTextures: THREE.CanvasTexture[] = [];
  const printMats: THREE.ShaderMaterial[] = [];

  function buildPrintTexture(index: number): THREE.CanvasTexture {
    const state = imageStates[index];
    const faceCanvas = drawPrintFace(photos[index], state.img, state.ready);
    const tex = new THREE.CanvasTexture(faceCanvas);
    // The shader blends in display space, so keep the canvas values raw.
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    return tex;
  }

  const imageStates: ImageState[] = Array.from(
    { length: PHOTO_COUNT },
    (_, index) => {
      const photo = photos[index] ?? photos[0];
      const img = new Image();
      const state: ImageState = { img, ready: false };
      img.decoding = "async";
      img.crossOrigin = "anonymous";
      img.onload = () => {
        state.ready = true;
        refreshPrintTexture(index);
      };
      img.onerror = () => {
        state.ready = false;
      };
      img.src = photo.src;
      return state;
    },
  );

  for (let i = 0; i < PHOTO_COUNT; i++) {
    printTextures.push(buildPrintTexture(i));
  }

  function refreshPrintTexture(index: number): void {
    if (destroyed || index < 0 || index >= PHOTO_COUNT) return;
    const next = buildPrintTexture(index);
    const previous = printTextures[index];
    printTextures[index] = next;
    const material = printMats[index];
    if (material) material.uniforms.uMap.value = next;
    previous?.dispose();
    requestRender();
  }

  // Redraw captions once the script font arrives; fallbacks already look fine.
  if (typeof document !== "undefined" && document.fonts) {
    let fontsSettled = false;
    try {
      const loads = [
        document.fonts.load('700 46px "Dancing Script"'),
        document.fonts.load('400 30px "Dancing Script"'),
      ];
      Promise.all(loads.map((p) => p.catch(() => null)))
        .then(() => document.fonts.ready)
        .then(() => {
          if (destroyed || fontsSettled) return;
          fontsSettled = true;
          for (let i = 0; i < PHOTO_COUNT; i++) refreshPrintTexture(i);
        })
        .catch(() => undefined);
    } catch {
      // Older engines: keep the fallback font stack.
    }
  }

  const prints: PrintObject[] = Array.from({ length: PHOTO_COUNT }, (_, index) => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: printTextures[index] },
        uDevelop: { value: 0 },
      },
      vertexShader: PRINT_VERTEX,
      fragmentShader: PRINT_FRAGMENT,
    });
    printMats.push(material);

    const root = new THREE.Group();
    root.visible = false;
    const inner = new THREE.Group();
    inner.rotation.x = -Math.PI / 2;
    root.add(inner);

    const face = new THREE.Mesh(printFaceGeo, material);
    inner.add(face);

    const back = new THREE.Mesh(printBackGeo, printBackMat);
    back.position.z = -0.011;
    back.castShadow = true;
    back.receiveShadow = true;
    inner.add(back);

    scene.add(root);
    return { root, inner, face, material, hitMeshes: [face, back] };
  });

  const printBlobs = [0, 1, 2].map((index) => {
    const mat = regMat(
      new THREE.MeshBasicMaterial({
        map: blobTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const mesh = new THREE.Mesh(
      regGeo(new THREE.PlaneGeometry(PRINT_W + 0.36, PRINT_H + 0.32)),
      mat,
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, 0.002 + index * 0.0006, 0);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, mat };
  });

  function updateBlobPositions(): void {
    for (let i = 0; i < PHOTO_COUNT; i++) {
      const pose = activePoses[i];
      printBlobs[i].mesh.position.set(
        pose.x,
        0.002 + i * 0.0006,
        pose.z + 0.05,
      );
    }
  }

  /* ---------- Framing ---------- */

  const cameraFitPoints: THREE.Vector3[] = [];
  for (const x of [-0.56, 0.56]) {
    for (const y of [-0.01, 1.02]) {
      for (const z of [-0.23, 0.34]) {
        cameraFitPoints.push(new THREE.Vector3(x, y, z));
      }
    }
  }

  interface OverviewPose {
    target: THREE.Vector3;
    dist: number;
  }

  const VIEW_TAN_V = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const VIEW_DIR = new THREE.Vector3(
    Math.sin(AZIMUTH) * Math.cos(ELEV),
    Math.sin(ELEV),
    Math.cos(AZIMUTH) * Math.cos(ELEV),
  );
  const VIEW_FWD = VIEW_DIR.clone().negate();
  const VIEW_RIGHT = new THREE.Vector3().crossVectors(VIEW_FWD, UP).normalize();
  const VIEW_UP = new THREE.Vector3()
    .crossVectors(VIEW_RIGHT, VIEW_FWD)
    .normalize();
  const FIT_ORIGIN = new THREE.Vector3(0, 0.42, 0.62);

  let viewTanHFull = VIEW_TAN_V;
  let viewNdcX = 0;
  let viewNdcY = 0;
  let stageTanV = VIEW_TAN_V;
  let stageTanH = VIEW_TAN_V;

  /** Projects the reserved stage rect into full-view NDC terms for fitting. */
  function setStageProjection(
    fullW: number,
    fullH: number,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
  ): void {
    viewTanHFull = VIEW_TAN_V * (fullW / fullH);
    viewNdcX = ((sx + sw / 2) / fullW) * 2 - 1;
    viewNdcY = 1 - ((sy + sh / 2) / fullH) * 2;
    stageTanV = VIEW_TAN_V * (sh / fullH);
    stageTanH = VIEW_TAN_V * (sw / fullH);
  }

  /** Fits a point cloud inside the stage rect (canvas stays full-bleed). */
  function fitPose(
    points: THREE.Vector3[],
    fitX: number,
    fitY: number,
  ): OverviewPose {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const rel = new THREE.Vector3();
    for (const point of points) {
      rel.subVectors(point, FIT_ORIGIN);
      const x = rel.dot(VIEW_RIGHT);
      const y = rel.dot(VIEW_UP);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    let dist = 1.2;
    for (const point of points) {
      rel.subVectors(point, FIT_ORIGIN);
      const x = rel.dot(VIEW_RIGHT) - cx;
      const y = rel.dot(VIEW_UP) - cy;
      const z = rel.dot(VIEW_FWD);
      dist = Math.max(
        dist,
        Math.abs(x) / (stageTanH * fitX) - z,
        Math.abs(y) / (stageTanV * fitY) - z,
      );
    }

    // Shift the look target so the point-cloud centre sits at the stage centre
    // of the full-view NDC (the stage is below the top reserve).
    const shiftX = viewNdcX * dist * viewTanHFull;
    const shiftY = viewNdcY * dist * VIEW_TAN_V;
    const target = FIT_ORIGIN.clone()
      .addScaledVector(VIEW_RIGHT, cx - shiftX)
      .addScaledVector(VIEW_UP, cy - shiftY);
    return { target, dist };
  }

  function collectionFitPoints(): THREE.Vector3[] {
    const points = cameraFitPoints.slice();
    const corner = new THREE.Vector3();
    for (let i = 0; i < PHOTO_COUNT; i++) {
      const pos = restPos(i);
      const quat = restQuat(i);
      for (const lx of [-PRINT_W / 2, PRINT_W / 2]) {
        for (const lz of [-PRINT_H / 2, PRINT_H / 2]) {
          corner.set(lx, 0, lz).applyQuaternion(quat).add(pos);
          points.push(corner.clone());
        }
      }
    }
    return points;
  }

  let idlePose: OverviewPose = {
    target: new THREE.Vector3(0, 0.42, 0.62),
    dist: 6,
  };
  let collectionPose: OverviewPose = {
    target: new THREE.Vector3(0, 0.42, 0.62),
    dist: 6,
  };
  const frameBlend: Spring = { value: 0, vel: 0 };
  let frameTarget = 0;

  const tiltYaw: Spring = { value: 0, vel: 0 };
  const tiltPitch: Spring = { value: 0, vel: 0 };
  const recoil: Spring = { value: 0, vel: 0 };
  const shutterPress: Spring = { value: 0, vel: 0 };
  const agitationY: Spring = { value: 0, vel: 0 };
  const agitationRoll: Spring = { value: 0, vel: 0 };

  let tiltTargetYaw = 0;
  let tiltTargetPitch = 0;
  let flashValue = 0;

  const orbitDir = new THREE.Vector3();
  const blendedTarget = new THREE.Vector3();

  function applyCamera(): void {
    const blend = clamp01(frameBlend.value);
    blendedTarget.lerpVectors(idlePose.target, collectionPose.target, blend);
    const dist = idlePose.dist + (collectionPose.dist - idlePose.dist) * blend;
    const az = AZIMUTH + tiltYaw.value;
    const el = clamp(ELEV + tiltPitch.value, 0.34, 1.08);
    orbitDir.set(
      Math.sin(az) * Math.cos(el),
      Math.sin(el),
      Math.cos(az) * Math.cos(el),
    );
    camera.position.copy(blendedTarget).addScaledVector(orbitDir, dist);
    camera.up.set(0, 1, 0);
    camera.lookAt(blendedTarget);
    camera.updateMatrixWorld();

    cameraRig.position.z = recoil.value;
    cameraRig.position.y = -recoil.value * 0.14;
    cameraRig.rotation.x = recoil.value * 0.34;
    shutterGroup.position.z = -0.032 * clamp01(shutterPress.value);
  }

  const tmpMat4 = new THREE.Matrix4();
  const tmpUp = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpFwd = new THREE.Vector3();
  const tmpX = new THREE.Vector3();
  const tmpY = new THREE.Vector3();
  const tmpZ = new THREE.Vector3();

  function computeInspectPose(): { pos: THREE.Vector3; quat: THREE.Quaternion } {
    camera.updateMatrixWorld();
    camera.getWorldDirection(tmpFwd);
    tmpRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
    tmpUp.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize();
    const dist = Math.max(
      PRINT_H / (2 * stageTanV * 0.62),
      PRINT_W / (2 * stageTanH * 0.74),
    );
    const tanVFull = VIEW_TAN_V;
    const tanHFull = viewTanHFull;
    const pos = camera.position
      .clone()
      .addScaledVector(tmpFwd, dist)
      .addScaledVector(tmpRight, viewNdcX * dist * tanHFull)
      .addScaledVector(tmpUp, viewNdcY * dist * tanVFull);
    tmpX.copy(tmpRight);
    tmpY.copy(tmpFwd).negate();
    tmpZ.copy(tmpUp).negate();
    tmpMat4.makeBasis(tmpX, tmpY, tmpZ);
    const quat = new THREE.Quaternion().setFromRotationMatrix(tmpMat4);
    return { pos, quat };
  }

  /* ---------- Animation state ---------- */

  const taken: boolean[] = [false, false, false];
  const progress: number[] = [0, 0, 0];
  let developingIndex: number | null = null;
  let agitationIndex = -1;

  interface EjectState {
    index: number;
    start: number;
  }
  let eject: EjectState | null = null;

  interface InspectAnim {
    index: number;
    dir: "in" | "out";
    start: number;
    fromPos: THREE.Vector3;
    fromQuat: THREE.Quaternion;
    fromScale: number;
    toPos: THREE.Vector3;
    toQuat: THREE.Quaternion;
  }
  let inspectedIndex: number | null = null;
  let inspectAnim: InspectAnim | null = null;

  interface ReplayItem {
    index: number;
    fromPos: THREE.Vector3;
    fromQuat: THREE.Quaternion;
    fromScale: number;
  }
  let replayAnim: { start: number; items: ReplayItem[] } | null = null;

  const IDENTITY_QUAT = new THREE.Quaternion();
  const REPLAY_TARGET = new THREE.Vector3(0, SLOT_Y, -0.12);
  const START_POS = new THREE.Vector3(0, SLOT_Y, START_Z);
  const tmpQuat = new THREE.Quaternion();
  const tmpEuler = new THREE.Euler();
  const tmpVecA = new THREE.Vector3();
  const tmpVecB = new THREE.Vector3();

  function restPos(index: number): THREE.Vector3 {
    const pose = activePoses[index];
    const y =
      REST_Y + Math.sin(PRINT_TILT) * (PRINT_H / 2) + index * LAYER_STEP;
    return new THREE.Vector3(pose.x, y, pose.z);
  }
  function restQuat(index: number): THREE.Quaternion {
    const pose = activePoses[index];
    return new THREE.Quaternion()
      .setFromAxisAngle(UP, pose.yaw)
      .multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, PRINT_TILT));
  }

  function setRestPose(index: number): void {
    const root = prints[index].root;
    root.position.copy(restPos(index));
    root.quaternion.copy(restQuat(index));
    root.scale.setScalar(1);
  }

  function setStartPose(index: number): void {
    const root = prints[index].root;
    root.position.copy(START_POS);
    root.quaternion.identity();
    root.scale.setScalar(1);
  }

  function applyEjectPose(state: EjectState, now: number): boolean {
    const t = clamp01((now - state.start) / EJECT_MS);
    const k = easeOutCubic(t);
    const end = restPos(state.index);
    tmpVecA.copy(START_POS).lerp(
      tmpVecB.set(end.x * 0.35, 0.46, (START_POS.z + end.z) * 0.5 + 0.08),
      k,
    );
    tmpVecB.lerp(end, k);
    tmpVecA.lerp(tmpVecB, k);
    tmpVecA.y += Math.sin(Math.PI * t) * 0.05;
    const root = prints[state.index].root;
    root.position.copy(tmpVecA);
    root.quaternion.slerpQuaternions(
      IDENTITY_QUAT,
      restQuat(state.index),
      smoothstep01(t),
    );
    root.scale.setScalar(1);
    return t >= 1;
  }

  function applyInspectSteady(index: number): void {
    const pose = computeInspectPose();
    const root = prints[index].root;
    root.position.copy(pose.pos);
    root.quaternion.copy(pose.quat);
    root.scale.setScalar(1);
  }

  function applyInspectAnim(anim: InspectAnim, now: number): boolean {
    const t = clamp01((now - anim.start) / INSPECT_MS);
    const e = easeInOutCubic(t);
    const root = prints[anim.index].root;
    root.position.lerpVectors(anim.fromPos, anim.toPos, e);
    root.quaternion.slerpQuaternions(anim.fromQuat, anim.toQuat, e);
    root.scale.setScalar(1);
    if (t >= 1) {
      root.position.copy(anim.toPos);
      root.quaternion.copy(anim.toQuat);
      return true;
    }
    return false;
  }

  const statusColor = new THREE.Color(0xf0c27f);
  const pulseA = new THREE.Color(0xf2b06c);
  const pulseB = new THREE.Color(0xe88393);
  const statusFlash = new THREE.Color(0xfff7e6);
  const statusReady = new THREE.Color(0x9cc29a);

  function updateStatusLight(now: number): void {
    if (flashValue > 0.2) {
      statusColor.copy(statusFlash);
      statusGlowMat.opacity = 0.55;
    } else if (developingIndex !== null) {
      const k = 0.5 + 0.5 * Math.sin(now * 0.009);
      statusColor.lerpColors(pulseA, pulseB, k);
      statusGlowMat.opacity = 0.4 + 0.18 * k;
    } else if (taken.some(Boolean)) {
      statusColor.copy(statusReady);
      statusGlowMat.opacity = 0.5;
    } else {
      statusColor.setHex(0xf0c27f);
      statusGlowMat.opacity = 0.5;
    }
    statusMat.color.copy(statusColor);
    statusGlowMat.color.copy(statusColor);
  }

  /* ---------- Render loop ---------- */

  let raf = 0;
  let lastFrame = 0;
  let shadowDirty = true;

  function requestRender(): void {
    if (destroyed) return;
    if (raf) return;
    if (typeof document !== "undefined" && document.hidden) return;
    raf = requestAnimationFrame(frame);
  }

  function frame(now: number): void {
    raf = 0;
    if (destroyed) return;
    if (!lastFrame) lastFrame = now;
    const dt = clamp((now - lastFrame) / 1000, 0, 0.05);
    lastFrame = now;
    let active = false;
    let cameraModelMoving = false;

    // Springs.
    if (stepSpring(tiltYaw, tiltTargetYaw, 110, 18, dt)) active = true;
    if (stepSpring(tiltPitch, tiltTargetPitch, 110, 18, dt)) active = true;
    if (stepSpring(frameBlend, frameTarget, 55, 15, dt)) active = true;
    const recoilMoving = stepSpring(recoil, 0, 170, 15, dt);
    if (recoilMoving) {
      active = true;
      cameraModelMoving = true;
    }
    const shutterMoving = stepSpring(shutterPress, 0, 300, 26, dt);
    if (shutterMoving) {
      active = true;
      cameraModelMoving = true;
    }
    const agY = stepSpring(agitationY, 0, 200, 16, dt);
    const agR = stepSpring(agitationRoll, 0, 200, 16, dt);
    if (agY || agR) {
      active = true;
      cameraModelMoving = true;
    }

    // Flash decay.
    if (flashValue > 0) {
      flashValue = Math.max(0, flashValue - dt * 4.2);
      flashLight.intensity = flashValue * 26;
      flashMat.emissiveIntensity = 0.12 + flashValue * 7.5;
      flashGlowMat.opacity = flashValue * 0.85;
      flashGlow.scale.setScalar(0.32 + flashValue * 0.72);
      cameraModelMoving = true;
      if (flashValue > 0.001) active = true;
    } else if (flashLight.intensity !== 0) {
      flashLight.intensity = 0;
      flashMat.emissiveIntensity = 0.12;
      flashGlowMat.opacity = 0;
      flashGlow.scale.setScalar(0.32);
      cameraModelMoving = true;
    }

    applyCamera();

    if (replayAnim) {
      const elapsed = now - replayAnim.start;
      let allDone = true;
      for (const item of replayAnim.items) {
        const local = clamp01((elapsed - item.index * 55) / (REPLAY_MS * 0.78));
        if (local < 1) allDone = false;
        const e = easeInCubic(local);
        const root = prints[item.index].root;
        root.visible = local < 1;
        root.position.lerpVectors(item.fromPos, REPLAY_TARGET, e);
        root.quaternion.slerpQuaternions(item.fromQuat, IDENTITY_QUAT, e);
        root.scale.setScalar(Math.max(0.001, item.fromScale * (1 - e)));
      }
      if (allDone) {
        for (const item of replayAnim.items) {
          prints[item.index].root.visible = false;
        }
        replayAnim = null;
      }
      active = true;
      cameraModelMoving = true;
    } else {
      if (eject) {
        const done = applyEjectPose(eject, now);
        if (done) eject = null;
        active = true;
        cameraModelMoving = true;
      }
      if (inspectAnim) {
        const done = applyInspectAnim(inspectAnim, now);
        if (done) {
          if (inspectAnim.dir === "in") {
            inspectedIndex = inspectAnim.index;
          }
          inspectAnim = null;
        }
        active = true;
        cameraModelMoving = true;
      }
      if (inspectedIndex !== null && !inspectAnim) applyInspectSteady(inspectedIndex);
      for (let i = 0; i < PHOTO_COUNT; i++) {
        if (eject && eject.index === i) continue;
        if (inspectAnim && inspectAnim.index === i) continue;
        const root = prints[i].root;
        if (!taken[i]) {
          root.visible = false;
          continue;
        }
        root.visible = true;
        if (inspectedIndex === i) continue;
        root.position.copy(restPos(i));
        root.quaternion.copy(restQuat(i));
        root.scale.setScalar(1);
        if (i === agitationIndex) {
          root.position.y += agitationY.value;
          if (Math.abs(agitationRoll.value) > 0.0001) {
            tmpQuat.setFromEuler(tmpEuler.set(0, 0, agitationRoll.value));
            root.quaternion.multiply(tmpQuat);
          }
        }
      }
    }

    // Contact shadows follow print state.
    for (let i = 0; i < PHOTO_COUNT; i++) {
      let opacity = 0;
      if (!replayAnim && taken[i]) {
        if (inspectedIndex === i) opacity = 0;
        else if (inspectAnim && inspectAnim.index === i) {
          opacity = inspectAnim.dir === "out" ? 0.2 : 0;
        } else if (eject && eject.index === i) {
          const t = clamp01((now - eject.start) / EJECT_MS);
          opacity = smoothstep01((t - 0.5) / 0.5) * 0.92;
        } else {
          opacity = 0.92;
        }
      }
      const blob = printBlobs[i];
      blob.mat.opacity = opacity;
      blob.mesh.visible = opacity > 0.002;
    }

    updateStatusLight(now);
    camera.updateMatrixWorld();

    if (shadowDirty || cameraModelMoving) {
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
    }
    renderer.render(scene, camera);

    if (active && !destroyed && !document.hidden) {
      raf = requestAnimationFrame(frame);
    } else {
      raf = 0;
    }
  }

  /* ---------- Pointer interaction ---------- */

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hoverCursor = "";

  function setCursor(cursor: string): void {
    if (hoverCursor === cursor) return;
    hoverCursor = cursor;
    stageEl.style.cursor = cursor;
  }

  function hitPrint(clientX: number, clientY: number): number | null {
    const rect = host.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    let bestIndex: number | null = null;
    let bestDistance = Infinity;
    for (let i = 0; i < PHOTO_COUNT; i++) {
      if (!taken[i] || !prints[i].root.visible) continue;
      if (eject && eject.index === i) continue;
      if (inspectAnim && inspectAnim.index === i) continue;
      const hits = raycaster.intersectObjects(prints[i].hitMeshes, false);
      if (hits.length && hits[0].distance < bestDistance) {
        bestDistance = hits[0].distance;
        bestIndex = i;
      }
    }
    return bestIndex;
  }

  interface DragState {
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    startTime: number;
    moved: boolean;
    lastDir: number;
    lastReversal: number;
  }
  let drag: DragState | null = null;

  function releaseCapture(pointerId: number): void {
    try {
      if (stageEl.hasPointerCapture(pointerId)) {
        stageEl.releasePointerCapture(pointerId);
      }
    } catch {
      // Synthetic pointers may not support capture.
    }
  }

  function onPointerDown(event: PointerEvent): void {
    if (destroyed) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (drag) return;
    event.preventDefault();
    try {
      stageEl.setPointerCapture(event.pointerId);
    } catch {
      // Ignore capture failures; drag still works while the pointer stays over.
    }
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      startTime: performance.now(),
      moved: false,
      lastDir: 0,
      lastReversal: 0,
    };
    setCursor("grabbing");
  }

  function onPointerMove(event: PointerEvent): void {
    if (destroyed) return;
    if (!drag) {
      // Hover affordance only; taps and buttons work without it.
      if (event.pointerType === "mouse") {
        const hit = hitPrint(event.clientX, event.clientY);
        setCursor(hit !== null ? "pointer" : "");
      }
      return;
    }
    if (event.pointerId !== drag.pointerId) return;
    event.preventDefault();

    const rect = stageEl.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const height = Math.max(1, rect.height);
    const dx = event.clientX - drag.lastX;
    const dy = event.clientY - drag.lastY;
    const totalX = event.clientX - drag.startX;
    const totalY = event.clientY - drag.startY;

    if (Math.hypot(totalX, totalY) > TAP_MOVE_PX) drag.moved = true;

    if (drag.moved) {
      tiltTargetYaw = clamp(totalX / (width * 0.78), -1, 1) * 0.13;
      tiltTargetPitch = clamp(totalY / (height * 0.95), -1, 1) * -0.06;

      if (developingIndex !== null) {
        const distance = Math.hypot(dx, dy);
        let delta = distance * 0.00075;
        const now = performance.now();
        if (Math.abs(dx) > 4) {
          const dir = Math.sign(dx);
          if (drag.lastDir !== 0 && dir !== drag.lastDir && now - drag.lastReversal < 230) {
            delta += 0.045;
          }
          if (dir !== drag.lastDir) {
            drag.lastDir = dir;
            drag.lastReversal = now;
          }
        }
        if (delta > 0) {
          callbacks.onAgitate(Math.min(0.09, delta));
        }
      }
      requestRender();
    }

    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
  }

  function finishDrag(event: PointerEvent, allowTap: boolean): void {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const current = drag;
    drag = null;
    releaseCapture(event.pointerId);
    tiltTargetYaw = 0;
    tiltTargetPitch = 0;
    setCursor("");
    if (allowTap && !current.moved) {
      const elapsed = performance.now() - current.startTime;
      if (elapsed < 700) {
        callbacks.onTap(hitPrint(event.clientX, event.clientY));
      }
    }
    requestRender();
  }

  function onPointerUp(event: PointerEvent): void {
    if (destroyed) return;
    finishDrag(event, true);
  }

  function onPointerCancel(event: PointerEvent): void {
    if (destroyed) return;
    finishDrag(event, false);
  }

  function onLostPointerCapture(event: PointerEvent): void {
    if (destroyed) return;
    finishDrag(event, false);
  }

  function onPointerLeave(): void {
    if (destroyed || drag) return;
    setCursor("");
  }

  function onContextLost(event: Event): void {
    event.preventDefault();
    if (destroyed) return;
    destroyed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    callbacks.onContextLost();
  }

  /* ---------- Resize & lifecycle ---------- */

  function resize(): void {
    if (destroyed) return;
    const hostRect = host.getBoundingClientRect();
    const stageRect = stageEl.getBoundingClientRect();
    const fullW = Math.round(hostRect.width);
    const fullH = Math.round(hostRect.height);
    const sw = Math.round(stageRect.width);
    const sh = Math.round(stageRect.height);
    if (fullW < 2 || fullH < 2 || sw < 2 || sh < 2) return;
    const sx = Math.round(stageRect.left - hostRect.left);
    const sy = Math.round(stageRect.top - hostRect.top);
    const dprCap = coarse ? 1.75 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(fullW, fullH, false);
    camera.aspect = fullW / fullH;
    camera.updateProjectionMatrix();
    activePoses = sw / sh >= 1 ? LAYOUT_WIDE : LAYOUT_PORTRAIT;
    updateBlobPositions();
    setStageProjection(fullW, fullH, sx, sy, sw, sh);
    idlePose = fitPose(cameraFitPoints, 0.75, 0.84);
    collectionPose = fitPose(collectionFitPoints(), 0.9, 0.86);
    applyCamera();
    if (inspectedIndex !== null && !inspectAnim) applyInspectSteady(inspectedIndex);
    shadowDirty = true;
    requestRender();
  }

  function onVisibilityChange(): void {
    if (destroyed) return;
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else {
      lastFrame = 0;
      requestRender();
    }
  }

  const resizeObserver =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => resize())
      : null;
  resizeObserver?.observe(host);
  resizeObserver?.observe(stageEl);

  stageEl.style.touchAction = "none";
  stageEl.addEventListener("pointerdown", onPointerDown);
  stageEl.addEventListener("pointermove", onPointerMove);
  stageEl.addEventListener("pointerup", onPointerUp);
  stageEl.addEventListener("pointercancel", onPointerCancel);
  stageEl.addEventListener("lostpointercapture", onLostPointerCapture);
  stageEl.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("webglcontextlost", onContextLost, false);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", onVisibilityChange);

  resize();
  setRestPose(0);

  /* ---------- Public handle ---------- */

  function takePhoto(index: number): void {
    if (destroyed || index < 0 || index >= PHOTO_COUNT) return;
    // Shutter only fires from rest; clear any inspection first.
    inspectedIndex = null;
    inspectAnim = null;
    eject = null;
    if (replayAnim) {
      for (const item of replayAnim.items) {
        prints[item.index].root.visible = false;
        prints[item.index].root.scale.setScalar(1);
      }
      replayAnim = null;
    }

    const print = prints[index];
    taken[index] = true;
    progress[index] = 0;
    print.material.uniforms.uDevelop.value = 0;
    print.root.visible = true;
    agitationIndex = index;
    developingIndex = index;

    // First shot eases the view from camera hero framing out to the collection.
    if (index === 0) {
      frameTarget = 1;
      if (reduce) {
        frameBlend.value = 1;
        frameBlend.vel = 0;
      }
    }

    const now = performance.now();
    if (reduce) {
      setRestPose(index);
      agitationY.value = 0;
      agitationY.vel = 0;
      agitationRoll.value = 0;
      agitationRoll.vel = 0;
      flashValue = 0;
      flashLight.intensity = 0;
      flashMat.emissiveIntensity = 0.12;
      flashGlowMat.opacity = 0;
      flashGlow.scale.setScalar(0.32);
      shutterPress.value = 0;
      shutterPress.vel = 0;
      recoil.value = 0;
      recoil.vel = 0;
      shadowDirty = true;
    } else {
      setStartPose(index);
      eject = { index, start: now };
      shutterPress.value = 1;
      shutterPress.vel = 0;
      recoil.vel -= 1.45;
      flashValue = 1;
      flashLight.intensity = 26;
      shadowDirty = true;
    }
    updateStatusLight(now);
    requestRender();
  }

  function setDevelop(index: number, value: number): void {
    if (destroyed || index < 0 || index >= PHOTO_COUNT) return;
    const p = clamp01(value);
    progress[index] = p;
    taken[index] = true;
    prints[index].root.visible = true;
    prints[index].material.uniforms.uDevelop.value = p;
    if (p < 1) developingIndex = index;
    else if (developingIndex === index) developingIndex = null;
    agitationIndex = index;
    updateStatusLight(performance.now());
    requestRender();
  }

  function pulseAgitate(index: number): void {
    if (destroyed || index < 0 || index >= PHOTO_COUNT) return;
    agitationIndex = index;
    agitationY.vel = clamp(agitationY.vel + 0.4, -0.9, 0.9);
    agitationRoll.vel = clamp(agitationRoll.vel + 0.24, -0.8, 0.8);
    shadowDirty = true;
    requestRender();
  }

  function setInspect(index: number | null): void {
    if (destroyed) return;
    const now = performance.now();
    if (index === null) {
      if (inspectedIndex === null && !(inspectAnim && inspectAnim.dir === "in")) {
        return;
      }
      const current = inspectedIndex ?? inspectAnim?.index ?? null;
      if (current === null) return;
      const rest = {
        pos: restPos(current),
        quat: restQuat(current),
      };
      if (reduce) {
        inspectedIndex = null;
        inspectAnim = null;
        const root = prints[current].root;
        root.position.copy(rest.pos);
        root.quaternion.copy(rest.quat);
        root.scale.setScalar(1);
        shadowDirty = true;
        requestRender();
        return;
      }
      const root = prints[current].root;
      inspectedIndex = null;
      inspectAnim = {
        index: current,
        dir: "out",
        start: now,
        fromPos: root.position.clone(),
        fromQuat: root.quaternion.clone(),
        fromScale: root.scale.x,
        toPos: rest.pos,
        toQuat: rest.quat,
      };
      requestRender();
      return;
    }
    if (index < 0 || index >= PHOTO_COUNT || !taken[index]) return;
    if (inspectedIndex === index && !inspectAnim) return;
    if (inspectAnim && inspectAnim.dir === "in" && inspectAnim.index === index) {
      return;
    }
    const root = prints[index].root;
    if (reduce) {
      inspectedIndex = index;
      inspectAnim = null;
      applyInspectSteady(index);
      shadowDirty = true;
      requestRender();
      return;
    }
    const dest = computeInspectPose();
    inspectedIndex = null;
    inspectAnim = {
      index,
      dir: "in",
      start: now,
      fromPos: root.position.clone(),
      fromQuat: root.quaternion.clone(),
      fromScale: root.scale.x,
      toPos: dest.pos,
      toQuat: dest.quat,
    };
    requestRender();
  }

  function replay(): void {
    if (destroyed) return;
    const now = performance.now();
    eject = null;
    inspectAnim = null;
    inspectedIndex = null;
    tiltTargetYaw = 0;
    tiltTargetPitch = 0;
    tiltYaw.value = 0;
    tiltYaw.vel = 0;
    tiltPitch.value = 0;
    tiltPitch.vel = 0;
    recoil.value = 0;
    recoil.vel = 0;
    shutterPress.value = 0;
    shutterPress.vel = 0;
    agitationY.value = 0;
    agitationY.vel = 0;
    agitationRoll.value = 0;
    agitationRoll.vel = 0;
    flashValue = 0;
    flashLight.intensity = 0;
    flashMat.emissiveIntensity = 0.12;
    flashGlowMat.opacity = 0;
    flashGlow.scale.setScalar(0.32);
    developingIndex = null;
    agitationIndex = -1;
    frameTarget = 0;
    if (reduce) {
      frameBlend.value = 0;
      frameBlend.vel = 0;
    }

    const items: ReplayItem[] = [];
    for (let i = 0; i < PHOTO_COUNT; i++) {
      progress[i] = 0;
      printMats[i].uniforms.uDevelop.value = 0;
      if (!taken[i]) continue;
      const root = prints[i].root;
      if (!reduce) {
        items.push({
          index: i,
          fromPos: root.position.clone(),
          fromQuat: root.quaternion.clone(),
          fromScale: root.scale.x,
        });
      }
      taken[i] = false;
    }

    if (reduce || items.length === 0) {
      replayAnim = null;
      for (let i = 0; i < PHOTO_COUNT; i++) {
        prints[i].root.visible = false;
        printBlobs[i].mesh.visible = false;
        printBlobs[i].mat.opacity = 0;
      }
    } else {
      replayAnim = { start: now, items };
      for (const item of items) {
        prints[item.index].root.visible = true;
      }
    }
    updateStatusLight(now);
    shadowDirty = true;
    requestRender();
  }

  function showCompleted(): void {
    if (destroyed) return;
    const now = performance.now();
    eject = null;
    inspectAnim = null;
    inspectedIndex = null;
    replayAnim = null;
    developingIndex = null;
    agitationIndex = -1;
    for (let i = 0; i < PHOTO_COUNT; i += 1) {
      taken[i] = true;
      progress[i] = 1;
      printMats[i].uniforms.uDevelop.value = 1;
      prints[i].root.visible = true;
      prints[i].root.scale.setScalar(1);
      setRestPose(i);
    }
    frameTarget = 1;
    frameBlend.value = 1;
    frameBlend.vel = 0;
    flashValue = 0;
    flashLight.intensity = 0;
    flashMat.emissiveIntensity = 0.12;
    flashGlowMat.opacity = 0;
    flashGlow.scale.setScalar(0.32);
    shadowDirty = true;
    updateBlobPositions();
    updateStatusLight(now);
    requestRender();
  }

  function setReducedMotion(value: boolean): void {
    if (destroyed) return;
    reduce = value;
    if (value && frameBlend.value !== frameTarget) {
      frameBlend.value = frameTarget;
      frameBlend.vel = 0;
      requestRender();
    }
  }

  function dispose(): void {
    if (cleaned) return;
    cleaned = true;
    destroyed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    resizeObserver?.disconnect();
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    stageEl.removeEventListener("pointerdown", onPointerDown);
    stageEl.removeEventListener("pointermove", onPointerMove);
    stageEl.removeEventListener("pointerup", onPointerUp);
    stageEl.removeEventListener("pointercancel", onPointerCancel);
    stageEl.removeEventListener("lostpointercapture", onLostPointerCapture);
    stageEl.removeEventListener("pointerleave", onPointerLeave);
    stageEl.style.cursor = "";
    canvas.removeEventListener("webglcontextlost", onContextLost, false);

    for (const state of imageStates) {
      state.img.onload = null;
      state.img.onerror = null;
    }
    for (const texture of printTextures) texture.dispose();
    for (const texture of textures) texture.dispose();
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    envTarget.dispose();
    scene.environment = null;

    renderer.dispose();
    try {
      renderer.forceContextLoss();
    } catch {
      // Ignore context loss failures on teardown.
    }
    if (canvas.parentElement === host) host.removeChild(canvas);
  }

  return {
    takePhoto,
    showCompleted,
    setDevelop,
    pulseAgitate,
    setInspect,
    replay,
    setReducedMotion,
    dispose,
  };
}
