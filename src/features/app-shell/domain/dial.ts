/**
 * Rotary dial geometry + physics helpers (pure). Mirrors ORIENT in rive/rotary-dial/generate.py:
 * change both together. Units are artboard units (the artboard is SIZE x SIZE, centre at SIZE/2).
 */
export type DialOrientation = "side" | "bottom";

export const DIAL = {
  size: 600,
  disc: 296,
  side: { artboard: "DialSide", slotDeg: 0, stepDeg: 22, ring: 150, reach: 3.8 },
  bottom: { artboard: "DialBottom", slotDeg: -90, stepDeg: 18, ring: 240, reach: 2.3 },
} as const;

/** Spring + flick tuning (items, seconds). */
export const DIAL_PHYSICS = { stiffness: 210, damping: 0.72, flick: 0.2, settleDelayMs: 160, dragThreshold: 6, wheelStep: 40 } as const;

const rad = (deg: number) => (deg * Math.PI) / 180;
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/** Emphasis 0-1 of item i when the dial sits at `angle` (smoothstep falloff). */
export function emphasis(i: number, angle: number, reach: number) {
  const t = clamp(1 - Math.abs(i - angle) / reach, 0, 1);
  return t * t * (3 - 2 * t);
}

/** Item centre relative to the dial centre, as a fraction of the dial size (CSS: calc(f * var(--s))). */
export function itemOffset(o: DialOrientation, i: number, angle: number) {
  const g = DIAL[o];
  const a = rad(g.slotDeg + (i - angle) * g.stepDeg);
  return { fx: (g.ring * Math.cos(a)) / DIAL.size, fy: (g.ring * Math.sin(a)) / DIAL.size };
}

/** Rubber-band past the first/last item: at most ~0.55 of an item of overscroll. */
export function rubber(raw: number, max: number) {
  if (raw < 0) return -0.55 * (1 - 1 / (1 + -raw * 1.2));
  if (raw > max) return max + 0.55 * (1 - 1 / (1 + (raw - max) * 1.2));
  return raw;
}

export const stepRad = (o: DialOrientation) => rad(DIAL[o].stepDeg);
