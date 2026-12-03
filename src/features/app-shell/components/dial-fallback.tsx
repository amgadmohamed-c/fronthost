"use client";

import { useEffect, useRef } from "react";
import { DIAL, type DialOrientation } from "../domain/dial";
import type { DialStore } from "./dial-store";

const S = DIAL.size;
const C = S / 2;

/**
 * Static SVG twin of the Rive dial (reduced motion, while Rive loads, or if it fails). Same geometry;
 * the wheel group follows the store so ticks still turn under the finger. Icons come from the nav links.
 */
export function DialFallback({ orientation, store, items }: { orientation: DialOrientation; store: DialStore; items: number }) {
  const g = DIAL[orientation];
  const wheel = useRef<SVGGElement>(null);

  useEffect(
    () =>
      store.subscribe((f) => {
        wheel.current?.setAttribute("transform", `rotate(${-f.angle * g.stepDeg} ${C} ${C})`);
      }),
    [store, g.stepDeg],
  );

  const disc = DIAL.disc;
  const hub = orientation === "side" ? 96 : 170;
  const ticks: string[] = [];
  for (let k = -6; k <= 2 * (items - 1) + 6; k++) {
    const a = ((g.slotDeg + (k * g.stepDeg) / 2) * Math.PI) / 180;
    const major = k % 2 === 0 && k >= 0 && k / 2 < items;
    const r1 = disc - 8;
    const r0 = r1 - (major ? 16 : 9);
    const f = (n: number) => n.toFixed(2); // fixed precision: server and browser Math.cos differ in the last digit
    ticks.push(`M${f(C + r0 * Math.cos(a))} ${f(C + r0 * Math.sin(a))}L${f(C + r1 * Math.cos(a))} ${f(C + r1 * Math.sin(a))}`);
  }
  const slot = (g.slotDeg * Math.PI) / 180;
  const wx = Math.round(C + g.ring * Math.cos(slot));
  const wy = Math.round(C + g.ring * Math.sin(slot));

  return (
    <svg viewBox={`0 0 ${S} ${S}`} aria-hidden className="absolute inset-0 size-full">
      <circle cx={C} cy={C} r={disc} fill="var(--color-elevated)" stroke="var(--color-line)" strokeWidth="2" />
      <circle cx={C} cy={C} r={disc - 30} fill="none" stroke="var(--color-line)" strokeWidth="1.5" />
      <rect x={wx - 29} y={wy - 29} width="58" height="58" rx="18" fill="var(--color-accent-soft)" />
      <g ref={wheel}>
        <circle cx={C} cy={C} r={hub} fill="var(--color-pitch)" />
        <g fill="none" stroke="var(--color-pitch-line)" strokeWidth="2">
          <circle cx={C} cy={C} r={hub * 0.625} />
          <path d={`M${C - hub} ${C}H${C + hub}`} />
        </g>
        <circle cx={C} cy={C} r="4" fill="var(--color-pitch-line)" />
        <path d={ticks.join("")} stroke="var(--color-line-strong)" strokeWidth="2" strokeLinecap="round" />
      </g>
      <g transform={`translate(${Math.round(C + (disc - 2) * Math.cos(slot))} ${Math.round(C + (disc - 2) * Math.sin(slot))}) rotate(${g.slotDeg})`}>
        <path d="M0 -9 L0 9 L-13 0 Z" fill="var(--color-primary)" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
