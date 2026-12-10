import type { GameweekStatus } from "@/features/leagues";
import type { Line } from "@/shared/pitch";

export type Position = Line;

/** Outfield shape as DEF-MID-ATT, e.g. "1-2-1". */
export type FormationCode = `${number}-${number}-${number}`;

/**
 * The league's one legal outfield shape: 1 defender, 2 midfielders, 1 attacker (plus 1 GK).
 * The substitute is position-free, so the squad is always 1 GK · 1 DEF · 2 MID · 1 ATT + 1 sub.
 */
export const FIXED_FORMATION: FormationCode = "1-2-1";

/**
 * League squad rules (five-a-side + 1 sub). The single source for the mock; a league-rules API
 * replaces this later by returning the same shape on `MyTeam.rules`. UI reads `team.rules`, never this.
 */
export const SQUAD_RULES = {
  starters: 5,
  subs: 1,
  /** exactly this many goalkeepers among the starters */
  goalkeepers: 1,
  formations: [FIXED_FORMATION] as FormationCode[],
  defaultFormation: FIXED_FORMATION,
  budget: 55,
} as const;

/** What the market knows about a player — enough to seat them in a squad slot. */
export interface SignablePlayer {
  id: string;
  name: string;
  shortName: string;
  position: Position;
  price: number;
  rating: number;
}

export interface SquadPlayer extends SignablePlayer {
  games: number;
  /** null until the player has played a game */
  pointsPerGame: number | null;
  /** season total */
  points: number;
  status: "AVAILABLE" | "DOUBTFUL" | "INJURED" | "SUSPENDED" | "INELIGIBLE";
}

export type SlotRole = "STARTER" | "SUB";

export interface Slot {
  id: string;
  role: SlotRole;
  /** starters: the line they fill. Sub: any position, so it follows the player (null while empty). */
  position: Position | null;
  player: SquadPlayer | null;
}

/** Effective league rules — come from the backend, never hardcoded in UI. */
export interface TeamRules {
  budget: number;
  starters: number;
  subs: number;
  goalkeepers: number;
  formation: FormationCode;
  formations: FormationCode[];
  freeTransfers: number;
}

export interface MyTeam {
  id: string;
  leagueId: string;
  name: string;
  slots: Slot[];
  captainId: string | null;
  budget: { total: number; spent: number; remaining: number };
  transfers: { free: number; used: number };
  gameweek: { number: number; status: GameweekStatus; deadline: string };
  totalPoints: number;
  rank: number;
  managers: number;
  rules: TeamRules;
}

/** "1-2-1" -> starter positions in pitch order (GK first). */
export function formationPositions(code: FormationCode, goalkeepers = 1): Position[] {
  const [def, mid, att] = code.split("-").map(Number) as [number, number, number];
  return [...Array<Position>(goalkeepers).fill("GK"), ...Array<Position>(def).fill("DEF"), ...Array<Position>(mid).fill("MID"), ...Array<Position>(att).fill("ATT")];
}

export const squadSize = (rules: Pick<TeamRules, "starters" | "subs">) => rules.starters + rules.subs;
export const starters = (team: MyTeam) => team.slots.filter((s) => s.role === "STARTER");
export const bench = (team: MyTeam) => team.slots.filter((s) => s.role === "SUB");
export const filledCount = (team: MyTeam) => team.slots.filter((s) => s.player).length;
export const canEditTeam = (team: MyTeam) => team.gameweek.status === "OPEN" || team.gameweek.status === "UPCOMING";
export const slotLabel = (slot: Slot) => (slot.role === "SUB" ? "Substitute" : slot.position!);
