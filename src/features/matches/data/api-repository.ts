import { apiFetch, type Dto } from "@/shared/api";
import type { LineupPlayer, Match, MatchDetail, MatchStatLine, ScoreComponent } from "../domain/types";
import type { MatchListOptions, MatchesRepository } from "./repository";

type MatchDto = Dto<"MatchResponseDto">;
type MatchDetailDto = Dto<"MatchDetailResponseDto">;
type StatDto = Dto<"ConfirmedStatLineResponseDto">;
type PointsDto = Dto<"MatchPointsResponseDto">;
type PlayerDto = Dto<"PlayerResponseDto">;

const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

const toMatch = (dto: MatchDto | MatchDetailDto): Match => ({
  id: dto.id,
  gameweekId: dto.gameweekId,
  status: dto.status,
  scheduledAt: dto.scheduledAt,
  scoreA: dto.scoreA ?? null,
  scoreB: dto.scoreB ?? null,
});

/** The stats DTO carries only ids: resolve display names from the roster so the table reads. */
const toStatLine = (dto: StatDto, roster: Map<string, PlayerDto>): MatchStatLine => ({
  playerId: dto.playerId,
  name: roster.get(dto.playerId)?.name ?? "Player",
  minutesPlayed: dto.minutesPlayed,
  started: dto.started,
  goals: dto.goals,
  assists: dto.assists,
  cleanSheet: dto.cleanSheet,
  saves: dto.saves,
  penaltiesSaved: dto.penaltiesSaved,
  goalsConceded: dto.goalsConceded,
  defensiveContributions: dto.defensiveContributions,
  yellowCards: dto.yellowCards,
  redCards: dto.redCards,
  ownGoals: dto.ownGoals,
});

const toComponent = (dto: Dto<"ScoreComponentDto">): ScoreComponent => ({
  key: dto.key,
  quantity: dto.quantity,
  unitPoints: round(dto.unitCentipoints / 100, 2),
  totalPoints: round(dto.totalCentipoints / 100, 2),
});

export const apiMatchesRepository: MatchesRepository = {
  async listMatches(leagueId: string, options?: MatchListOptions): Promise<Match[]> {
    const dtos = await apiFetch<MatchDto[]>(`/api/v1/leagues/${leagueId}/matches`, { query: { gameweekId: options?.gameweekId } });
    return dtos.map(toMatch);
  },

  async getMatch(leagueId: string, matchId: string): Promise<MatchDetail> {
    const base = `/api/v1/leagues/${leagueId}`;
    const [dto, stats, points, rosterPage] = await Promise.all([
      apiFetch<MatchDetailDto>(`${base}/matches/${matchId}`),
      apiFetch<StatDto[]>(`${base}/matches/${matchId}/statistics`).catch(() => [] as StatDto[]),
      apiFetch<PointsDto[]>(`${base}/matches/${matchId}/points`).catch(() => [] as PointsDto[]),
      apiFetch<Dto<"PlayerListResponseDto">>(`${base}/players`, { query: { limit: 100, page: 1 } }).catch(() => null),
    ]);

    const roster = new Map((rosterPage?.items ?? []).map((p) => [p.id, p]));
    const lineups = dto.lineups
      ? {
          A: dto.lineups.A.map((p): LineupPlayer => ({ playerId: p.playerId, name: p.name, role: p.role })),
          B: dto.lineups.B.map((p): LineupPlayer => ({ playerId: p.playerId, name: p.name, role: p.role })),
        }
      : null;

    return {
      match: toMatch(dto),
      lineups,
      stats: stats.map((s) => toStatLine(s, roster)),
      points: points.map((p) => ({
        playerId: p.playerId,
        name: p.name,
        basePoints: round(p.baseCentipoints / 100, 1),
        components: p.components.map(toComponent),
      })),
    };
  },
};
