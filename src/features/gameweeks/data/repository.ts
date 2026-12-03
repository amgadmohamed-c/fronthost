import type { Gameweek, GameweekAward, GameweekDetail } from "../domain/types";

export interface GameweeksRepository {
  /** all gameweeks of the league, number ascending */
  listGameweeks(leagueId: string): Promise<Gameweek[]>;
  /** one gameweek plus the caller's points breakdown and any weekly award */
  getGameweek(leagueId: string, gameweekId: string): Promise<GameweekDetail>;
  /** weekly awards, newest gameweek first */
  listAwards(leagueId: string): Promise<GameweekAward[]>;
}
