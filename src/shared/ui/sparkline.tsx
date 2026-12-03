import { cn } from "@/shared/lib/cn";

/**
 * Inline SVG trend line. Decorative by default; pass `label` to expose a text summary
 * (always also render a visible textual summary next to it — the chart is a bonus).
 */
export function Sparkline({
  values,
  className,
  label,
  showDots = false,
  draw = true,
}: {
  values: number[];
  className?: string;
  label?: string;
  showDots?: boolean;
  draw?: boolean;
}) {
  if (values.length < 2) return null;
  const w = 100;
  const h = 36;
  const pad = 4;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min;
  // flat series (no change) sits on the mid line instead of the floor
  const yOf = (v: number) => (span === 0 ? h / 2 : h - pad - ((v - min) / span) * (h - pad * 2));
  const pts = values.map((v, i) => [pad + (i * (w - pad * 2)) / (values.length - 1), yOf(v)] as const);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  const last = values.at(-1)!;
  const color = last > values[0]! ? "var(--color-primary)" : last < values[0]! ? "var(--color-danger)" : "var(--color-muted)";

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className={cn("h-9 w-24 overflow-visible", draw && "draw-lines", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={`${d} L${w - pad} ${h} L${pad} ${h} Z`} fill={color} fillOpacity="0.08" stroke="none" style={{ animation: "none", strokeDasharray: "none" }} />
      <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      {showDots &&
        pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.6" fill={i === pts.length - 1 ? color : "var(--color-elevated)"} stroke={color} strokeWidth="1" vectorEffect="non-scaling-stroke" style={{ animation: "none", strokeDasharray: "none" }} />
        ))}
    </svg>
  );
}
