export interface ArcSlot {
  /** 0-1 across the disc's bounding box */
  x: number;
  /** 0-1 down the disc's bounding box */
  y: number;
  /** radians, 0 = 3 o'clock, PI = 9 o'clock */
  angle: number;
}

/**
 * `n` evenly spaced points on a circle centred in a unit box, spread over `span` radians around
 * `centre` (default PI = the left edge). `radius` is a fraction of the box (0.5 = on the rim).
 * The first slot is the top one.
 */
export function arcSlots(n: number, radius: number, span: number, centre = Math.PI): ArcSlot[] {
  if (n <= 0) return [];
  const step = n === 1 ? 0 : span / (n - 1);
  return Array.from({ length: n }, (_, i) => {
    const angle = centre + span / 2 - i * step;
    return { x: 0.5 + radius * Math.cos(angle), y: 0.5 + radius * Math.sin(angle), angle };
  });
}
