import type { MyTeam } from "@/features/team";
import type { Player, Position } from "./types";

export const POSITION_ORDER: readonly Position[] = ["GK", "DEF", "MID", "ATT"];

export type PositionArt = "gloves" | "tackle" | "compass" | "strike";

/** Copy + art key per category on the market picker ("Choose your line…"). */
export const POSITION_META: Record<Position, { plural: string; tagline: string; art: PositionArt }> = {
  GK: { plural: "Goalkeepers", tagline: "Full stretch", art: "gloves" },
  DEF: { plural: "Defenders", tagline: "Hold the wall", art: "tackle" },
  MID: { plural: "Midfielders", tagline: "Run the game", art: "compass" },
  ATT: { plural: "Attackers", tagline: "Find the net", art: "strike" },
};

/** `?position=` value -> Position, or null for the picker. */
export function parsePosition(value: string | null | undefined): Position | null {
  const v = value?.toUpperCase();
  return v && (POSITION_ORDER as readonly string[]).includes(v) ? (v as Position) : null;
}

export interface PositionSummary {
  position: Position;
  count: number;
  /** cheapest salary on the market, null when the category is empty */
  cheapest: number | null;
  /** your starters in this line */
  starting: number;
  /** starters the formation asks for in this line */
  need: number;
  /** your substitute plays this position */
  onBench: boolean;
}

/** Starters per line from `team.rules` (formation is DEF-MID-ATT, plus `goalkeepers`). */
export function lineDemand(rules: MyTeam["rules"]): Record<Position, number> {
  const [def = 0, mid = 0, att = 0] = rules.formation.split("-").map(Number);
  return { GK: rules.goalkeepers, DEF: def, MID: mid, ATT: att };
}

export function summarizePositions(players: Player[], team: MyTeam | null | undefined): PositionSummary[] {
  const demand = team ? lineDemand(team.rules) : null;
  return POSITION_ORDER.map((position) => {
    const pool = players.filter((p) => p.position === position);
    const slots = team?.slots ?? [];
    return {
      position,
      count: pool.length,
      cheapest: pool.length ? Math.min(...pool.map((p) => p.price)) : null,
      starting: slots.filter((s) => s.role === "STARTER" && s.player?.position === position).length,
      need: demand?.[position] ?? 0,
      onBench: slots.some((s) => s.role === "SUB" && s.player?.position === position),
    };
  });
}

/** Rating 0-10 as `count` diamond pips, each 0 | 0.5 | 1 (nearest half pip). */
export function ratingPips(rating: number, count = 5): number[] {
  const halves = Math.max(0, Math.min(count * 2, Math.round((rating / 10) * count * 2)));
  return Array.from({ length: count }, (_, i) => Math.max(0, Math.min(1, (halves - i * 2) / 2)));
}
