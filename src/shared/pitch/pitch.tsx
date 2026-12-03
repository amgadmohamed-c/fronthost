import { useId } from "react";
import { cn } from "@/shared/lib/cn";
import { PITCH } from "./formation";

const { w: W, h: H } = PITCH;
const MID = H / 2;

/**
 * Compact five-a-side pitch (50 x 70 units, attacking upward): D-shaped goal areas, no penalty boxes.
 * `draw` animates every marking in once via pathLength + stroke-dashoffset (CSS only, reduced-motion aware).
 * Strokes scale with the pitch (no non-scaling-stroke: Chrome breaks pathLength dashes with it); `lineWidth` is in pitch units.
 */
export function Pitch({ draw = true, className, drawDelayMs = 0, lineWidth = 0.22 }: { draw?: boolean; className?: string; drawDelayMs?: number; lineWidth?: number }) {
  const id = useId().replace(/:/g, "");
  const lines: { el: "rect" | "line" | "circle" | "path"; props: Record<string, number | string> }[] = [
    { el: "rect", props: { x: 2, y: 2, width: W - 4, height: H - 4, rx: 1.5 } },
    { el: "line", props: { x1: 2, y1: MID, x2: W - 2, y2: MID } },
    { el: "circle", props: { cx: W / 2, cy: MID, r: 6 } },
    // goal areas (D) + goals
    { el: "path", props: { d: `M14 2 A11 11 0 0 0 36 2` } },
    { el: "path", props: { d: `M14 ${H - 2} A11 11 0 0 1 36 ${H - 2}` } },
    { el: "path", props: { d: `M21 2 V0.6 H29 V2` } },
    { el: "path", props: { d: `M21 ${H - 2} V${H - 0.6} H29 V${H - 2}` } },
    // corner arcs
    { el: "path", props: { d: "M2 4 A2 2 0 0 0 4 2" } },
    { el: "path", props: { d: `M${W - 4} 2 A2 2 0 0 0 ${W - 2} 4` } },
    { el: "path", props: { d: `M2 ${H - 4} A2 2 0 0 1 4 ${H - 2}` } },
    { el: "path", props: { d: `M${W - 4} ${H - 2} A2 2 0 0 1 ${W - 2} ${H - 4}` } },
  ];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className={cn("h-full w-full", className)}>
      <defs>
        <pattern id={`mow-${id}`} width={W} height="14" patternUnits="userSpaceOnUse">
          <rect width={W} height="7" fill="var(--color-pitch-line)" fillOpacity="0.22" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="var(--color-pitch)" />
      <rect width={W} height={H} fill={`url(#mow-${id})`} />
      <g
        className={cn(draw && "draw-lines")}
        style={{ ["--draw-delay" as string]: `${drawDelayMs}ms` }}
        fill="none"
        stroke="var(--color-pitch-line)"
        strokeWidth={lineWidth}
      >
        {lines.map(({ el: El, props }, i) => (
          <El key={i} {...props} pathLength={1} style={{ ["--i" as string]: i }} />
        ))}
      </g>
      <circle cx={W / 2} cy={MID} r="0.7" fill="var(--color-pitch-line)" />
      <circle cx={W / 2} cy="9" r="0.5" fill="var(--color-pitch-line)" />
      <circle cx={W / 2} cy={H - 9} r="0.5" fill="var(--color-pitch-line)" />
    </svg>
  );
}
