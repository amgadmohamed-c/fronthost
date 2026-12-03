import { apiFetch, fromApiPosition, type Dto } from "@/shared/api";
import type { Page, Player, PlayerDetail, PlayerQuery, PlayerSort } from "../domain/types";
import type { PlayersRepository } from "./repository";

type PlayerDto = Dto<"PlayerResponseDto">;
type PriceEntry = Dto<"PriceHistoryEntryDto">;

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

/** "Bahr Khaled" -> "BK": the cards show a short tag next to the crest. */
const shortNameOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!)
    .join("")
    .toUpperCase() || name.slice(0, 2).toUpperCase();

/** The API has no injury/suspension feed: `eligibility` is the only availability signal it has. */
function toStatus(dto: PlayerDto): Player["status"] {
  if (dto.archived || dto.eligibility === "ARCHIVED") return "ARCHIVED";
  if (dto.eligibility === "INELIGIBLE") return "INELIGIBLE";
  return "AVAILABLE";
}

/** Rating/price deltas need history; the list endpoint doesn't carry it, so the list shows no change. */
function toPlayer(dto: PlayerDto): Player {
  return {
    id: dto.id,
    name: dto.name,
    shortName: shortNameOf(dto.name),
    position: fromApiPosition(dto.primaryPosition),
    price: dto.priceUnits,
    previousPrice: dto.priceUnits,
    priceChange: 0,
    rating: round(dto.ratingCenti / 100, 1),
    previousRating: round(dto.ratingCenti / 100, 1),
    ratingChange: 0,
    games: 0,
    pointsPerGame: null,
    points: 0,
    status: toStatus(dto),
  };
}

const dateLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date(iso));

/** The list endpoint has no position/sort params: pull a full page, then do it in memory. */
function sortPlayers(list: Player[], sort: PlayerSort): Player[] {
  return [...list].sort((a, b) =>
    sort === "price" ? b.price - a.price
    : sort === "rating" ? b.rating - a.rating
    : sort === "trend" ? b.priceChange - a.priceChange || b.rating - a.rating
    : (b.pointsPerGame ?? -1) - (a.pointsPerGame ?? -1) || b.rating - a.rating,
  );
}

export const apiPlayersRepository: PlayersRepository = {
  async listPlayers(leagueId: string, query: PlayerQuery): Promise<Page<Player>> {
    const { q, position = "ALL", sort = "ppg", page, limit } = query;
    const dto = await apiFetch<Dto<"PlayerListResponseDto">>(`/api/v1/leagues/${leagueId}/players`, {
      query: { q, limit: 100, page: 1 },
    });
    const needle = q?.trim().toLowerCase();
    const filtered = sortPlayers(
      dto.items
        .map(toPlayer)
        .filter((p) => position === "ALL" || p.position === position)
        .filter((p) => !needle || p.name.toLowerCase().includes(needle)),
      sort,
    );
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    return { items: filtered.slice((safePage - 1) * limit, safePage * limit), page: safePage, limit, total, totalPages };
  },

  /** Detail adds the price review points (oldest first) that feed the sparkline + deltas. */
  async getPlayer(leagueId: string, playerId: string): Promise<PlayerDetail> {
    const [dto, history] = await Promise.all([
      apiFetch<PlayerDto>(`/api/v1/leagues/${leagueId}/players/${playerId}`),
      apiFetch<PriceEntry[]>(`/api/v1/leagues/${leagueId}/players/${playerId}/price-history`).catch(() => [] as PriceEntry[]),
    ]);
    const player = toPlayer(dto);
    const points = [...history].reverse(); // oldest first
    const previous = points.length > 1 ? points[points.length - 2]! : null;
    const latest = points.length > 0 ? points[points.length - 1]! : null;
    if (previous && latest) {
      player.previousPrice = previous.newPriceUnits;
      player.priceChange = round(latest.newPriceUnits - previous.newPriceUnits, 2);
    }
    return {
      ...player,
      priceHistory: points.length
        ? points.map((e) => ({ label: dateLabel(e.at), price: e.newPriceUnits }))
        : [{ label: "Now", price: player.price }],
    };
  },

  /** Biggest movers = the latest published market update, joined back onto the roster. */
  async getMarketMovers(leagueId: string, limit = 4): Promise<Player[]> {
    const updates = await apiFetch<Dto<"MarketUpdateSummaryDto">[]>(`/api/v1/leagues/${leagueId}/market/updates`);
    const latest = updates.filter((u) => u.status === "PUBLISHED").sort((a, b) => Date.parse(b.periodEnd) - Date.parse(a.periodEnd))[0];
    if (!latest) return [];

    const [detail, roster] = await Promise.all([
      apiFetch<Dto<"MarketUpdateDetailDto">>(`/api/v1/leagues/${leagueId}/market/updates/${latest.id}`),
      apiFetch<Dto<"PlayerListResponseDto">>(`/api/v1/leagues/${leagueId}/players`, { query: { limit: 100, page: 1 } }),
    ]);
    const byId = new Map(roster.items.map((p) => [p.id, p]));

    return detail.proposals
      .map((proposal) => {
        const full = byId.get(proposal.playerId);
        if (!full) return null;
        const player = toPlayer(full);
        player.previousPrice = proposal.oldPriceUnits;
        player.price = proposal.newPriceUnits;
        player.priceChange = round(proposal.newPriceUnits - proposal.oldPriceUnits, 2);
        return player;
      })
      .filter((p): p is Player => p !== null)
      .sort((a, b) => Math.abs(b.priceChange) - Math.abs(a.priceChange))
      .slice(0, limit);
  },
};
