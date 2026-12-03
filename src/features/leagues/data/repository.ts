import type { CreatedLeague, League, LeagueSummary } from "../domain/types";

export interface CreateLeagueInput {
  name: string;
  /** optional one-liner shown on the league screen */
  description?: string;
}

export interface LeaguesRepository {
  listLeagues(): Promise<LeagueSummary[]>;
  getLeague(leagueId: string): Promise<League>;
  /** caller becomes OWNER and gets an invite code */
  createLeague(input: CreateLeagueInput): Promise<CreatedLeague>;
  /** throws if the code doesn't match a league */
  joinLeague(inviteCode: string): Promise<LeagueSummary>;
  /**
   * DRAFT -> ACTIVE: publishes the first rule version and unlocks teams and gameweeks.
   * Admin/owner only; a league that is already ACTIVE or ARCHIVED is rejected server-side.
   */
  activateLeague(leagueId: string): Promise<void>;
}
