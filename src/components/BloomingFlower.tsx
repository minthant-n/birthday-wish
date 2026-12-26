"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { Variants } from "framer-motion";
import type { VibeCopy } from "../lib/vibes";
import "./BloomingFlower.scss";

const stemVariants: Variants = {
  hidden: { scaleY: 0 },
  visible: {
    scaleY: 1,
    transition: { duration: 1.8, ease: "easeInOut" },
  },
};

const leafVariants = (side: "left" | "right"): Variants => ({
  hidden: { scale: 0, rotate: side === "left" ? 45 : -45, opacity: 0 },
  visible: {
    scale: 1,
    opacity: 1,
    transition: { delay: 1, duration: 0.8, ease: "easeOut" },
  },
});

const flowerHeadVariants: Variants = {
  hidden: { scale: 0, opacity: 0 },
  visible: {
    scale: 1,
    opacity: 1,
    transition: { delay: 1.6, duration: 0.8, ease: "easeOut" },
  },
};

const petalVariants = (angle: number, index: number): Variants => ({
  hidden: { scale: 0, rotate: angle },
  visible: {
    scale: 1,
    rotate: angle,
    transition: {
      delay: 2 + index * 0.1,
      duration: 1.8,
      ease: [0.34, 1.56, 0.64, 1],
    },
  },
});

const STAMEN_ANGLES = [0, 60, 120, 180, 240, 300];

interface BloomingFlowerProps {
  copy: VibeCopy;
  onComplete: () => void;
  onBack?: () => void;
}

export default function BloomingFlower({
  copy,
  onComplete,
  onBack,
}: BloomingFlowerProps) {
  const [bloomDone, setBloomDone] = useState(false);
  const petalAngles = [0, 60, 120, 180, 240, 300];
  const petalColors = [
    "#fff0f3",
    "#ffe4e9",
    "#ffd6e0",
    "#ffcad4",
    "#ffc0cb",
    "#ffe4e9",
  ];

  return (
    <div className="blooming-flower-container">
      <svg
        width="340"
        height="500"
        viewBox="0 0 200 460"
        style={{ overflow: "visible" }}
      >
        {/* Main Stem */}
        <motion.line
          x1="100"
          y1="420"
          x2="100"
          y2="200"
          stroke="#4a704f"
          strokeWidth="8"
          strokeLinecap="round"
          variants={stemVariants}
          initial="hidden"
          animate="visible"
          style={{ transformBox: "fill-box", transformOrigin: "center bottom" }}
        />

        {/* Side Leaves */}
        <motion.path
          d="M 100 340 Q 130 330, 140 300 Q 110 310, 100 340"
          fill="#5d8a66"
          variants={leafVariants("right")}
          initial="hidden"
          animate="visible"
          style={{ transformBox: "fill-box", transformOrigin: "left bottom" }}
        />
        <motion.path
          d="M 100 360 Q 70 350, 60 320 Q 90 330, 100 360"
          fill="#5d8a66"
          variants={leafVariants("left")}
          initial="hidden"
          animate="visible"
          style={{ transformBox: "fill-box", transformOrigin: "right bottom" }}
        />

        {/* Lily Head */}
        <motion.g
          variants={flowerHeadVariants}
          initial="hidden"
          animate="visible"
          onAnimationComplete={() => setBloomDone(true)}
          style={{
            transformBox: "fill-box",
            transformOrigin: "center center",
          }}
        >
          <g transform="translate(100, 200)">
            {petalAngles.map((angle, index) => (
              <motion.path
                key={index}
                // Elegant Lily Petal Shape
                d="M 0 0 C -22 -45, -15 -95, 0 -125 C 15 -95, 22 -45, 0 0"
                fill={petalColors[index]}
                stroke="#f8bbd0"
                strokeWidth="1"
                variants={petalVariants(angle, index)}
                initial="hidden"
                animate="visible"
                style={{
                  transformBox: "fill-box",
                  transformOrigin: "center bottom",
                }}
              />
            ))}

            {/* Layered Center */}
            <motion.circle
              cx="0"
              cy="-5"
              r="14"
              fill="#f4c38c"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{
                delay: 3.2,
                duration: 0.6,
                ease: [0.34, 1.56, 0.64, 1],
              }}
              style={{
                transformBox: "fill-box",
                transformOrigin: "center center",
              }}
            />
            <motion.circle
              cx="0"
              cy="-5"
              r="8"
              fill="#c9a96e"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 3.4, duration: 0.5 }}
              style={{
                transformBox: "fill-box",
                transformOrigin: "center center",
              }}
            />

            {/* Detailed Stamens */}
            {STAMEN_ANGLES.map((a, i) => (
              <g key={`stamen-group-${i}`}>
                <motion.line
                  x1="0"
                  y1="-5"
                  x2={Math.round(Math.sin((a * Math.PI) / 180) * 25)}
                  y2={Math.round(-5 - Math.cos((a * Math.PI) / 180) * 25)}
                  stroke="#e8c97a"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  transition={{ delay: 3.6 + i * 0.08, duration: 0.5 }}
                  style={{
                    transformBox: "fill-box",
                    transformOrigin: "center bottom",
                  }}
                />
                <motion.circle
                  cx={Math.round(Math.sin((a * Math.PI) / 180) * 25)}
                  cy={Math.round(-5 - Math.cos((a * Math.PI) / 180) * 25)}
                  r="3"
                  fill="#d4a040"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    delay: 4 + i * 0.08,
                    duration: 0.3,
                    ease: "easeOut",
                  }}
                  style={{
                    transformBox: "fill-box",
                    transformOrigin: "center center",
                  }}
                />
              </g>
            ))}
          </g>
        </motion.g>
      </svg>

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
