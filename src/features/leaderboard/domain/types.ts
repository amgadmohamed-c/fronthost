export interface Standing {
  teamId: string;
  teamName: string;
  managerName: string;
  initials: string;
  rank: number;
  /** null when there is no previous finalized gameweek to compare against */
  previousRank: number | null;
  totalPoints: number;
  gameweekPoints: number;
  isYou: boolean;
}

export interface Leaderboard {
  leagueId: string;
  /** last finalized gameweek the table reflects */
  gameweek: number;
  standings: Standing[];
}

export type RankMove = "up" | "down" | "same" | "new";
export const rankMove = (s: Pick<Standing, "rank" | "previousRank">): RankMove =>
  s.previousRank === null ? "new" : s.previousRank > s.rank ? "up" : s.previousRank < s.rank ? "down" : "same";
