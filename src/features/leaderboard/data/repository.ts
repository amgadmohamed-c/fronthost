import type { Leaderboard } from "../domain/types";

export interface LeaderboardRepository {
  getLeaderboard(leagueId: string): Promise<Leaderboard>;
}
