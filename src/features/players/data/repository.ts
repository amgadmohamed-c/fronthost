import type { Page, Player, PlayerDetail, PlayerQuery } from "../domain/types";

export interface PlayersRepository {
  listPlayers(leagueId: string, query: PlayerQuery): Promise<Page<Player>>;
  getPlayer(leagueId: string, playerId: string): Promise<PlayerDetail>;
  /** biggest price movers since last gameweek */
  getMarketMovers(leagueId: string, limit?: number): Promise<Player[]>;
}
