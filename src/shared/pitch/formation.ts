export type Line = "GK" | "DEF" | "MID" | "ATT";

/** Five-a-side pitch geometry (units), attacking upward. Aspect ratio for containers: PITCH.w / PITCH.h. */
export const PITCH = { w: 50, h: 70 } as const;

/** Vertical depth (percent from top) of each line on the compact pitch. */
const DEPTH: Record<Line, number> = { ATT: 20, MID: 44, DEF: 66, GK: 87 };

/**
 * Lay out slots on the pitch from their order within each line. Formation counts come from data
 * (league rules), never hardcoded here. Returns percent coordinates for absolute positioning.
 */
export function layoutFormation<T extends { line: Line }>(slots: T[]): (T & { x: number; y: number })[] {
  const byLine = new Map<Line, T[]>();
  for (const s of slots) byLine.set(s.line, [...(byLine.get(s.line) ?? []), s]);
  return slots.map((slot) => {
    const peers = byLine.get(slot.line)!;
    const index = peers.indexOf(slot);
    const n = peers.length;
    const spread = n <= 1 ? 0 : Math.min(72, 40 * (n - 1)); // total horizontal span in %
    const x = 50 - spread / 2 + (n <= 1 ? 0 : (index * spread) / (n - 1));
    // slight arc: wide players sit a touch deeper, like a real shape
    const arc = n > 2 ? Math.abs(x - 50) * 0.08 : 0;
    return { ...slot, x, y: DEPTH[slot.line] + arc };
  });
}

export const lineLabel: Record<Line, string> = { GK: "Goalkeeper", DEF: "Defender", MID: "Midfielder", ATT: "Attacker" };
