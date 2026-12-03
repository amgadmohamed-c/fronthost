import type { CardType } from "@/features/cards";
import type { GameweekStatus } from "@/features/leagues";

/** A league gameweek. The API's `SCORING` is mapped onto the app's `LOCKED` (see api-repository). */
export interface Gameweek {
  id: string;
  number: number;
  status: GameweekStatus;
  startsAt: string;
  endsAt: string;
  /** after this moment transfers, captain changes and card activations are rejected */
  transferDeadline: string;
  marketLocked: boolean;
}

export type CaptainRule = "NONE" | "CAPTAIN" | "TRIPLE_CAPTAIN" | "SELF_CAPTAIN" | "SELF_CAPTAIN_TRIPLE";

export interface BreakdownPlayer {
  playerId: string;
  name: string;
  slot: "STARTER" | "SUBSTITUTE";
  /** points before the multiplier */
  basePoints: number;
  captainRule: CaptainRule;
  /** applied multiplier, x1 / x2 / x3 */
  multiplier: number;
  countedPoints: number;
  /** false when excluded (e.g. an uncounted substitute) */
  counted: boolean;
}

/** The caller's own total for one gameweek, available as soon as it is being scored. */
export interface GameweekPoints {
  gameweekId: string;
  finalized: boolean;
  totalPoints: number;
  playersPoints: number;
  transferPenalty: number;
  captainPlayerId: string | null;
  activeCards: CardType[];
  droppedCards: CardType[];
  players: BreakdownPlayer[];
}

export interface GameweekAward {
  gameweekId: string;
  gameweekNumber: number;
  playerId: string;
  playerName: string;
  reason: string;
  createdAt: string;
}

export interface GameweekDetail {
  gameweek: Gameweek;
  myPoints: GameweekPoints | null;
  award: GameweekAward | null;
}
