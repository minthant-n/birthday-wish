"use client";

import { useEffect, useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { VibeColors, VibeCopy } from "../lib/vibes";
import type {
  BoothSettings,
  FeaturedFlower,
  FlowerGift,
  VibeId,
  WishPhoto,
} from "../lib/types";
import FloatingPhotos from "./FloatingPhotos";
import "./BloomingFlower.scss";

type FlowerKind = "lily" | "rose" | "daisy" | "sunflower" | "tulip";

interface BouquetItem {
  id: string;
  kind: FlowerKind;
  x: number;
  y: number;
  scale: number;
  tilt: number;
  popDelay: number;
  petalOffset: number;
  stemWidth: number;
}

const BUNDLE = { x: 220, y: 548 };

/**
 * Bouquet recipes per vibe:
 * - Romantic: lilies (hero + two sides) with roses and tulips in front.
 * - Bestie: sunflower hero, daisies, tulips and small sunflowers.
 * Heads pop in sequence (stems draw just before their head), centre first.
 */
function bouquetFor(vibeId: VibeId): BouquetItem[] {
  if (vibeId === "bestie") {
    return [
      { id: "hero-sunflower", kind: "sunflower", x: 220, y: 150, scale: 1.02, tilt: -3, popDelay: 0.8, petalOffset: 0, stemWidth: 6 },
      { id: "daisy-left", kind: "daisy", x: 106, y: 206, scale: 0.84, tilt: -14, popDelay: 1.0, petalOffset: 1, stemWidth: 5 },
      { id: "daisy-right", kind: "daisy", x: 334, y: 206, scale: 0.84, tilt: 14, popDelay: 1.17, petalOffset: 2, stemWidth: 5 },
      { id: "tulip-left", kind: "tulip", x: 150, y: 292, scale: 0.72, tilt: -10, popDelay: 1.34, petalOffset: 3, stemWidth: 4.5 },
      { id: "tulip-right", kind: "tulip", x: 290, y: 292, scale: 0.72, tilt: 10, popDelay: 1.51, petalOffset: 4, stemWidth: 4.5 },
      { id: "sunflower-small-left", kind: "sunflower", x: 100, y: 330, scale: 0.56, tilt: -18, popDelay: 1.68, petalOffset: 2, stemWidth: 4 },
      { id: "sunflower-small-right", kind: "sunflower", x: 340, y: 330, scale: 0.56, tilt: 18, popDelay: 1.84, petalOffset: 3, stemWidth: 4 },
      { id: "daisy-front-left", kind: "daisy", x: 178, y: 348, scale: 0.52, tilt: -6, popDelay: 2.0, petalOffset: 4, stemWidth: 3.5 },
      { id: "daisy-front-right", kind: "daisy", x: 262, y: 348, scale: 0.52, tilt: 6, popDelay: 2.14, petalOffset: 5, stemWidth: 3.5 },
    ];
  }
  return [
    { id: "hero-lily", kind: "lily", x: 220, y: 148, scale: 1.04, tilt: -3, popDelay: 0.8, petalOffset: 0, stemWidth: 6 },
    { id: "lily-left", kind: "lily", x: 108, y: 206, scale: 0.82, tilt: -22, popDelay: 1.0, petalOffset: 1, stemWidth: 5 },
    { id: "lily-right", kind: "lily", x: 332, y: 206, scale: 0.82, tilt: 22, popDelay: 1.17, petalOffset: 2, stemWidth: 5 },
    { id: "rose-left", kind: "rose", x: 148, y: 290, scale: 0.74, tilt: -8, popDelay: 1.34, petalOffset: 3, stemWidth: 4.5 },
    { id: "rose-right", kind: "rose", x: 292, y: 290, scale: 0.74, tilt: 8, popDelay: 1.51, petalOffset: 4, stemWidth: 4.5 },
    { id: "tulip-left", kind: "tulip", x: 102, y: 326, scale: 0.6, tilt: -12, popDelay: 1.68, petalOffset: 2, stemWidth: 4 },
    { id: "tulip-right", kind: "tulip", x: 338, y: 326, scale: 0.6, tilt: 12, popDelay: 1.84, petalOffset: 3, stemWidth: 4 },
    { id: "rose-front-left", kind: "rose", x: 178, y: 346, scale: 0.52, tilt: -5, popDelay: 2.0, petalOffset: 5, stemWidth: 3.5 },
    { id: "rose-front-right", kind: "rose", x: 262, y: 346, scale: 0.52, tilt: 5, popDelay: 2.14, petalOffset: 1, stemWidth: 3.5 },
  ];
}

function stemPathFor(item: BouquetItem): string {
  const endY = item.y + 34 * item.scale;
  const controlX = (BUNDLE.x + item.x) / 2 + (item.x - BUNDLE.x) * 0.14;
  const controlY = (BUNDLE.y + endY) / 2;
  return `M${BUNDLE.x} ${BUNDLE.y} Q ${controlX} ${controlY} ${item.x} ${endY}`;
}

function pointOnStem(item: BouquetItem, t: number): { x: number; y: number } {
  const endY = item.y + 34 * item.scale;
  const controlX = (BUNDLE.x + item.x) / 2 + (item.x - BUNDLE.x) * 0.14;
  const controlY = (BUNDLE.y + endY) / 2;
  const inv = 1 - t;
  return {
    x: inv * inv * BUNDLE.x + 2 * inv * t * controlX + t * t * item.x,
    y: inv * inv * BUNDLE.y + 2 * inv * t * controlY + t * t * endY,
  };
}

const LILY_OUTER_ANGLES = [0, 60, 120, 180, 240, 300];
const LILY_INNER_ANGLES = [30, 90, 150, 210, 270, 330];
const STAMEN_ANGLES = [-44, -22, 0, 22, 44];
const DAISY_PETAL_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const SUNFLOWER_PETAL_ANGLES = [
  0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5,
];
const ROSE_OUTER_ANGLES = [-72, -36, 0, 36, 72];
const SUNFLOWER_SEEDS: Array<[number, number]> = [
  [-12, -8], [0, -12], [12, -8], [-7, 0], [7, 0], [0, -3], [-11, 7], [0, 9], [11, 7],
];

type FlowerPalette = VibeColors["flower"];

function petalAt(flower: FlowerPalette, offset: number, index: number): string {
  const petals = flower.petals;
  return petals[(((offset + index) % petals.length) + petals.length) % petals.length];
}

function LilyHead({
  flower,
  uid,
  petalOffset,
}: {
  flower: FlowerPalette;
  uid: string;
  petalOffset: number;
}) {
  const outerPath =
    "M0 6 C -13 -2 -20 -42 -11 -76 C -6 -94 6 -94 11 -76 C 20 -42 13 -2 0 6 Z";
  const innerPath =
    "M0 4 C -8 -1 -12 -30 -6 -56 C -2 -68 2 -68 6 -56 C 12 -30 8 -1 0 4 Z";
  return (
    <g>
      {LILY_OUTER_ANGLES.map((angle, index) => (
        <path
          key={`lily-outer-${angle}`}
          d={outerPath}
          fill={`url(#petal-outer-${uid}-${(petalOffset + index) % 6})`}
          stroke={flower.petalStroke}
          strokeWidth="1.1"
          strokeOpacity="0.5"
          strokeLinejoin="round"
          transform={`rotate(${angle})`}
        />
      ))}
      {LILY_INNER_ANGLES.map((angle, index) => (
        <path
          key={`lily-inner-${angle}`}
          d={innerPath}
          fill={`url(#petal-inner-${uid}-${(petalOffset + index) % 6})`}
          stroke={flower.petalStroke}
          strokeWidth="0.9"
          strokeOpacity="0.45"
          strokeLinejoin="round"
          transform={`rotate(${angle})`}
        />
      ))}
      {STAMEN_ANGLES.map((angle) => {
        const rad = (angle * Math.PI) / 180;
        const length = 30;
        const ex = Math.round(Math.sin(rad) * length * 10) / 10;
        const ey = Math.round((-3 - Math.cos(rad) * length) * 10) / 10;
        return (
          <g key={`stamen-${angle}`}>
            <path
              d={`M0 -3 Q ${ex * 0.4} ${ey * 0.55} ${ex} ${ey}`}
              fill="none"
              stroke={flower.stamen}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <ellipse
              cx={ex}
              cy={ey}
              rx="3.4"
              ry="2.1"
              fill={flower.stamenTip}
              transform={`rotate(${angle} ${ex} ${ey})`}
            />
          </g>
        );
      })}
      <circle cx="0" cy="-3" r="10" fill={flower.centerOuter} />
      <circle cx="0" cy="-3" r="4.8" fill={flower.centerInner} />
    </g>
  );
}

function RoseHead({
  flower,
  petalOffset,
}: {
  flower: FlowerPalette;
  petalOffset: number;
}) {
  const petalPath =
    "M0 16 C -34 8 -47 -20 -27 -43 C -12 -58 14 -54 21 -30 C 27 -6 16 12 0 16 Z";
  return (
    <g>
      {ROSE_OUTER_ANGLES.map((angle, index) => (
        <path
          key={`rose-outer-${angle}`}
          d={petalPath}
          fill={petalAt(flower, petalOffset + 2, index)}
          stroke={flower.petalStroke}
          strokeWidth="1.2"
          strokeLinejoin="round"
          transform={`rotate(${angle})`}
        />
      ))}
      {ROSE_OUTER_ANGLES.map((angle, index) => (
        <path
          key={`rose-mid-${angle}`}
          d={petalPath}
          fill={petalAt(flower, petalOffset + 3, index)}
          stroke={flower.petalStroke}
          strokeWidth="1"
          strokeLinejoin="round"
          transform={`rotate(${angle + 20}) scale(0.66)`}
        />
      ))}
      <path
        d="M-17 -4 C -10 -19 11 -21 16 -6 C 19 5 6 12 -3 7"
        fill="none"
        stroke={petalAt(flower, petalOffset + 4, 0)}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M-9 1 C -3 -8 8 -8 10 -1 C 11 4 4 7 -1 4"
        fill="none"
        stroke={petalAt(flower, petalOffset + 5, 0)}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </g>
  );
}

function DaisyHead({
  flower,
  petalOffset,
}: {
  flower: FlowerPalette;
  petalOffset: number;
}) {
  const dots: Array<[number, number]> = [
    [-6, -4], [5, -6], [0, 3], [8, 4], [-5, 6],
  ];
  return (
    <g>
      {DAISY_PETAL_ANGLES.map((angle, index) => (
        <ellipse
          key={`daisy-petal-${angle}`}
          cx="0"
          cy="-38"
          rx="9.5"
          ry="35"
          fill={petalAt(flower, petalOffset, index % 3)}
          stroke={flower.petalStroke}
          strokeWidth="1"
          strokeOpacity="0.55"
          transform={`rotate(${angle})`}
        />
      ))}
      <circle cx="0" cy="0" r="18" fill={flower.centerOuter} />
      <circle cx="0" cy="0" r="11" fill={flower.centerInner} />
      {dots.map(([x, y], index) => (
        <circle
          key={`daisy-dot-${index}`}
          cx={x}
          cy={y}
          r="1.7"
          fill={flower.stamenTip}
          opacity="0.85"
        />
      ))}
    </g>
  );
}

function SunflowerHead({
  flower,
  uid,
  petalOffset,
}: {
  flower: FlowerPalette;
  uid: string;
  petalOffset: number;
}) {
  const petalPath = "M0 2 C -10 -18 -9 -42 0 -60 C 9 -42 10 -18 0 2 Z";
  return (
    <g>
      {SUNFLOWER_PETAL_ANGLES.map((angle, index) => (
        <path
          key={`sun-petal-${angle}`}
          d={petalPath}
          fill={`url(#petal-outer-${uid}-${(petalOffset + index) % 6})`}
          stroke={flower.petalStroke}
          strokeWidth="1"
          strokeOpacity="0.45"
          strokeLinejoin="round"
          transform={`rotate(${angle})`}
        />
      ))}
      <circle cx="0" cy="0" r="27" fill="#7c4a21" />
      <circle cx="0" cy="0" r="19" fill="#5d3517" />
      {SUNFLOWER_SEEDS.map(([x, y], index) => (
        <circle
          key={`sun-seed-${index}`}
          cx={x}
          cy={y}
          r="1.9"
          fill={index % 2 === 0 ? "#2f1c0d" : "#a57437"}
        />
      ))}
    </g>
  );
}

function TulipHead({
  flower,
  petalOffset,
}: {
  flower: FlowerPalette;
  petalOffset: number;
}) {
  const sidePath =
    "M0 32 C -24 22 -30 -16 -12 -44 C -4 -20 2 6 0 32 Z";
  const centerPath =
    "M0 36 C -21 28 -27 -14 -12 -48 C -5 -58 5 -58 12 -48 C 27 -14 21 28 0 36 Z";
  return (
    <g>
      <path
        d={sidePath}
        fill={petalAt(flower, petalOffset + 1, 0)}
        stroke={flower.petalStroke}
        strokeWidth="1.1"
        strokeLinejoin="round"
        transform="rotate(-26)"
      />
      <path
        d={sidePath}
        fill={petalAt(flower, petalOffset + 2, 0)}
        stroke={flower.petalStroke}
        strokeWidth="1.1"
        strokeLinejoin="round"
        transform="rotate(26) scale(-1 1)"
      />
      <path
        d={centerPath}
        fill={petalAt(flower, petalOffset, 0)}
        stroke={flower.petalStroke}
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M0 -44 C -3 -24 -3 0 0 28 M0 -44 C 3 -24 3 0 0 28"
        fill="none"
        stroke="#ffffff"
        strokeOpacity="0.35"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </g>
  );
}

function FlowerHead({
  item,
  flower,
  uid,
}: {
  item: BouquetItem;
  flower: FlowerPalette;
  uid: string;
}) {
  switch (item.kind) {
    case "lily":
      return <LilyHead flower={flower} uid={uid} petalOffset={item.petalOffset} />;
    case "rose":
      return <RoseHead flower={flower} petalOffset={item.petalOffset} />;
    case "daisy":
      return <DaisyHead flower={flower} petalOffset={item.petalOffset} />;
    case "sunflower":
      return <SunflowerHead flower={flower} uid={uid} petalOffset={item.petalOffset} />;
    case "tulip":
      return <TulipHead flower={flower} petalOffset={item.petalOffset} />;
  }
}

function StemLeaf({
  x,
  y,
  side,
  delay,
  reduce,
  flower,
}: {
  x: number;
  y: number;
  side: "left" | "right";
  delay: number;
  reduce: boolean;
  flower: FlowerPalette;
}) {
  const leafPath = "M0 0 C 26 -6 44 -26 46 -52 C 22 -44 4 -24 0 0 Z";
  const veinPath = "M3 -4 C 16 -16 28 -30 40 -46";
  return (
    <g transform={`translate(${x} ${y})`}>
      <motion.g
        initial={{ scale: 0.15, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={
          reduce
            ? { duration: 0.01 }
            : { delay, type: "spring", stiffness: 150, damping: 13 }
        }
        style={{
          transformBox: "fill-box",
          transformOrigin: side === "right" ? "left bottom" : "right bottom",
        }}
      >
        <g transform={side === "left" ? "scale(-1 1)" : undefined}>
          <path d={leafPath} fill={flower.leaf} />
          <path
            d={veinPath}
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.25"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      </motion.g>
    </g>
  );
}

const BOUQUET_SPARKS = [
  { x: 92, y: 88, size: 1, delay: 1.5, colorIndex: 0 },
  { x: 348, y: 82, size: 0.9, delay: 1.9, colorIndex: 1 },
  { x: 220, y: 46, size: 1.1, delay: 2.2, colorIndex: 0 },
  { x: 150, y: 118, size: 0.75, delay: 2.0, colorIndex: 2 },
  { x: 292, y: 120, size: 0.8, delay: 2.4, colorIndex: 1 },
  { x: 60, y: 232, size: 0.65, delay: 2.6, colorIndex: 3 },
  { x: 382, y: 240, size: 0.65, delay: 2.3, colorIndex: 2 },
  { x: 196, y: 176, size: 0.55, delay: 2.8, colorIndex: 0 },
];

const flowerColors = {
  rose: { petals: ["#ffc8d2", "#ef8296", "#d44866", "#af3552", "#e85c76", "#ffa1b0"], petalStroke: "#a63351" },
  tulip: { petals: ["#ffdb9e", "#ff9767", "#f3785e", "#ee6453", "#ffbb7a", "#ffd19c"], petalStroke: "#da6947" },
  lily: { petals: ["#fff9f1", "#faf2ff", "#ecdeff", "#d7b6ee", "#f4ddff", "#fff8ff"], petalStroke: "#ae80c1" },
};

export function BouquetArt({ vibeId, flower: palette, featuredFlower, label, reduce = true }: {
  label?: string;
  vibeId: VibeId;
  flower: VibeColors["flower"];
  featuredFlower?: FeaturedFlower | null;
  reduce?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const flower = featuredFlower ? { ...palette, ...flowerColors[featuredFlower] } : palette;
  const bouquet = bouquetFor(vibeId);
  if (featuredFlower) {
    for (const item of bouquet) item.kind = featuredFlower;
  }
  return (
        <svg
          className="bloom-svg"
          viewBox="0 0 440 560"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={label}
          aria-hidden={!label}
        >
          <defs>
            <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={flower.centerOuter} stopOpacity="0.38" />
              <stop offset="55%" stopColor={flower.petals[0]} stopOpacity="0.16" />
              <stop offset="100%" stopColor={flower.petals[0]} stopOpacity="0" />
            </radialGradient>
            {flower.petals.map((_, index) => (
              <linearGradient
                key={`petal-outer-${index}`}
                id={`petal-outer-${uid}-${index}`}
                x1="0"
                y1="1"
                x2="0"
                y2="0"
              >
                <stop offset="0%" stopColor={flower.petals[index]} />
                <stop offset="55%" stopColor={flower.petals[index]} />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.96" />
              </linearGradient>
            ))}
            {flower.petals.map((_, index) => (
              <linearGradient
                key={`petal-inner-${index}`}
                id={`petal-inner-${uid}-${index}`}
                x1="0"
                y1="1"
                x2="0"
                y2="0"
              >
                <stop
                  offset="0%"
                  stopColor={flower.petals[(index + 2) % flower.petals.length]}
                />
                <stop
                  offset="60%"
                  stopColor={flower.petals[(index + 2) % flower.petals.length]}
                />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.98" />
              </linearGradient>
            ))}
          </defs>

          {/* Whole bouquet sways gently, anchored at the tied stems */}
          <motion.g
            animate={reduce ? undefined : { rotate: [0, 0.8, 0, -0.7, 0] }}
            transition={{
              delay: 3.2,
              duration: 9,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ transformOrigin: "220px 548px", transformBox: "view-box" }}
          >
            <motion.circle
              cx="220"
              cy="240"
              r="200"
              fill={`url(#glow-${uid})`}
              initial={{ opacity: 0, scale: 0.55 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={
                reduce
                  ? { duration: 0.01 }
                  : { delay: 0.7, duration: 1.8, ease: "easeOut" }
              }
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />

            {/* Stems draw upwards, each arriving just before its head pops */}
            {bouquet.map((item) => (
              <motion.path
                key={`stem-${item.id}`}
                className="bloom-stem"
                d={stemPathFor(item)}
                fill="none"
                stroke={flower.stem}
                strokeWidth={item.stemWidth}
                strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0.4 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={
                  reduce
                    ? { duration: 0.01 }
                    : {
                        delay: Math.max(0, item.popDelay - 0.55),
                        duration: 0.55,
                        ease: "easeInOut",
                      }
                }
              />
            ))}

            {/* Leaves along the stems */}
            {bouquet.map((item) => {
              const point = pointOnStem(item, 0.58);
              return (
                <StemLeaf
                  key={`leaf-${item.id}`}
                  x={point.x}
                  y={point.y}
                  side={item.x < BUNDLE.x ? "left" : "right"}
                  delay={item.popDelay - 0.15}
                  reduce={reduce}
                  flower={flower}
                />
              );
            })}

            {/* Ribbon tying the bouquet */}
            <motion.g
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={
                reduce
                  ? { duration: 0.01 }
                  : {
                      delay: 2.35,
                      type: "spring",
                      stiffness: 180,
                      damping: 13,
                    }
              }
              style={{
                transformBox: "fill-box",
                transformOrigin: "center center",
              }}
            >
              <g transform="translate(220 536)">
                <path
                  d="M0 0 C -22 -14 -40 -10 -44 2 C -34 12 -12 10 0 0 Z"
                  fill={flower.centerOuter}
                  transform="rotate(-14)"
                />
                <path
                  d="M0 0 C 22 -14 40 -10 44 2 C 34 12 12 10 0 0 Z"
                  fill={flower.centerOuter}
                  transform="rotate(14)"
                />
                <circle cx="0" cy="0" r="7" fill={flower.centerInner} />
              </g>
            </motion.g>

            {/* Heads pop in one by one */}
            {bouquet.map((item) => (
              <g
                key={`head-${item.id}`}
                className="bloom-head"
                data-kind={item.kind}
                transform={`translate(${item.x} ${item.y}) rotate(${item.tilt}) scale(${item.scale})`}
              >
                <motion.g
                  initial={{ scale: 0, opacity: 0, rotate: -10 }}
                  animate={{ scale: 1, opacity: 1, rotate: 0 }}
                  transition={
                    reduce
                      ? { duration: 0.01 }
                      : {
                          delay: item.popDelay,
                          type: "spring",
                          stiffness: 170,
                          damping: 12,
                        }
                  }
                  style={{
                    transformBox: "fill-box",
                    transformOrigin: "center center",
                  }}
                >
                  <FlowerHead item={item} flower={flower} uid={uid} />
                </motion.g>
              </g>
            ))}

            {/* Twinkling sparks around the bouquet */}
            {BOUQUET_SPARKS.map((spark, index) => (
              <g
                key={`spark-${index}`}
                className="bloom-spark"
                style={{ animationDelay: `${spark.delay}s` }}
                transform={`translate(${spark.x} ${spark.y}) scale(${spark.size})`}
              >
                <path
                  d="M0 -9 C 1.4 -3.2 3.2 -1.4 9 0 C 3.2 1.4 1.4 3.2 0 9 C -1.4 3.2 -3.2 1.4 -9 0 C -3.2 -1.4 -1.4 -3.2 0 -9 Z"
                  fill={
                    spark.colorIndex === 0
                      ? flower.centerOuter
                      : spark.colorIndex === 1
                        ? flower.petals[0]
                        : spark.colorIndex === 2
                          ? flower.petals[1]
                          : flower.centerInner
                  }
                  opacity="0.9"
                />
              </g>
            ))}
          </motion.g>
        </svg>
  );
}

interface BloomingFlowerProps extends FlowerGift {
  copy: VibeCopy;
  flower: VibeColors["flower"];
  vibeId: VibeId;
  recipientName: string;
  photos: WishPhoto[];
  booth?: BoothSettings | null;
  hasSong: boolean;
  onComplete: () => void;
  onBack?: () => void;
  onReplay: () => void;
}

export default function BloomingFlower({
  copy,
  flower,
  vibeId,
  recipientName,
  featuredFlower,
  flowerNote,
  photos,
  booth,
  hasSong,
  onComplete,
  onBack,
  onReplay,
}: BloomingFlowerProps) {
  const [bloomDone, setBloomDone] = useState(false);
  const reduceMotion = useReducedMotion();
  const reduce = !!reduceMotion;

  useEffect(() => {
    const timer = window.setTimeout(
      () => setBloomDone(true),
      reduce ? 150 : 3400,
    );
    return () => window.clearTimeout(timer);
  }, [reduce]);

  return (
    <div
      className={`blooming-flower-container${hasSong ? "" : " blooming-flower-container--finale"}`}
    >
      <FloatingPhotos photos={photos} booth={booth} visible={bloomDone} />
      <div className="bloom-stage">
        <BouquetArt
          vibeId={vibeId}
          flower={flower}
          featuredFlower={featuredFlower}
          label={hasSong ? copy.songTitle : copy.somethingSpecial}
          reduce={reduce}
        />
      </div>

      {flowerNote && bloomDone && <p className="bloom-note">{flowerNote}</p>}
      {!hasSong && bloomDone && (
        <div className="bloom-closing">
          <h2 className="bloom-closing__title">
            {copy.closingTitle.replace("{name}", recipientName)}
          </h2>
          {copy.closingLines.map((line, index) => (
            <p key={index}>{line.replace("{name}", recipientName)}</p>
          ))}
        </div>
      )}

      <div className="bloom-actions">
        <motion.button
          className="last-wish-btn"
          initial={{ opacity: 0, y: 20 }}
          animate={bloomDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={reduce ? { duration: 0 } : { duration: 0.8 }}
          onClick={hasSong ? onComplete : onReplay}
          disabled={!bloomDone}
        >
          {hasSong ? copy.lastWish : copy.replay}
        </motion.button>
        <motion.button
          className="back-btn"
          initial={{ opacity: 0, y: 20 }}
          animate={bloomDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={
            reduce ? { duration: 0 } : { duration: 0.6, delay: 0.08 }
          }
          onClick={onBack}
          disabled={!bloomDone}
        >
          {copy.backToWish}
        </motion.button>
      </div>
    </div>
  );
}
