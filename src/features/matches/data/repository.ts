import type { Match, MatchDetail } from "../domain/types";

export interface MatchListOptions {
  /** only matches in this gameweek */
  gameweekId?: string;
}

export interface MatchesRepository {
  /** league matches, scheduledAt ascending */
  listMatches(leagueId: string, options?: MatchListOptions): Promise<Match[]>;
  /** one match with lineups, confirmed stats and any published points */
  getMatch(leagueId: string, matchId: string): Promise<MatchDetail>;
}
