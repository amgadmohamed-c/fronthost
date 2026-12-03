import { apiFetch, initialsOf, type Dto } from "@/shared/api";
import type { Leaderboard, Standing } from "../domain/types";
import type { LeaderboardRepository } from "./repository";

type StandingDto = Dto<"StandingResponseDto">;

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/**
 * Standings come from FINALIZED gameweeks only. The table also shows what each manager scored
 * *last* gameweek, which the standings DTO doesn't carry — so the last gameweek's points are the
 * difference between the table up to N and the table up to N-1.
 */
export const apiLeaderboardRepository: LeaderboardRepository = {
  async getLeaderboard(leagueId: string): Promise<Leaderboard> {
    const base = `/api/v1/leagues/${leagueId}`;
    const [board, teams, mine] = await Promise.all([
      apiFetch<Dto<"StandingsResponseDto">>(`${base}/leaderboard`),
      apiFetch<Dto<"TeamSummaryResponseDto">[]>(`${base}/teams`).catch(() => [] as Dto<"TeamSummaryResponseDto">[]),
      apiFetch<Dto<"MyTeamResponseDto">>(`${base}/teams/me`).catch(() => null),
    ]);
    const gameweek = board.afterGameweek ?? 0;

    // No finalized gameweek yet: everyone is on zero and there is nothing to compare against.
    if (!board.standings.length || gameweek === 0) {
      return { leagueId, gameweek, standings: board.standings.map((s) => toStanding(s, teams, mine?.id, 0, null)) };
    }

    const previous =
      gameweek > 1
        ? await apiFetch<Dto<"StandingsResponseDto">>(`${base}/leaderboard`, { query: { upToGameweek: gameweek - 1 } }).catch(() => null)
        : null;
    const previousByTeam = new Map((previous?.standings ?? []).map((s) => [s.teamId, s]));

    return {
      leagueId,
      gameweek,
      standings: board.standings.map((s) => {
        const before = previousByTeam.get(s.teamId);
        // `movement` is the spec's own rank delta; fall back to it when there is no earlier table.
        const previousRank = before ? before.rank : s.movement != null ? s.rank + s.movement : null;
        const gameweekPoints = round(s.totalCentipoints / 100, 0) - round((before?.totalCentipoints ?? 0) / 100, 0);
        return toStanding(s, teams, mine?.id, gameweekPoints, previousRank);
      }),
    };
  },
};

function toStanding(
  dto: StandingDto,
  teams: Dto<"TeamSummaryResponseDto">[],
  myTeamId: string | undefined,
  gameweekPoints: number,
  previousRank: number | null,
): Standing {
  const managerName = teams.find((t) => t.id === dto.teamId)?.ownerDisplayName ?? dto.teamName;
  return {
    teamId: dto.teamId,
    teamName: dto.teamName,
    managerName,
    initials: initialsOf(managerName),
    rank: dto.rank,
    previousRank,
    totalPoints: round(dto.totalCentipoints / 100, 0),
    gameweekPoints,
    isYou: dto.teamId === myTeamId,
  };
}
