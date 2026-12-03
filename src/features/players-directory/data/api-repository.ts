import { fromApiPosition, ApiError, apiFetch, type Dto } from "@/shared/api";
import type { Application, DirectoryPage, DirectoryPlayer, DirectoryQuery } from "../domain/types";
import type { PlayersDirectoryRepository } from "./repository";

type PlayerDto = Dto<"PlayerResponseDto">;
type ApplicationDto = Dto<"ApplicationResponseDto">;

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** Server messages are written for the UI: surface them, only fall back when they're missing. */
function friendly(err: unknown, fallback: string): Error {
  if (err instanceof ApiError) return err.status === 0 ? err : new Error(err.message || fallback);
  return new Error(fallback);
}

const toPlayer = (dto: PlayerDto): DirectoryPlayer => ({
  id: dto.id,
  name: dto.name,
  position: fromApiPosition(dto.primaryPosition),
  secondaryPosition: dto.secondaryPosition ? fromApiPosition(dto.secondaryPosition) : null,
  rating: round(dto.ratingCenti / 100, 1),
  price: dto.priceUnits,
  eligibility: dto.eligibility,
  archived: dto.archived,
  linkedUserId: dto.linkedUserId ?? null,
});

const toApplication = (dto: ApplicationDto): Application => ({
  id: dto.id,
  status: dto.status,
  note: dto.note ?? null,
  decisionNote: dto.decisionNote ?? null,
  decidedAt: dto.decidedAt ?? null,
  createdAt: dto.createdAt,
});

export const apiPlayersDirectoryRepository: PlayersDirectoryRepository = {
  /** Position isn't a server-side filter: pull a full page, then filter + paginate in memory. */
  async listPlayers(leagueId: string, query: DirectoryQuery): Promise<DirectoryPage> {
    const { q, position = "ALL", includeArchived = false, page, limit } = query;
    const dto = await apiFetch<Dto<"PlayerListResponseDto">>(`/api/v1/leagues/${leagueId}/players`, {
      query: { q, includeArchived, limit: 100, page: 1 },
    });
    const needle = q?.trim().toLowerCase();
    const filtered = dto.items
      .map(toPlayer)
      .filter((p) => includeArchived || !p.archived)
      .filter((p) => position === "ALL" || p.position === position)
      .filter((p) => !needle || p.name.toLowerCase().includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(Math.max(1, page), totalPages);
    return {
      items: filtered.slice((safePage - 1) * limit, safePage * limit),
      page: safePage,
      limit,
      total,
      totalPages,
    };
  },

  async listMyApplications(leagueId: string): Promise<Application[]> {
    const dtos = await apiFetch<ApplicationDto[]>(`/api/v1/leagues/${leagueId}/applications/mine`);
    return dtos.map(toApplication);
  },

  async apply(leagueId: string, note: string): Promise<Application> {
    try {
      const dto = await apiFetch<ApplicationDto>(`/api/v1/leagues/${leagueId}/applications`, {
        method: "POST",
        body: { note: note.trim() || undefined },
      });
      return toApplication(dto);
    } catch (err) {
      throw friendly(err, "Your application didn't send. Try again.");
    }
  },

  async requestLink(leagueId: string, playerId: string): Promise<void> {
    try {
      await apiFetch<Dto<"LinkRequestResponseDto">>(`/api/v1/leagues/${leagueId}/players/${playerId}/link-requests`, {
        method: "POST",
      });
    } catch (err) {
      throw friendly(err, "Your claim didn't send. Try again.");
    }
  },
};
