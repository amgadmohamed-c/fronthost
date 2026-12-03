import { ApiError, apiFetch, type Dto } from "@/shared/api";
import type { GameweekStatus } from "@/features/leagues";
import type { BreakdownPlayer, Gameweek, GameweekAward, GameweekDetail, GameweekPoints } from "../domain/types";
import type { GameweeksRepository } from "./repository";

type GameweekDto = Dto<"GameweekResponseDto">;
type PointsDto = Dto<"MyGameweekPointsResponseDto">;
type BreakdownPlayerDto = Dto<"TeamPlayerBreakdownDto">;
type AwardDto = Dto<"AwardResponseDto">;
type PlayerDto = Dto<"PlayerResponseDto">;

const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

/** `SCORING` = locked for play, points being tallied: the app only knows `LOCKED`. */
const STATUS: Record<GameweekDto["status"], GameweekStatus> = {
  UPCOMING: "UPCOMING",
  OPEN: "OPEN",
  LOCKED: "LOCKED",
  SCORING: "LOCKED",
  FINALIZED: "FINALIZED",
};

const toGameweek = (dto: GameweekDto): Gameweek => ({
  id: dto.id,
  number: dto.number,
  status: STATUS[dto.status],
  startsAt: dto.startsAt,
  endsAt: dto.endsAt,
  transferDeadline: dto.transferDeadline,
  marketLocked: dto.marketLocked,
});

/** Centipoints are the API's fixed-point cents; the UI speaks whole points. */
const toBreakdownPlayer = (dto: BreakdownPlayerDto, roster: Map<string, PlayerDto>): BreakdownPlayer => ({
  playerId: dto.playerId,
  name: roster.get(dto.playerId)?.name ?? "Player",
  slot: dto.slot,
  basePoints: round(dto.baseCentipoints / 100, 1),
  captainRule: dto.captainRule,
  multiplier: dto.multiplierBp / 100,
  countedPoints: round(dto.countedCentipoints / 100, 1),
  counted: dto.counted,
});

const toPoints = (dto: PointsDto, roster: Map<string, PlayerDto>): GameweekPoints => ({
  gameweekId: dto.gameweekId,
  finalized: dto.finalized,
  totalPoints: round(dto.totalCentipoints / 100, 0),
  playersPoints: round(dto.playersCentipoints / 100, 0),
  transferPenalty: round(dto.transferPenaltyCentipoints / 100, 0),
  captainPlayerId: dto.breakdown.captainPlayerId ?? null,
  activeCards: dto.breakdown.activeCards,
  droppedCards: dto.breakdown.droppedCards,
  players: dto.breakdown.players.map((p) => toBreakdownPlayer(p, roster)),
});

const toAward = (dto: AwardDto): GameweekAward => ({
  gameweekId: dto.gameweekId,
  gameweekNumber: dto.gameweekNumber,
  playerId: dto.playerId,
  playerName: dto.playerName,
  reason: dto.reason,
  createdAt: dto.createdAt,
});

export const apiGameweeksRepository: GameweeksRepository = {
  async listGameweeks(leagueId: string): Promise<Gameweek[]> {
    const dtos = await apiFetch<GameweekDto[]>(`/api/v1/leagues/${leagueId}/gameweeks`);
    return dtos.map(toGameweek);
  },

  /**
   * One gameweek + my points + any award: three reads, one view model. The roster is fetched too
   * because the breakdown DTO only carries player ids, and a table of ids helps nobody.
   */
  async getGameweek(leagueId: string, gameweekId: string): Promise<GameweekDetail> {
    const base = `/api/v1/leagues/${leagueId}`;
    const [gameweekDto, pointsDto, awards, rosterPage] = await Promise.all([
      apiFetch<GameweekDto>(`${base}/gameweeks/${gameweekId}`),
      apiFetch<PointsDto>(`${base}/gameweeks/${gameweekId}/points/me`).catch((err) => {
        if (err instanceof ApiError && err.status === 404) return null; // no team / not being scored yet
        throw err;
      }),
      apiFetch<AwardDto[]>(`${base}/awards`).catch(() => [] as AwardDto[]),
      apiFetch<Dto<"PlayerListResponseDto">>(`${base}/players`, { query: { limit: 100, page: 1 } }).catch(() => null),
    ]);

    const roster = new Map((rosterPage?.items ?? []).map((p) => [p.id, p]));
    const awardDto = awards.find((a) => a.gameweekId === gameweekId) ?? null;
    return {
      gameweek: toGameweek(gameweekDto),
      myPoints: pointsDto ? toPoints(pointsDto, roster) : null,
      award: awardDto ? toAward(awardDto) : null,
    };
  },

  async listAwards(leagueId: string): Promise<GameweekAward[]> {
    const dtos = await apiFetch<AwardDto[]>(`/api/v1/leagues/${leagueId}/awards`);
    return dtos.map(toAward);
  },
};
