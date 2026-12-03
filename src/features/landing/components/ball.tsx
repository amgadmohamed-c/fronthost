"use client";

import { useId } from "react";
import { cn } from "@/shared/lib/cn";

const centre = [0, 1, 2, 3, 4].map((k) => {
  const a = ((-90 + k * 72) * Math.PI) / 180;
  return [Math.cos(a) * 15, Math.sin(a) * 15] as const;
});
const patches = [0, 1, 2, 3, 4].map((k) => {
  const a = ((-54 + k * 72) * Math.PI) / 180;
  const cx = Math.cos(a) * 49;
  const cy = Math.sin(a) * 49;
  return [0, 1, 2, 3, 4]
    .map((j) => {
      const b = a + Math.PI + ((j * 72) * Math.PI) / 180;
      return `${(cx + Math.cos(b) * 13).toFixed(2)},${(cy + Math.sin(b) * 13).toFixed(2)}`;
    })
    .join(" ");
});
const r2 = (n: number) => n.toFixed(2);

/** Flat classic football. Decorative; colour via currentColor for the panels. */
export function Ball({ className }: { className?: string }) {
  // unique per instance: a shared id would resolve to a hidden copy (static stop balls) and clip every patch away
  const clip = `ball-clip-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden className={cn("block size-full", className)}>
      <defs>
        <clipPath id={clip}>
          <circle r="46" />
        </clipPath>
      </defs>
      <circle r="46" fill="#fff" />
      <g clipPath={`url(#${clip})`} fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
        <polygon points={centre.map(([x, y]) => `${r2(x)},${r2(y)}`).join(" ")} />
        {patches.map((p, i) => (
          <polygon key={i} points={p} />
        ))}
        {centre.map(([x, y], i) => (
          <line key={i} x1={r2(x)} y1={r2(y)} x2={r2(x * 2.2)} y2={r2(y * 2.2)} fill="none" strokeWidth="2.5" />
        ))}
      </g>
      <circle r="46" fill="none" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}
