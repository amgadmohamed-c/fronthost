/** League matches: real-world fixtures the league's players take part in. */

export type MatchStatus = "SCHEDULED" | "LINEUP_FINALIZED" | "IN_PROGRESS" | "COMPLETED" | "SCORED" | "CANCELLED";

export interface Match {
  id: string;
  gameweekId: string;
  status: MatchStatus;
  scheduledAt: string;
  /** home score; null until the match is completed */
  scoreA: number | null;
  /** away score; null until the match is completed */
  scoreB: number | null;
}

export interface LineupPlayer {
  playerId: string;
  name: string;
  role: "STARTER" | "SUBSTITUTE";
}

/** Lineups keyed by side. Null while a draft is still secret. */
export interface MatchLineups {
  A: LineupPlayer[];
  B: LineupPlayer[];
}

export interface MatchStatLine {
  playerId: string;
  name: string;
  minutesPlayed: number;
  started: boolean;
  goals: number;
  assists: number;
  cleanSheet: boolean;
  saves: number;
  penaltiesSaved: number;
  goalsConceded: number;
  defensiveContributions: number;
  yellowCards: number;
  redCards: number;
  ownGoals: number;
}

export interface ScoreComponent {
  key: string;
  quantity: number;
  unitPoints: number;
  totalPoints: number;
}

/** Published per-player base points for a scored match. */
export interface MatchPlayerPoints {
  playerId: string;
  name: string;
  basePoints: number;
  components: ScoreComponent[];
}

export interface MatchDetail {
  match: Match;
  lineups: MatchLineups | null;
  stats: MatchStatLine[];
  points: MatchPlayerPoints[];
}

/** Human label for a stat component key the scoring rules emit (e.g. "cleanSheet" -> "Clean sheet"). */
export function componentLabel(key: string): string {
  const spaced = key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
