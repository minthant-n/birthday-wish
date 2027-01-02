import * as THREE from "three";
import {
  SAMPLE_ALBUM_CONTENT,
  drawClosingTexture,
  drawCoverTexture,
  drawEndpaperTexture,
  drawPhotoTexture,
} from "./album-textures";
import type { AlbumContent } from "../types";

export type AlbumCornerDir = "next" | "prev";

export interface AlbumCorner {
  x: number;
  y: number;
  dir: AlbumCornerDir;
}

export interface AlbumCallbacks {
  onStageChange: (stage: number, maxStage: number) => void;
  onCornerChange: (corner: AlbumCorner | null) => void;
  onFailure: () => void;
}

export interface AlbumHandle {
  next: () => void;
  prev: () => void;
  replay: () => void;
  /** Jump directly to a resting stage (used when returning to a finished album). */
  snapTo: (stage: number) => void;
  destroy: () => void;
}

type DragKind = "cover-open" | "leaf-forward" | "leaf-backward";
type CornerKind = { kind: DragKind; dir: AlbumCornerDir; x: number; y: number };

/** Page size in scene units (portrait ~3:4). */
const W = 2.2;
const H = 3.0;
const COVER_THICKNESS = 0.028;
const COVER_PIVOT_Z = 0.014;
const LEAF_REST_RIGHT_Z = 0.006;
const LEAF_REST_LEFT_Z = 0.022;
const NARROW_LEAF_REST_Z = 0.008;
const NARROW_STATIC_Z = 0.002;

const CLOTH_DARK = 0x985a68;
const BOARD_ROSE = 0x8f5360;
const PAGE_EDGE = 0xf0e2ce;
const GOLD_HEX = "#c5a16a";

