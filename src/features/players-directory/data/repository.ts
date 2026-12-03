import type { Application, DirectoryPage, DirectoryQuery } from "../domain/types";

export interface PlayersDirectoryRepository {
  /** Paginated, searchable roster of the league's real players. */
  listPlayers(leagueId: string, query: DirectoryQuery): Promise<DirectoryPage>;
  /** The caller's own applications, newest first. */
  listMyApplications(leagueId: string): Promise<Application[]>;
  /** Apply to be added to the league as a real player (one pending application at a time). */
  apply(leagueId: string, note: string): Promise<Application>;
  /** Ask the admin to link an unclaimed player to your fantasy account. */
  requestLink(leagueId: string, playerId: string): Promise<void>;
}
