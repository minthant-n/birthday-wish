"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface PetalParticlesProps {
  colors: string[];
}

interface Petal {
  mesh: THREE.Mesh;
  rotSpeed: { x: number; y: number; z: number };
  driftX: number;
  driftY: number;
  phase: number;
}

function createPetalShape(): THREE.Shape {
  const shape = new THREE.Shape();
  const w = 1.2;
  const h = 2;
  shape.moveTo(0, h / 2);
  shape.quadraticCurveTo(w, h / 3, w / 2, 0);
  shape.quadraticCurveTo(w, -h / 3, 0, -h / 2);
  shape.quadraticCurveTo(-w, -h / 3, -w / 2, 0);
  shape.quadraticCurveTo(-w, h / 3, 0, h / 2);
  return shape;
}

export default function PetalParticles({ colors }: PetalParticlesProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;

    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.PerspectiveCamera | null = null;
    const petals: Petal[] = [];

    try {
      // Probe before constructing WebGLRenderer so Three does not log a
      // console error on devices without WebGL.
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2") ?? probe.getContext("webgl");
      if (!gl) return;

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 1000);
      camera.position.z = 35;

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.appendChild(renderer.domElement);

      const shape = createPetalShape();
      const petalCount = w < 768 ? 28 : 60;
      const palette = colors.length > 0 ? colors : ["#ffffff"];

      for (let i = 0; i < petalCount; i++) {
        const color = palette[Math.floor(Math.random() * palette.length)];
        const geometry = new THREE.ShapeGeometry(shape);
        const material = new THREE.MeshBasicMaterial({
          color: color,
          transparent: true,
          opacity: 0.15 + Math.random() * 0.25,
          side: THREE.DoubleSide,
          depthWrite: false,
        });

        const mesh = new THREE.Mesh(geometry, material);

        const scale = 0.15 + Math.random() * 0.35;
        mesh.scale.set(scale, scale, scale);
        mesh.position.set(
          (Math.random() - 0.5) * 60,
          (Math.random() - 0.5) * 40,
          (Math.random() - 0.5) * 20 - 5,
        );
        mesh.rotation.set(
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
        );

        petals.push({
          mesh,
          rotSpeed: {
            x: (Math.random() - 0.5) * 0.02,
            y: (Math.random() - 0.5) * 0.02,
            z: (Math.random() - 0.5) * 0.02,
          },
          driftX: (Math.random() - 0.5) * 0.01,
          driftY: 0.005 + Math.random() * 0.01,
          phase: Math.random() * Math.PI * 2,
        });

        scene.add(mesh);
      }
    } catch {
      // WebGL is unavailable: leave the container empty without crashing.
      if (renderer) {
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
        renderer.dispose();
      }
      return;
    }

    const activeRenderer = renderer;
    const activeScene = scene;
    const activeCamera = camera;
    if (!activeRenderer || !activeScene || !activeCamera) return;

    let animId = 0;

    const animate = () => {
      const t = Date.now() * 0.001;
      petals.forEach((p) => {
        p.mesh.rotation.x += p.rotSpeed.x;
        p.mesh.rotation.y += p.rotSpeed.y;
        p.mesh.rotation.z += p.rotSpeed.z;
        p.mesh.position.x += Math.sin(t + p.phase) * 0.008;
        p.mesh.position.y -= p.driftY;

        if (p.mesh.position.y < -25) {
          p.mesh.position.y = 25;
          p.mesh.position.x = (Math.random() - 0.5) * 50;
        }
      });

      activeRenderer.render(activeScene, activeCamera);
      animId = requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      const ww = window.innerWidth;
      const wh = window.innerHeight;
      activeCamera.aspect = ww / wh;
      activeCamera.updateProjectionMatrix();
      activeRenderer.setSize(ww, wh);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
      if (container.contains(activeRenderer.domElement)) {
        container.removeChild(activeRenderer.domElement);
      }
      activeRenderer.dispose();
    };
  }, [colors]);

  return <div ref={containerRef} className="petal-particles" />;
}
