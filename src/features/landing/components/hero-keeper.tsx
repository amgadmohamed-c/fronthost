"use client";

import { forwardRef } from "react";

export type Side = "L" | "C" | "R";
/** What the penalty game needs from a keeper (Rive or the SVG stand-in). */
export interface KeeperApi {
  dive: (side: Side, instant?: boolean) => void;
  /** 0-100 across the goal mouth */
  look: (x: number) => void;
  reset: () => void;
}

// Illustration palette, mirrored from rive/hero-keeper/generate.py (the .riv art), like auth's KeeperFallback.
const K = { skin: "#E2AE86", shade: "#CB916A", night: "#0E2A1D", kit: "#C77C1A", kitLight: "#E09A3E", glove: "#1F7A4D", ink: "#111613" };
/** Rive rig origin in stage units (600 x 520): artboard 720x320 → x 60..540, y 65..278, Sway at (360,199) × 0.67. */
export const KEEPER_ORIGIN = { x: 300, y: 197.7, scale: 0.447 } as const;

const r = (cx: number, cy: number, w: number, h: number, rx: number, fill: string) => (
  <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={rx} fill={fill} />
);

function Arm({ side }: { side: -1 | 1 }) {
  return (
    <g transform={`translate(${58 * side} -18) rotate(${-54.4 * side})`}>
      {r(0, 16, 30, 48, 14, K.kit)}
      {r(0, 44, 22, 34, 10, K.skin)}
      {r(0, 62, 36, 12, 5, "#fff")}
      {r(0, 86, 48, 50, 20, K.glove)}
    </g>
  );
}

/**
 * Static SVG goalkeeper in the Rive rig's ready pose, drawn in stage units. Shown for reduced motion,
 * while the Rive runtime loads, or if it fails; the game dives it with GSAP (`svgKeeper`).
 */
export const KeeperFigure = forwardRef<SVGGElement, { hidden?: boolean }>(function KeeperFigure({ hidden }, ref) {
  const { x, y, scale } = KEEPER_ORIGIN;
  return (
    <g ref={ref} visibility={hidden ? "hidden" : undefined}>
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <ellipse cx="0" cy="172" rx="95" ry="11" fill="#000" fillOpacity="0.25" />
        {[-1, 1].map((s) => (
          <g key={s}>
            {r(29 * s, 124, 24, 50, 8, K.skin)}
            {r(30 * s, 146, 26, 32, 6, K.kit)}
            <ellipse cx={34 * s} cy="164" rx="23" ry="9" fill={K.ink} />
          </g>
        ))}
        {r(0, 92, 112, 40, 12, K.night)}
        <Arm side={-1} />
        <Arm side={1} />
        {r(0, 22, 124, 120, 40, K.kit)}
        {r(0, -6, 124, 14, 0, K.kitLight)}
        {r(0, 26, 20, 34, 4, K.night)}
        <ellipse cx="0" cy="-36" rx="22" ry="8" fill={K.night} />
        <g transform="translate(0 -85)">
          <ellipse cx="-50" cy="4" rx="10" ry="12" fill={K.shade} />
          <ellipse cx="50" cy="4" rx="10" ry="12" fill={K.shade} />
          <ellipse cx="0" cy="0" rx="52" ry="50" fill={K.skin} />
          <path d="M-55 -2 C-55 -40 55 -40 55 -2 C30 -24 -30 -24 -55 -2 Z" fill={K.night} />
          <ellipse cx="-18" cy="-2" rx="11.5" ry="12" fill="#fff" />
          <ellipse cx="18" cy="-2" rx="11.5" ry="12" fill="#fff" />
          <circle cx="-18" cy="-1" r="5.5" fill={K.ink} />
          <circle cx="18" cy="-1" r="5.5" fill={K.ink} />
          <path d="M-10 22 H10" stroke={K.ink} strokeWidth="4" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
});
