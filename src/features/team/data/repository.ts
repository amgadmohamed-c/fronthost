import type { MyTeam, SignablePlayer } from "../domain/types";

export interface SignPlayerInput {
  player: SignablePlayer;
  /** the player they replace when the squad is full (any line; the new player takes their place) */
  playerOutId?: string;
  /** one key per signing attempt: the API replays a duplicate instead of charging it twice */
  idempotencyKey: string;
}

export interface CreateTeamInput {
  name: string;
}

export interface SubstitutePlayerInput {
  /** the bench player coming into the starting XI */
  benchPlayerId: string;
  /** the starter going to the bench */
  starterPlayerId: string;
}

export interface TeamRepository {
  /** null = the signed-in user has no team in this league yet */
  getMyTeam(leagueId: string): Promise<MyTeam | null>;
  /**
   * POST /leagues/{leagueId}/teams: enter the league with an empty squad, then sign players from the
   * market. Rejected with LEAGUE_NOT_ACTIVE while the league is still a draft.
   */
  createTeam(leagueId: string, input: CreateTeamInput): Promise<MyTeam>;
  setCaptain(leagueId: string, playerId: string): Promise<MyTeam>;
  /** transfer window action: the repository seats the player and returns the refreshed team */
  signPlayer(leagueId: string, input: SignPlayerInput): Promise<MyTeam>;
  /** sell squad players at their current price; the money is credited straight back */
  sellPlayers(leagueId: string, playerIds: string[]): Promise<MyTeam>;
  /**
   * Put the squad back into the league's fixed shape: re-seat the legal XI and sell back anyone
   * who can't be fielded (e.g. a team deployed before the 1-2-1 rule), refunding their price.
   */
  repairSquad(leagueId: string): Promise<MyTeam>;
  /** swap one starter with one bench player, keeping the squad and recalculating the formation */
  substitutePlayer(leagueId: string, input: SubstitutePlayerInput): Promise<MyTeam>;
}
