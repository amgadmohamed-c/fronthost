import type { Line } from "@/shared/pitch";

export type Position = Line;
/** The API signals availability with `eligibility`, not injuries: INELIGIBLE = the admin froze the player. */
export type PlayerStatus = "AVAILABLE" | "DOUBTFUL" | "INJURED" | "SUSPENDED" | "INELIGIBLE" | "ARCHIVED";
export type PlayerSort = "ppg" | "price" | "rating" | "trend";

export interface Player {
  id: string;
  name: string;
  shortName: string;
  position: Position;
  /** current salary (= new salary from the league sheet) */
  price: number;
  previousPrice: number;
  /** new − old salary */
  priceChange: number;
  rating: number;
  previousRating: number;
  ratingChange: number;
  games: number;
  /** null until the player has played a game */
  pointsPerGame: number | null;
  /** season total (games × pts/game) */
  points: number;
  status: PlayerStatus;
}

export interface PlayerDetail extends Player {
  /** salary review points, oldest first (currently [old, new]) */
  priceHistory: { label: string; price: number }[];
}

export interface PlayerQuery {
  q?: string;
  position?: Position | "ALL";
  sort?: PlayerSort;
  page: number;
  limit: number;
}

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const isSelectable = (p: Pick<Player, "status">) => p.status === "AVAILABLE" || p.status === "DOUBTFUL";

export const statusReason: Record<PlayerStatus, string | null> = {
  AVAILABLE: null,
  DOUBTFUL: "Doubtful for the next match",
  INJURED: "Injured — can't be added this gameweek",
  SUSPENDED: "Suspended — can't be added this gameweek",
  INELIGIBLE: "Not eligible in this league right now",
  ARCHIVED: "Archived by the league admin",
};

/** "8.00" or "—" when the player hasn't played yet. */
export const formatPpg = (ppg: number | null) => (ppg === null ? "—" : ppg.toFixed(2));

/** Props for the shared `PlayerCard` (shared/ui) from a market player. */
export const toPlayerCard = (p: Player, captain = false) => ({
  name: p.name,
  position: p.position,
  rating: p.rating,
  price: p.price,
  pointsPerGame: p.pointsPerGame,
  captain,
});
