import { mockCall, MockError } from "@/shared/lib/mock";
import type { Player, PlayerDetail } from "../domain/types";
import type { PlayersRepository } from "./repository";
import { playerFixtures } from "./fixtures";

const toPlayer = (d: PlayerDetail): Player => {
  const { priceHistory, ...p } = d;
  void priceHistory;
  return p;
};

export const mockPlayersRepository: PlayersRepository = {
  listPlayers: (_leagueId, { q, position = "ALL", sort = "ppg", page, limit }) =>
    mockCall(
      () => {
        const needle = q?.trim().toLowerCase();
        const filtered = playerFixtures
          .filter((p) => position === "ALL" || p.position === position)
          .filter((p) => !needle || p.name.toLowerCase().includes(needle))
          .sort((a, b) =>
            sort === "price" ? b.price - a.price
            : sort === "rating" ? b.rating - a.rating
            : sort === "trend" ? b.priceChange - a.priceChange
            : (b.pointsPerGame ?? -1) - (a.pointsPerGame ?? -1) || b.games - a.games,
          );
        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const safePage = Math.min(page, totalPages);
        return {
          items: filtered.slice((safePage - 1) * limit, safePage * limit).map(toPlayer),
          page: safePage,
          limit,
          total,
          totalPages,
        };
      },
      { empty: () => ({ items: [], page: 1, limit, total: 0, totalPages: 1 }) },
    ),

  getPlayer: (_leagueId, playerId) =>
    mockCall(() => {
      const player = playerFixtures.find((p) => p.id === playerId);
      if (!player) throw new MockError("Player not found.");
      return player;
    }),

  getMarketMovers: (_leagueId, limit = 4) =>
    mockCall(
      () =>
        [...playerFixtures]
          .filter((p) => p.priceChange !== 0)
          .sort((a, b) => Math.abs(b.priceChange) - Math.abs(a.priceChange))
          .slice(0, limit)
          .map(toPlayer),
      { empty: () => [] },
    ),
};