const PAGE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PAGE_FRAGMENT = /* glsl */ `
  uniform sampler2D uFront;
  uniform sampler2D uBack;
  uniform float uSweepPos;
  uniform float uSweepAmt;
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vec2 uv = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);
    vec3 base = gl_FrontFacing ? texture2D(uFront, uv).rgb : texture2D(uBack, uv).rgb;
    vec3 n = normalize(vNormal);
    if (!gl_FrontFacing) n = -n;
    vec3 l = normalize(vec3(-0.38, 0.52, 0.76));
    float diff = max(dot(n, l), 0.0);
    float sweepDelta = (vUv.x - uSweepPos) / 0.17;
    float band = exp(-sweepDelta * sweepDelta);
    vec3 col = base * (0.8 + 0.24 * diff);
    col *= 1.0 - band * uSweepAmt;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function smoothstep01(value: number): number {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function makeShadowTexture(strongAt: "left" | "right"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const horizontal =
      strongAt === "left"
        ? ctx.createLinearGradient(0, 0, 256, 0)
        : ctx.createLinearGradient(256, 0, 0, 0);
    horizontal.addColorStop(0, "rgba(58, 24, 32, 0.62)");
    horizontal.addColorStop(0.35, "rgba(58, 24, 32, 0.34)");
    horizontal.addColorStop(0.75, "rgba(58, 24, 32, 0.08)");
    horizontal.addColorStop(1, "rgba(58, 24, 32, 0)");
    ctx.fillStyle = horizontal;
    ctx.fillRect(0, 0, 256, 256);

    const vertical = ctx.createLinearGradient(0, 0, 0, 256);
    vertical.addColorStop(0, "rgba(0, 0, 0, 0)");
    vertical.addColorStop(0.12, "rgba(0, 0, 0, 0.55)");
    vertical.addColorStop(0.3, "rgba(0, 0, 0, 1)");
    vertical.addColorStop(0.78, "rgba(0, 0, 0, 1)");
    vertical.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = vertical;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

function makeBookShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    ctx.save();
    ctx.translate(256, 256);
    ctx.scale(1, 0.82);
    const gradient = ctx.createRadialGradient(0, 0, 30, 0, 0, 250);
    gradient.addColorStop(0, "rgba(64, 26, 35, 0.52)");
    gradient.addColorStop(0.55, "rgba(64, 26, 35, 0.36)");
    gradient.addColorStop(0.82, "rgba(64, 26, 35, 0.12)");
    gradient.addColorStop(1, "rgba(64, 26, 35, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, 250, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

function makeLeafGeometry(segU = 26, segV = 8): THREE.BufferGeometry {
  const positions = new Float32Array((segU + 1) * (segV + 1) * 3);
  const uvs = new Float32Array((segU + 1) * (segV + 1) * 2);
  const indices: number[] = [];
  for (let j = 0; j <= segV; j++) {
    const v = j / segV;
    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const idx = j * (segU + 1) + i;
      positions[idx * 3] = u * W;
      positions[idx * 3 + 1] = -H / 2 + v * H;
      positions[idx * 3 + 2] = 0;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * (segU + 1) + i;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const LEAF_SEG_U = 26;
const LEAF_SEG_V = 8;

function updateLeafGeometry(
  geometry: THREE.BufferGeometry,
  progress: number,
  cornerLift: number,
): void {
  const p = clamp01(progress);
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  const arc = Math.sin(Math.PI * p);
  const base = -Math.PI * p;
  const rowSize = LEAF_SEG_U + 1;

  for (let j = 0; j <= LEAF_SEG_V; j++) {
    const v = j / LEAF_SEG_V;
    const y = -H / 2 + v * H;
    const bottom = 1 - v;
    const weight = 0.48 + 0.52 * bottom;

    const angleAt = (u: number): number => {
      const bend = arc * 0.95 * (1 - u) * weight;
      const corner =
        arc * cornerLift * 0.82 * Math.pow(u, 2) * Math.pow(bottom, 1.5);
      return base - bend - corner;
    };

    let x = 0;
    let z = 0;
    let prevAngle = angleAt(0);
    const rowBase = j * rowSize;
    pos.setXYZ(rowBase, 0, y, 0);

    for (let i = 1; i <= LEAF_SEG_U; i++) {
      const u = i / LEAF_SEG_U;
      const angle = angleAt(u);
      const mid = (prevAngle + angle) * 0.5;
      const step = W / LEAF_SEG_U;
      x += Math.cos(mid) * step;
      z += -Math.sin(mid) * step;
      pos.setXYZ(rowBase + i, x, y, z);
      prevAngle = angle;
    }
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
}

export function createAlbumScene(
  container: HTMLElement,
  wide: boolean,
  reducedMotion: boolean,
  callbacks: AlbumCallbacks,
  content: AlbumContent = SAMPLE_ALBUM_CONTENT,
): AlbumHandle | null {
  // Probe before constructing WebGLRenderer so Three does not log a console
  // error on devices without WebGL.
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

  const maxStage = wide ? 2 : 4;
  let destroyed = false;
  let reduce = reducedMotion;
  let stage = 0;
  let coverP = 0;
  let leafP = 0;
  let busy = false;
  let coverTransition = false;
  let raf = 0;
  let rebuildTimer: number | null = null;
  let tween: {
    start: number;
    duration: number;
    from: number;
    to: number;
    ease: (t: number) => number;
    apply: (value: number) => void;
    onDone: () => void;
  } | null = null;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const standaloneTextures: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    materials.push(mat);
    return mat;
  };

  // Renderer
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.touchAction = "none";
  renderer.domElement.style.outline = "none";
  container.appendChild(renderer.domElement);

  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 40);
  let vw = 1;
  let vh = 1;

  // Images load locally; textures are redrawn once each image / font arrives.
  const slidePhotos = content.photos.slice(0, 3);
  const imageStates = slidePhotos.map((photo) => {
    const img = new Image();
    const state = { img, ready: false };
    img.decoding = "async";
    img.crossOrigin = "anonymous";
    img.onload = () => {
      state.ready = true;
      scheduleRebuild();
    };
    img.onerror = () => {
      state.ready = false;
    };
    img.src = photo.src;
    return state;
  });

  interface TexSet {
    cover: THREE.CanvasTexture;
    endpaper: THREE.CanvasTexture;
    photo: [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture];
    closing: THREE.CanvasTexture;
  }

  let textures: TexSet | null = null;
  let leafFrontIdx = wide ? 1 : 0;
  let leafBackIdx = wide ? 2 : 1;
  let staticIdx = 0;

  const makeTex = (canvas: HTMLCanvasElement): THREE.CanvasTexture => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = maxAnisotropy;
    texture.colorSpace = THREE.NoColorSpace;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  };

  const buildTextures = (): TexSet => ({
    cover: makeTex(drawCoverTexture(content)),
    endpaper: makeTex(drawEndpaperTexture("right")),
    photo: [
      makeTex(
        drawPhotoTexture(
          0,
          wide ? "right" : "left",
          imageStates[0]?.ready ? imageStates[0].img : null,
          content,
        ),
      ),
      makeTex(
        drawPhotoTexture(
          1,
          "left",
          imageStates[1]?.ready ? imageStates[1].img : null,
          content,
        ),
      ),
      makeTex(
        drawPhotoTexture(
          2,
          wide ? "right" : "left",
          imageStates[2]?.ready ? imageStates[2].img : null,
          content,
        ),
      ),
    ],
    closing: makeTex(drawClosingTexture("left", content)),
  });

  const texFor = (idx: number, set: TexSet): THREE.Texture => {
    if (idx <= 0) return set.photo[0];
    if (idx === 1) return set.photo[1];
    if (idx === 2) return set.photo[2];
    return set.closing;
  };

  const disposeTexSet = (set: TexSet): void => {
    set.cover.dispose();
    set.endpaper.dispose();
    set.photo[0].dispose();
    set.photo[1].dispose();
    set.photo[2].dispose();
    set.closing.dispose();
  };

  textures = buildTextures();

  const makePageMaterial = (
    front: THREE.Texture,
    back: THREE.Texture,
    side: THREE.Side,
  ): THREE.ShaderMaterial =>
    trackMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uFront: { value: front },
          uBack: { value: back },
          uSweepPos: { value: 0.3 },
          uSweepAmt: { value: 0 },
        },
        vertexShader: PAGE_VERTEX,
        fragmentShader: PAGE_FRAGMENT,
        side,
      }),
    );

  const coverBackTexture = wide ? textures.photo[0] : textures.endpaper;
  const coverFrontMat = makePageMaterial(
    textures.cover,
    textures.cover,
    THREE.FrontSide,
  );
  const coverBackMat = makePageMaterial(
    coverBackTexture,
    coverBackTexture,
    THREE.FrontSide,
  );
  const leafMat = makePageMaterial(
    texFor(leafFrontIdx, textures),
    texFor(leafBackIdx, textures),
    THREE.DoubleSide,
  );
  const staticMat = makePageMaterial(
    wide ? textures.closing : texFor(staticIdx, textures),
    wide ? textures.closing : texFor(staticIdx, textures),
    THREE.DoubleSide,
  );

  const shadowRightTex = makeShadowTexture("left");
  const shadowLeftTex = makeShadowTexture("right");
  const bookShadowTex = makeBookShadowTexture();
  standaloneTextures.push(shadowRightTex, shadowLeftTex, bookShadowTex);
  const shadowRightMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowRightTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const shadowLeftMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowLeftTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      toneMapped: false,
    }),
  );

  // Book group and base
  const book = new THREE.Group();
  book.rotation.x = -0.045;
  scene.add(book);

  const boardMat = trackMat(new THREE.MeshBasicMaterial({ color: BOARD_ROSE }));
  const pageEdgeMat = trackMat(
    new THREE.MeshBasicMaterial({ color: PAGE_EDGE }),
  );
  const clothMat = trackMat(new THREE.MeshBasicMaterial({ color: CLOTH_DARK }));
  const goldMat = trackMat(
    new THREE.MeshBasicMaterial({ color: GOLD_HEX }),
  );

  const addBox = (
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material,
  ): THREE.Mesh => {
    const geometry = trackGeo(new THREE.BoxGeometry(width, height, depth));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    book.add(mesh);
    return mesh;
  };

  // Hardcover base, page block and spine.
  const spineX = wide ? 0 : -W / 2;
  addBox(
    W + 0.1,
    H + 0.11,
    0.032,
    spineX + W / 2 + (wide ? 0.012 : 0),
    0,
    -0.033,
    boardMat,
  );
  addBox(W, H, 0.015, spineX + W / 2, 0, -0.0095, pageEdgeMat);

  const spineGeo = trackGeo(new THREE.CylinderGeometry(0.054, 0.054, H + 0.1, 18));
  const spineMesh = new THREE.Mesh(spineGeo, clothMat);
  spineMesh.scale.z = 0.56;
  spineMesh.position.set(spineX, 0, -0.002);
  book.add(spineMesh);
  for (const bandY of [-(H / 2 - 0.1), H / 2 - 0.1]) {
    const bandGeo = trackGeo(new THREE.CylinderGeometry(0.0565, 0.0565, 0.036, 18));
    const band = new THREE.Mesh(bandGeo, goldMat);
    band.scale.z = 0.56;
    band.position.set(spineX, bandY, -0.002);
    book.add(band);
  }

  // Static page (wide: right closing page; narrow: single changing page).
  const staticGeo = trackGeo(new THREE.PlaneGeometry(W, H));
  const staticMesh = new THREE.Mesh(staticGeo, staticMat);
  if (wide) {
    staticMesh.position.set(W / 2, 0, 0);
  } else {
    staticMesh.position.set(0, 0, NARROW_STATIC_Z);
  }
  book.add(staticMesh);

  // Deformable leaf (wide: photo 2 front / photo 3 back; narrow: dynamic).
  const leafGeo = trackGeo(makeLeafGeometry());
  const leafMesh = new THREE.Mesh(leafGeo, leafMat);
  leafMesh.frustumCulled = false;
  const leafPivot = new THREE.Group();
  leafPivot.position.set(wide ? 0 : -W / 2, 0, wide ? LEAF_REST_RIGHT_Z : NARROW_LEAF_REST_Z);
  leafPivot.add(leafMesh);
  book.add(leafPivot);
  if (!wide) leafMesh.visible = false;

  // Hardcover cover (rigid, opens around the spine).
  const coverPivot = new THREE.Group();
  coverPivot.position.set(spineX, 0, COVER_PIVOT_Z);
  book.add(coverPivot);

  const coverFrontGeo = trackGeo(new THREE.PlaneGeometry(W, H));
  coverFrontGeo.translate(W / 2, 0, 0);
  const coverFrontMesh = new THREE.Mesh(coverFrontGeo, coverFrontMat);
  coverFrontMesh.position.set(0, 0, COVER_THICKNESS);
  coverPivot.add(coverFrontMesh);

  const coverBackGeo = trackGeo(new THREE.PlaneGeometry(W, H));
  coverBackGeo.rotateY(Math.PI);
  coverBackGeo.translate(W / 2, 0, 0);
  const coverBackMesh = new THREE.Mesh(coverBackGeo, coverBackMat);
  coverBackMesh.position.set(0, 0, 0);
  coverPivot.add(coverBackMesh);

  const coverEdgeGeo = trackGeo(
    new THREE.BoxGeometry(W + 0.062, H + 0.11, COVER_THICKNESS - 0.003),
  );
  coverEdgeGeo.translate((W + 0.062) / 2, 0, COVER_THICKNESS / 2);
  const coverEdgeMesh = new THREE.Mesh(coverEdgeGeo, boardMat);
  coverPivot.add(coverEdgeMesh);

  // Cast shadows beneath the turning leaf.
  const shadowRightGeo = trackGeo(new THREE.PlaneGeometry(W, H));
  shadowRightGeo.translate(W / 2, 0, 0);
  const rightShadow = new THREE.Mesh(shadowRightGeo, shadowRightMat);
  if (wide) {
    rightShadow.position.set(0, 0, 0.003);
  } else {
    rightShadow.position.set(-W / 2, 0, 0.0046);
  }
  rightShadow.visible = false;
  book.add(rightShadow);

  let leftShadow: THREE.Mesh | null = null;
  if (wide) {
    const shadowLeftGeo = trackGeo(new THREE.PlaneGeometry(W, H));
    shadowLeftGeo.translate(-W / 2, 0, 0);
    leftShadow = new THREE.Mesh(shadowLeftGeo, shadowLeftMat);
    leftShadow.position.set(0, 0, 0.016);
    leftShadow.visible = false;
    book.add(leftShadow);
  }

  // Soft ground shadow under the whole book.
  const bookShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: bookShadowTex,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const bookShadowGeo = trackGeo(new THREE.PlaneGeometry(1, 1));
  const bookShadow = new THREE.Mesh(bookShadowGeo, bookShadowMat);
  bookShadow.position.set(0.04, -0.1, -0.095);
  scene.add(bookShadow);

  // Pointer / drag state
  interface DragState {
    kind: DragKind;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    velocity: number;
    turn: number;
    moved: boolean;
    cornerLift: number;
    span: number;
    currentIdx: number;
    prevIdx: number;
  }
  let activeDrag: DragState | null = null;
  let pendingTap: {
    pointerId: number;
    startX: number;
    startY: number;
    time: number;
  } | null = null;
  let lastCornerKey = "";

  // ---------- Textures refresh ----------
  const assignTextures = (set: TexSet): void => {
    coverFrontMat.uniforms.uFront.value = set.cover;
    coverFrontMat.uniforms.uBack.value = set.cover;
    const back = wide ? set.photo[0] : set.endpaper;
    coverBackMat.uniforms.uFront.value = back;
    coverBackMat.uniforms.uBack.value = back;
    leafMat.uniforms.uFront.value = texFor(leafFrontIdx, set);
    leafMat.uniforms.uBack.value = texFor(leafBackIdx, set);
    const staticTex = wide ? set.closing : texFor(staticIdx, set);
    staticMat.uniforms.uFront.value = staticTex;
    staticMat.uniforms.uBack.value = staticTex;
  };

  const rebuildTextures = (): void => {
    if (destroyed) return;
    const next = buildTextures();
    const previous = textures;
    textures = next;
    assignTextures(next);
    if (previous) disposeTexSet(previous);
    requestRender();
  };

  function scheduleRebuild(): void {
    if (destroyed || rebuildTimer !== null) return;
    rebuildTimer = window.setTimeout(() => {
      rebuildTimer = null;
      rebuildTextures();
    }, 45);
  }

  // Fonts load through the root layout; redraw the paper textures when ready.
  if (typeof document !== "undefined" && document.fonts) {
    try {
      const loads = [
        document.fonts.load('600 126px "Playfair Display"'),
        document.fonts.load('500 30px "Playfair Display"'),
        document.fonts.load('700 54px "Dancing Script"'),
        document.fonts.load('400 44px "Dancing Script"'),
      ];
      Promise.all(loads.map((p) => p.catch(() => null)))
        .then(() => document.fonts.ready)
        .then(() => {
          scheduleRebuild();
        })
        .catch(() => undefined);
    } catch {
      // Older browsers: fall back to the font stack already baked in.
    }
  }

  // ---------- Scene state helpers ----------
  const applyLeaf = (value: number, cornerLift: number): void => {
    leafP = clamp01(value);
    updateLeafGeometry(leafGeo, leafP, cornerLift);
    const eased = leafP * leafP * (3 - 2 * leafP);
    if (wide) {
      leafPivot.position.z =
        LEAF_REST_RIGHT_Z + (LEAF_REST_LEFT_Z - LEAF_REST_RIGHT_Z) * eased;
    } else {
      leafPivot.position.z = NARROW_LEAF_REST_Z + 0.004 * eased;
    }
  };

  const applyCover = (value: number): void => {
    coverP = clamp01(value);
  };

  const setLeafTextures = (frontIdx: number, backIdx: number): void => {
    leafFrontIdx = frontIdx;
    leafBackIdx = backIdx;
    if (textures) {
      leafMat.uniforms.uFront.value = texFor(frontIdx, textures);
      leafMat.uniforms.uBack.value = texFor(backIdx, textures);
    }
  };

  const setStaticIdx = (idx: number): void => {
    staticIdx = idx;
    if (!wide && textures) {
      const texture = texFor(idx, textures);
      staticMat.uniforms.uFront.value = texture;
      staticMat.uniforms.uBack.value = texture;
    }
  };

  function updateVisuals(): void {
    coverPivot.rotation.y = -Math.PI * coverP;
    if (wide) {
      book.position.x = -(W / 2) * (1 - coverP);
      coverPivot.visible = true;
    } else {
      book.position.x = 0;
      // In the single-page layout the opened cover sits off-frame; hide it at
      // rest so no sliver peeks in beside the page, but show it while turning.
      coverPivot.visible = coverP < 0.999 || coverTransition;
    }

    const coverSweep = Math.sin(Math.PI * coverP);
    for (const mat of [coverFrontMat, coverBackMat]) {
      mat.uniforms.uSweepAmt.value = 0.16 * coverSweep;
      mat.uniforms.uSweepPos.value = 0.28;
    }
    const leafSweep = Math.sin(Math.PI * leafP);
    leafMat.uniforms.uSweepAmt.value = leafSweep * 0.24;
    leafMat.uniforms.uSweepPos.value = 0.26 + 0.12 * Math.abs(Math.cos(Math.PI * leafP));

    const smoothCover = smoothstep01(coverP);
    if (wide) {
      rightShadow.visible = coverP > 0.55 && leafP > 0.002 && leafP < 0.998;
      shadowRightMat.opacity = leafSweep * 0.52;
      rightShadow.scale.x = 0.34 + 0.66 * leafSweep;
      if (leftShadow) {
        leftShadow.visible = coverP > 0.72 && leafP > 0.02;
        shadowLeftMat.opacity = leafSweep * 0.46;
        leftShadow.scale.x = 0.34 + 0.66 * leafSweep;
      }
      bookShadow.scale.set(
        W * 1.25 + (2 * W * 1.02 - W * 1.25) * smoothCover,
        H * 1.12,
        1,
      );
    } else {
      rightShadow.visible =
        (activeDrag !== null || busy) &&
        leafMesh.visible &&
        leafP > 0.002 &&
        leafP < 0.998;
      shadowRightMat.opacity = leafSweep * 0.42;
      rightShadow.scale.x = 0.32 + 0.68 * leafSweep;
      bookShadow.scale.set(W * 1.2, H * 1.12, 1);
    }

  }

  const renderNow = (): void => {
    if (destroyed) return;
    updateVisuals();
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
  };

  // ---------- Camera framing ----------
  function fitCamera(width: number, height: number): void {
    const wideW = 2 * W + 0.22;
    const narrowW = W + 0.16;
    const bookH = H + 0.18;
    const bottomReserve = Math.min(126, Math.max(86, height * 0.15));
    const topReserve = Math.min(46, height * 0.06);
    const availW = width * (wide ? 0.88 : 0.9);
    const availH = Math.max(120, height - bottomReserve - topReserve);
    const fracW = availW / width;
    const fracH = availH / height;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const distW =
      (wide ? wideW : narrowW) / (2 * tanHalf * camera.aspect * fracW);
    const distH = bookH / (2 * tanHalf * fracH);
    const dist = Math.max(distW, distH) * 1.025;
    const desiredNdcY = 1 - (2 * (topReserve + availH / 2)) / height;
    const camY = -desiredNdcY * dist * tanHalf;
    camera.position.set(0, camY, dist);
    camera.lookAt(0, camY, 0);
    camera.updateMatrixWorld();
  }

  function resize(): void {
    if (destroyed) return;
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    vw = w;
    vh = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fitCamera(w, h);
    updateCornerHint();
    requestRender();
  }

  // ---------- Corner projection ----------
  const projectVector = new THREE.Vector3();

  function projectWorld(world: THREE.Vector3): { x: number; y: number } {
    const rect = container.getBoundingClientRect();
    projectVector.copy(world).project(camera);
    return {
      x: (projectVector.x * 0.5 + 0.5) * rect.width,
      y: (-projectVector.y * 0.5 + 0.5) * rect.height,
    };
  }

  function worldPoint(
    object: THREE.Object3D,
    x: number,
    y: number,
    z: number,
  ): THREE.Vector3 {
    scene.updateMatrixWorld(true);
    return new THREE.Vector3(x, y, z).applyMatrix4(object.matrixWorld);
  }

  function getActiveCorners(): CornerKind[] {
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    const corners: Array<{
      kind: DragKind;
      dir: AlbumCornerDir;
      world: THREE.Vector3;
    }> = [];

    if (wide) {
      if (stage === 0) {
        corners.push({
          kind: "cover-open",
          dir: "next",
          world: worldPoint(coverPivot, W, -H / 2, 0),
        });
      } else if (stage === 1) {
        corners.push({
          kind: "leaf-forward",
          dir: "next",
          world: worldPoint(leafPivot, W, -H / 2, 0),
        });
      } else {
        corners.push({
          kind: "leaf-backward",
          dir: "prev",
          world: worldPoint(leafPivot, -W, -H / 2, 0),
        });
      }
    } else {
      if (stage === 0) {
        corners.push({
          kind: "cover-open",
          dir: "next",
          world: worldPoint(coverPivot, W, -H / 2, 0),
        });
      } else {
        if (stage <= 3) {
          corners.push({
            kind: "leaf-forward",
            dir: "next",
            world: worldPoint(book, W / 2, -H / 2, NARROW_LEAF_REST_Z),
          });
        }
        if (stage >= 2) {
          corners.push({
            kind: "leaf-backward",
            dir: "prev",
            world: worldPoint(book, -W / 2, -H / 2, NARROW_LEAF_REST_Z),
          });
        }
      }
    }

    return corners.map((corner) => {
      const point = projectWorld(corner.world);
      return { kind: corner.kind, dir: corner.dir, x: point.x, y: point.y };
    });
  }

  function updateCornerHint(): void {
    if (destroyed) return;
    if (busy || tween || activeDrag) {
      if (lastCornerKey !== "") {
        lastCornerKey = "";
        callbacks.onCornerChange(null);
      }
      return;
    }
    const primary = getActiveCorners()[0];
    if (!primary) {
      if (lastCornerKey !== "") {
        lastCornerKey = "";
        callbacks.onCornerChange(null);
      }
      return;
    }
    const key = `${Math.round(primary.x)}:${Math.round(primary.y)}:${primary.dir}`;
    if (key === lastCornerKey) return;
    lastCornerKey = key;
    callbacks.onCornerChange({ x: primary.x, y: primary.y, dir: primary.dir });
  }

  function findDragTarget(
    x: number,
    y: number,
    pointerType: string,
  ): CornerKind | null {
    const radius =
      (pointerType === "touch" ? 74 : 58) + Math.min(vw, vh) * 0.02;
    const limit = Math.min(98, radius);
    const limitSq = limit * limit;
    let best: CornerKind | null = null;
    let bestDist = Infinity;
    for (const corner of getActiveCorners()) {
      const dx = corner.x - x;
      const dy = corner.y - y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= limitSq && distSq < bestDist) {
        bestDist = distSq;
        best = corner;
      }
    }
    return best;
  }

  function eventToLocal(clientX: number, clientY: number): { x: number; y: number } {
    const rect = container.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function computeSpan(kind: DragKind): number {
    let cornerWorld: THREE.Vector3;
    let spineWorld: THREE.Vector3;
    if (kind === "cover-open") {
      cornerWorld = worldPoint(coverPivot, W, -H / 2, 0);
      spineWorld = worldPoint(coverPivot, 0, -H / 2, 0);
    } else if (wide) {
      const x = kind === "leaf-backward" ? -W : W;
      cornerWorld = worldPoint(leafPivot, x, -H / 2, 0);
      spineWorld = worldPoint(leafPivot, 0, -H / 2, 0);
    } else {
      cornerWorld = worldPoint(book, W / 2, -H / 2, NARROW_LEAF_REST_Z);
      spineWorld = worldPoint(book, -W / 2, -H / 2, NARROW_LEAF_REST_Z);
    }
    const a = projectWorld(cornerWorld);
    const b = projectWorld(spineWorld);
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    return Math.min(540, Math.max(118, distance * 0.72));
  }

  // ---------- Tween / frame loop ----------
  function requestRender(): void {
    if (destroyed) return;
    if (!raf) raf = requestAnimationFrame(frame);
  }

  function runTween(
    duration: number,
    from: number,
    to: number,
    ease: (t: number) => number,
    apply: (value: number) => void,
    onDone: () => void,
  ): void {
    if (reduce || duration <= 0) {
      apply(to);
      onDone();
      return;
    }
    busy = true;
    updateCornerHint();
    tween = {
      start: performance.now(),
      duration,
      from,
      to,
      ease,
      apply,
      onDone,
    };
    requestRender();
  }

  function frame(now: number): void {
    raf = 0;
    if (destroyed) return;
    let keepGoing = false;

    if (tween) {
      const active = tween;
      const t = clamp01((now - active.start) / active.duration);
      active.apply(active.from + (active.to - active.from) * active.ease(t));
      if (t >= 1) {
        tween = null;
        busy = false;
        active.onDone();
      } else {
        keepGoing = true;
      }
    }

    updateVisuals();
    camera.updateMatrixWorld();
    renderer.render(scene, camera);

    if (!destroyed && !raf && (keepGoing || tween)) {
      raf = requestAnimationFrame(frame);
    }
  }

  // ---------- Stage transitions ----------
  const finalizeStage = (nextStage: number): void => {
    if (destroyed) return;
    stage = Math.max(0, Math.min(maxStage, Math.round(nextStage)));
    tween = null;
    busy = false;
    coverTransition = false;
    activeDrag = null;
    pendingTap = null;

    if (wide) {
      coverP = stage === 0 ? 0 : 1;
      leafP = stage === 2 ? 1 : 0;
      setLeafTextures(1, 2);
      leafMesh.visible = true;
      updateLeafGeometry(leafGeo, leafP, 0);
      leafPivot.position.z =
        leafP >= 0.5 ? LEAF_REST_LEFT_Z : LEAF_REST_RIGHT_Z;
    } else {
      coverP = stage === 0 ? 0 : 1;
      leafP = 0;
      leafMesh.visible = false;
      updateLeafGeometry(leafGeo, 0, 0);
      leafPivot.position.z = NARROW_LEAF_REST_Z;
      setStaticIdx(stage === 0 ? 0 : stage - 1);
    }

    renderNow();
    callbacks.onStageChange(stage, maxStage);
    updateCornerHint();
  };

  const prepareForwardTurn = (): void => {
    if (wide) {
      setLeafTextures(1, 2);
      leafMesh.visible = true;
      applyLeaf(0, 0.3);
    } else {
      const currentIdx = stage - 1;
      const nextIdx = currentIdx + 1;
      setLeafTextures(currentIdx, nextIdx);
      setStaticIdx(nextIdx);
      leafMesh.visible = true;
      applyLeaf(0, 0.3);
    }
  };

  const prepareBackwardTurn = (): void => {
    if (wide) {
      setLeafTextures(1, 2);
      leafMesh.visible = true;
      applyLeaf(1, 0.3);
    } else {
      const currentIdx = stage - 1;
      const prevIdx = currentIdx - 1;
      setLeafTextures(prevIdx, currentIdx);
      setStaticIdx(currentIdx);
      leafMesh.visible = true;
      applyLeaf(1, 0.3);
    }
  };

  const applyBackwardNarrow = (
    leafProgress: number,
    currentIdx: number,
    prevIdx: number,
  ): void => {
    if (wide) return;
    setStaticIdx(leafProgress < 0.52 ? prevIdx : currentIdx);
  };

  const goNext = (): void => {
    if (destroyed || busy || tween || activeDrag) return;
    if (stage >= maxStage) return;

    if (wide) {
      if (stage === 0) {
        coverTransition = true;
        runTween(
          860,
          0,
          1,
          easeInOutCubic,
          (value) => {
            applyCover(value);
            updateVisuals();
          },
          () => finalizeStage(1),
        );
      } else {
        prepareForwardTurn();
        runTween(
          760,
          0,
          1,
          easeInOutCubic,
          (value) => {
            applyLeaf(value, 0.38);
            updateVisuals();
          },
          () => finalizeStage(2),
        );
      }
      return;
    }

    if (stage === 0) {
      setStaticIdx(0);
      coverTransition = true;
      runTween(
        860,
        0,
        1,
        easeInOutCubic,
        (value) => {
          applyCover(value);
          updateVisuals();
        },
        () => finalizeStage(1),
      );
    } else {
      prepareForwardTurn();
      runTween(
        760,
        0,
        1,
        easeInOutCubic,
        (value) => {
          applyLeaf(value, 0.38);
          updateVisuals();
        },
        () => finalizeStage(stage + 1),
      );
    }
  };

  const goPrev = (): void => {
    if (destroyed || busy || tween || activeDrag) return;
    if (stage <= 0) return;

    if (wide) {
      if (stage === 2) {
        setLeafTextures(1, 2);
        leafMesh.visible = true;
        runTween(
          720,
          1,
          0,
          easeInOutCubic,
          (value) => {
            applyLeaf(value, 0.38);
            updateVisuals();
          },
          () => finalizeStage(1),
        );
      } else {
        coverTransition = true;
        runTween(
          820,
          1,
          0,
          easeInOutCubic,
          (value) => {
            applyCover(value);
            updateVisuals();
          },
          () => finalizeStage(0),
        );
      }
      return;
    }

    if (stage === 1) {
      coverTransition = true;
      runTween(
        820,
        1,
        0,
        easeInOutCubic,
        (value) => {
          applyCover(value);
          updateVisuals();
        },
        () => finalizeStage(0),
      );
      return;
    }

    const currentIdx = stage - 1;
    const prevIdx = currentIdx - 1;
    setLeafTextures(prevIdx, currentIdx);
    setStaticIdx(currentIdx);
    leafMesh.visible = true;
    leafPivot.position.z = NARROW_LEAF_REST_Z + 0.004;

    runTween(
      760,
      1,
      0,
      easeInOutCubic,
      (value) => {
        applyLeaf(value, 0.38);
        applyBackwardNarrow(value, currentIdx, prevIdx);
        updateVisuals();
      },
      () => finalizeStage(stage - 1),
    );
  };

  const goReplay = (): void => {
    if (destroyed || busy || tween || activeDrag) return;
    if (stage === 0) return;

    if (wide) {
      if (stage === 2) {
        setLeafTextures(1, 2);
        leafMesh.visible = true;
        runTween(
          420,
          1,
          0,
          easeInOutCubic,
          (value) => {
            applyLeaf(value, 0.32);
            updateVisuals();
          },
          () => {
            coverTransition = true;
            runTween(
              680,
              1,
              0,
              easeInOutCubic,
              (value) => {
                applyCover(value);
                updateVisuals();
              },
              () => finalizeStage(0),
            );
          },
        );
      } else {
        coverTransition = true;
        runTween(
          760,
          1,
          0,
          easeInOutCubic,
          (value) => {
            applyCover(value);
            updateVisuals();
          },
          () => finalizeStage(0),
        );
      }
    } else {
      coverTransition = true;
      runTween(
        840,
        1,
        0,
        easeInOutCubic,
        (value) => {
          applyCover(value);
          updateVisuals();
        },
        () => finalizeStage(0),
      );
    }
  };

  // ---------- Drag interaction ----------
  function beginDrag(kind: DragKind, event: PointerEvent): void {
    const now = performance.now();
    const drag: DragState = {
      kind,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      lastTime: now,
      velocity: 0,
      turn: 0,
      moved: false,
      cornerLift: 0.3,
      span: computeSpan(kind),
      currentIdx: -1,
      prevIdx: -1,
    };

    if (kind === "cover-open") {
      coverTransition = true;
      if (!wide) {
        setStaticIdx(0);
      }
    } else if (kind === "leaf-forward") {
      prepareForwardTurn();
    } else {
      prepareBackwardTurn();
      if (!wide) {
        drag.currentIdx = stage - 1;
        drag.prevIdx = stage - 2;
      }
    }

    activeDrag = drag;
    updateCornerHint();
    renderer.domElement.style.cursor = "grabbing";
  }

  function applyDragTurn(drag: DragState, value: number): void {
    drag.turn = clamp01(value);
    if (drag.kind === "cover-open") {
      applyCover(drag.turn);
    } else if (drag.kind === "leaf-forward") {
      applyLeaf(drag.turn, drag.cornerLift);
    } else {
      const leafProgress = 1 - drag.turn;
      applyLeaf(leafProgress, drag.cornerLift);
      if (!wide && drag.currentIdx >= 0 && drag.prevIdx >= 0) {
        applyBackwardNarrow(leafProgress, drag.currentIdx, drag.prevIdx);
      }
    }
    updateVisuals();
    requestRender();
  }

  function settleDrag(drag: DragState, complete: boolean): void {
    activeDrag = null;
    pendingTap = null;
    const finish = (): void => {
      if (complete) {
        if (drag.kind === "cover-open") finalizeStage(1);
        else if (drag.kind === "leaf-forward") finalizeStage(stage + 1);
        else finalizeStage(stage - 1);
      } else {
        finalizeStage(stage);
      }
    };
    const from = drag.turn;
    const to = complete ? 1 : 0;
    renderer.domElement.style.cursor = "grab";
    if (reduce || Math.abs(to - from) < 0.002) {
      applyDragTurn(drag, to);
      finish();
      return;
    }
    runTween(
      complete ? 470 : 360,
      from,
      to,
      easeOutCubic,
      (value) => applyDragTurn(drag, value),
      finish,
    );
  }

  function onPointerDown(event: PointerEvent): void {
    if (destroyed) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (busy || tween || activeDrag) return;

    const local = eventToLocal(event.clientX, event.clientY);
    const target = findDragTarget(local.x, local.y, event.pointerType);

    if (target) {
      event.preventDefault();
      try {
        renderer.domElement.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic pointers cannot always be captured.
      }
      beginDrag(target.kind, event);
      return;
    }

    if (stage === 0) {
      pendingTap = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        time: performance.now(),
      };
      try {
        renderer.domElement.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture failure.
      }
    }
  }

  function onPointerMove(event: PointerEvent): void {
    if (destroyed) return;

    if (activeDrag && activeDrag.pointerId === event.pointerId) {
      event.preventDefault();
      const drag = activeDrag;
      const now = performance.now();
      const dt = Math.max(4, now - drag.lastTime);
      const vx = (event.clientX - drag.lastX) / dt;
      drag.velocity = drag.velocity * 0.55 + vx * 0.45;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.lastTime = now;

      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.hypot(dx, dy) > 6) drag.moved = true;
      const toward = drag.kind === "leaf-backward" ? dx : -dx;
      const turn = clamp01(toward / drag.span);
      drag.cornerLift = 0.3 + clamp01(-dy / 190) * 0.7;
      applyDragTurn(drag, turn);
      return;
    }

    // Hover affordance.
    const local = eventToLocal(event.clientX, event.clientY);
    const target = findDragTarget(local.x, local.y, event.pointerType);
    if (target) {
      renderer.domElement.style.cursor = "grab";
    } else if (stage === 0) {
      renderer.domElement.style.cursor = "pointer";
    } else {
      renderer.domElement.style.cursor = "default";
    }
  }

  function onPointerUp(event: PointerEvent): void {
    if (destroyed) return;

    if (activeDrag && activeDrag.pointerId === event.pointerId) {
      const drag = activeDrag;
      activeDrag = null;
      event.preventDefault();
      try {
        if (renderer.domElement.hasPointerCapture(event.pointerId)) {
          renderer.domElement.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore release failure.
      }

      if (!drag.moved && drag.turn < 0.04) {
        // Corner tap: open / turn / go back.
        finalizeStage(stage);
        if (drag.kind === "leaf-backward") goPrev();
        else goNext();
        return;
      }

      const idle = performance.now() - drag.lastTime;
      const towardVelocity =
        idle > 90
          ? 0
          : drag.kind === "leaf-backward"
            ? drag.velocity
            : -drag.velocity;
      const complete =
        drag.turn >= 0.38 ||
        (towardVelocity > 0.45 && drag.turn > 0.08);
      settleDrag(drag, complete);
      return;
    }

    if (pendingTap && pendingTap.pointerId === event.pointerId) {
      const tap = pendingTap;
      pendingTap = null;
      try {
        if (renderer.domElement.hasPointerCapture(event.pointerId)) {
          renderer.domElement.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Ignore release failure.
      }
      const moved = Math.hypot(
        event.clientX - tap.startX,
        event.clientY - tap.startY,
      );
      if (moved < 8 && performance.now() - tap.time < 700 && stage === 0) {
        goNext();
      }
    }
  }

  function onPointerCancel(event: PointerEvent): void {
    if (destroyed) return;
    if (pendingTap && pendingTap.pointerId === event.pointerId) {
      pendingTap = null;
    }
    if (activeDrag && activeDrag.pointerId === event.pointerId) {
      settleDrag(activeDrag, false);
    }
  }

  function onLostPointerCapture(event: PointerEvent): void {
    if (destroyed) return;
    if (pendingTap && pendingTap.pointerId === event.pointerId) {
      pendingTap = null;
    }
    if (activeDrag && activeDrag.pointerId === event.pointerId) {
      settleDrag(activeDrag, false);
    }
  }

  function onPointerLeave(): void {
    if (destroyed || activeDrag) return;
    renderer.domElement.style.cursor = "";
  }

  function onWindowKeyDown(event: KeyboardEvent): void {
    if (destroyed || event.key !== "Escape") return;
    if (activeDrag) {
      event.preventDefault();
      settleDrag(activeDrag, false);
    } else {
      pendingTap = null;
    }
  }

  const onContextLost = (event: Event): void => {
    event.preventDefault();
    if (destroyed) return;
    callbacks.onFailure();
  };

  const onVisibilityChange = (): void => {
    if (destroyed) return;
    if (!document.hidden) requestRender();
  };

  const motionQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
  const onMotionChange = (event: MediaQueryListEvent): void => {
    reduce = event.matches;
    requestRender();
  };
  if (motionQuery) {
    reduce = motionQuery.matches || reduce;
    motionQuery.addEventListener?.("change", onMotionChange);
  }

  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);
  canvas.addEventListener("lostpointercapture", onLostPointerCapture);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("webglcontextlost", onContextLost, false);
  window.addEventListener("keydown", onWindowKeyDown);
  document.addEventListener("visibilitychange", onVisibilityChange);

  const resizeObserver =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => resize())
      : null;
  resizeObserver?.observe(container);
  window.addEventListener("resize", resize);

  // Initial paint
  resize();
  finalizeStage(0);

  function destroy(): void {
    if (destroyed) return;
    destroyed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (rebuildTimer !== null) {
      window.clearTimeout(rebuildTimer);
      rebuildTimer = null;
    }
    resizeObserver?.disconnect();
    window.removeEventListener("resize", resize);
    window.removeEventListener("keydown", onWindowKeyDown);
    motionQuery?.removeEventListener?.("change", onMotionChange);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerCancel);
    canvas.removeEventListener("lostpointercapture", onLostPointerCapture);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("webglcontextlost", onContextLost, false);

    for (const image of imageStates) {
      image.img.onload = null;
      image.img.onerror = null;
    }

    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    for (const texture of standaloneTextures) texture.dispose();
    if (textures) {
      disposeTexSet(textures);
      textures = null;
    }

    renderer.dispose();
    if (canvas.parentElement === container) {
      container.removeChild(canvas);
    }
  }

  return {
    next: goNext,
    prev: goPrev,
    replay: goReplay,
    snapTo: (nextStage) => {
      if (destroyed) return;
      finalizeStage(nextStage);
    },
    destroy,
  };
}
