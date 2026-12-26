"use client";

import { useEffect, useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import type { VibeColors, VibeCopy } from "../lib/vibes";
import "./BloomingFlower.scss";

const OUTER_ANGLES = [0, 60, 120, 180, 240, 300];
const INNER_ANGLES = [30, 90, 150, 210, 270, 330];
const STAMEN_ANGLES = [-56, -28, 0, 28, 56];

const SPARKS = [
  { x: 46, y: -128, size: 1.1, delay: 0.2, colorIndex: 0 },
  { x: -62, y: -92, size: 0.85, delay: 0.9, colorIndex: 2 },
  { x: 74, y: -52, size: 0.7, delay: 1.4, colorIndex: 1 },
  { x: -40, y: -168, size: 0.75, delay: 1.8, colorIndex: 3 },
  { x: 8, y: -188, size: 0.95, delay: 0.6, colorIndex: 0 },
  { x: -88, y: -30, size: 0.6, delay: 2.1, colorIndex: 2 },
  { x: 96, y: -108, size: 0.65, delay: 1.1, colorIndex: 1 },
];

function outerPetalVariants(angle: number, index: number, reduce: boolean): Variants {
  return {
    hidden: { scale: 0.06, opacity: 0, rotate: angle - 26 },
    visible: {
      scale: 1,
      opacity: 1,
      rotate: angle,
      transition: reduce
        ? { duration: 0.01 }
        : {
            delay: 1.05 + index * 0.085,
            type: "spring",
            stiffness: 58,
            damping: 12,
            mass: 0.9,
          },
    },
  };
}

function innerPetalVariants(angle: number, index: number, reduce: boolean): Variants {
  return {
    hidden: { scale: 0.05, opacity: 0, rotate: angle - 18 },
    visible: {
      scale: 1,
      opacity: 0.97,
      rotate: angle,
      transition: reduce
        ? { duration: 0.01 }
        : {
            delay: 1.55 + index * 0.07,
            type: "spring",
            stiffness: 72,
            damping: 13,
            mass: 0.8,
          },
    },
  };
}

interface BloomingFlowerProps {
  copy: VibeCopy;
  flower: VibeColors["flower"];
  onComplete: () => void;
  onBack?: () => void;
}

export default function BloomingFlower({
  copy,
  flower,
  onComplete,
  onBack,
}: BloomingFlowerProps) {
  const [bloomDone, setBloomDone] = useState(false);
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setTimeout(
      () => setBloomDone(true),
      reduceMotion ? 700 : 3300,
    );
    return () => window.clearTimeout(timer);
  }, [reduceMotion]);

  const outerPath =
    "M0 7 C -30 -4 -46 -56 -27 -103 C -14 -129 14 -129 27 -103 C 46 -56 30 -4 0 7 Z";
  const innerPath =
    "M0 5 C -20 -3 -28 -40 -16 -77 C -8 -95 8 -95 16 -77 C 28 -40 20 -3 0 5 Z";

  return (
    <div className="blooming-flower-container">
      <div className="bloom-stage">
        <svg
          className="bloom-svg"
          viewBox="0 0 240 560"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={copy.songTitle}
        >
          <defs>
            <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={flower.centerOuter} stopOpacity="0.4" />
              <stop offset="55%" stopColor={flower.petals[0]} stopOpacity="0.18" />
              <stop offset="100%" stopColor={flower.petals[0]} stopOpacity="0" />
            </radialGradient>
            {OUTER_ANGLES.map((_, index) => (
              <linearGradient
                key={`petal-outer-${index}`}
                id={`petal-outer-${uid}-${index}`}
                x1="0"
                y1="1"
                x2="0"
                y2="0"
              >
                <stop offset="0%" stopColor={flower.petals[index]} />
                <stop offset="52%" stopColor={flower.petals[index]} />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.96" />
              </linearGradient>
            ))}
            {INNER_ANGLES.map((_, index) => (
              <linearGradient
                key={`petal-inner-${index}`}
                id={`petal-inner-${uid}-${index}`}
                x1="0"
                y1="1"
                x2="0"
                y2="0"
              >
                <stop offset="0%" stopColor={flower.petals[(index + 2) % 6]} />
                <stop offset="60%" stopColor={flower.petals[(index + 2) % 6]} />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.98" />
              </linearGradient>
            ))}
          </defs>

          {/* Whole plant: gentle idle sway anchored at the base of the stem */}
          <motion.g
            animate={
              reduceMotion ? undefined : { rotate: [0, 1.1, 0, -0.9, 0] }
            }
            transition={{
              delay: 2.8,
              duration: 9,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ transformOrigin: "120px 548px", transformBox: "view-box" }}
          >
            {/* Soft aura behind the bloom */}
            <motion.circle
              cx="120"
              cy="228"
              r="150"
              fill={`url(#glow-${uid})`}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0.01 }
                  : { delay: 1.0, duration: 1.8, ease: "easeOut" }
              }
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />

            {/* Stem drawn upwards */}
            <motion.path
              d="M120 550 C115 474 125 376 120 252"
              fill="none"
              stroke={flower.stem}
              strokeWidth="7"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0.35 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0.01 }
                  : { duration: 1.45, ease: "easeInOut" }
              }
            />
            {/* Stem highlight */}
            <motion.path
              d="M118 542 C114 472 123 380 118.5 268"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.22"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0.01 }
                  : { delay: 0.5, duration: 1.2, ease: "easeInOut" }
              }
            />

            {/* Leaves */}
            <motion.g
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0.01 }
                  : {
                      delay: 0.85,
                      duration: 0.85,
                      ease: [0.34, 1.56, 0.64, 1],
                    }
              }
              style={{
                transformBox: "fill-box",
                transformOrigin: "left bottom",
              }}
            >
              <path
                d="M120 438 C150 428 176 398 174 362 C146 374 128 402 120 438 Z"
                fill={flower.leaf}
              />
              <path
                d="M122 432 C142 414 160 392 170 368"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.25"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </motion.g>
            <motion.g
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={
                reduceMotion
                  ? { duration: 0.01 }
                  : {
                      delay: 1.1,
                      duration: 0.85,
                      ease: [0.34, 1.56, 0.64, 1],
                    }
              }
              style={{
                transformBox: "fill-box",
                transformOrigin: "right bottom",
              }}
            >
              <path
                d="M120 404 C92 394 68 366 66 330 C92 342 112 370 120 404 Z"
                fill={flower.leaf}
              />
              <path
                d="M118 398 C98 380 82 356 72 336"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.25"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </motion.g>

            {/* Bloom head */}
            <g transform="translate(120 250)">
              {/* Outer petals */}
              {OUTER_ANGLES.map((angle, index) => (
                <motion.path
                  key={`outer-${angle}`}
                  d={outerPath}
                  fill={`url(#petal-outer-${uid}-${index})`}
                  stroke={flower.petalStroke}
                  strokeWidth="1.1"
                  strokeOpacity="0.5"
                  strokeLinejoin="round"
                  variants={outerPetalVariants(angle, index, !!reduceMotion)}
                  initial="hidden"
                  animate="visible"
                  style={{
                    transformBox: "fill-box",
                    transformOrigin: "center bottom",
                  }}
                />
              ))}

              {/* Inner petals */}
              {INNER_ANGLES.map((angle, index) => (
                <motion.path
                  key={`inner-${angle}`}
                  d={innerPath}
                  fill={`url(#petal-inner-${uid}-${index})`}
                  stroke={flower.petalStroke}
                  strokeWidth="0.9"
                  strokeOpacity="0.45"
                  strokeLinejoin="round"
                  variants={innerPetalVariants(angle, index, !!reduceMotion)}
                  initial="hidden"
                  animate="visible"
                  style={{
                    transformBox: "fill-box",
                    transformOrigin: "center bottom",
                  }}
                />
              ))}

              {/* Stamens: filaments + anthers */}
              {STAMEN_ANGLES.map((angle, index) => {
                const rad = (angle * Math.PI) / 180;
                const length = 36 + (index % 2 === 0 ? 5 : 0);
                const ex = Math.round(Math.sin(rad) * length * 10) / 10;
                const ey = Math.round((-4 - Math.cos(rad) * length) * 10) / 10;
                const cx = Math.round(ex * 0.35 * 10) / 10;
                const cy = Math.round((-4 + ey) * 0.55 * 10) / 10;
                return (
                  <g key={`stamen-${angle}`}>
                    <motion.path
                      d={`M0 -4 Q ${cx} ${cy} ${ex} ${ey}`}
                      fill="none"
                      stroke={flower.stamen}
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : {
                              delay: 2.05 + index * 0.07,
                              duration: 0.45,
                              ease: "easeOut",
                            }
                      }
                    />
                    <motion.ellipse
                      cx={ex}
                      cy={ey}
                      rx="3.8"
                      ry="2.4"
                      fill={flower.stamenTip}
                      transform={`rotate(${angle} ${ex} ${ey})`}
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={
                        reduceMotion
                          ? { duration: 0.01 }
                          : {
                              delay: 2.4 + index * 0.07,
                              duration: 0.3,
                              ease: "easeOut",
                            }
                      }
                      style={{
                        transformBox: "fill-box",
                        transformOrigin: "center",
                      }}
                    />
                  </g>
                );
              })}

              {/* Pistil */}
              <motion.circle
                cx="0"
                cy="-4"
                r="11.5"
                fill={flower.centerOuter}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={
                  reduceMotion
                    ? { duration: 0.01 }
                    : {
                        delay: 2.25,
                        type: "spring",
                        stiffness: 160,
                        damping: 12,
                      }
                }
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
              />
              <motion.circle
                cx="0"
                cy="-4"
                r="5.5"
                fill={flower.centerInner}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={
                  reduceMotion
                    ? { duration: 0.01 }
                    : {
                        delay: 2.45,
                        type: "spring",
                        stiffness: 200,
                        damping: 13,
                      }
                }
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
              />

              {/* Twinkling pollen sparks around the bloom */}
              {SPARKS.map((spark, index) => (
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
            </g>
          </motion.g>
        </svg>
      </div>

      <div className="bloom-actions">
        <motion.button
          className="last-wish-btn"
          initial={{ opacity: 0, y: 20 }}
          animate={bloomDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.8 }}
          onClick={onComplete}
          style={{ pointerEvents: bloomDone ? "auto" : "none" }}
        >
          {copy.lastWish}
        </motion.button>
        <motion.button
          className="back-btn"
          initial={{ opacity: 0, y: 20 }}
          animate={bloomDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.6, delay: 0.08 }}
          onClick={() => {
            if (onBack) onBack();
          }}
          style={{ pointerEvents: bloomDone ? "auto" : "none" }}
        >
          {copy.backToWish}
        </motion.button>
      </div>
    </div>
  );
}
