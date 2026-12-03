import { MockError, mockCall } from "@/shared/lib/mock";
import type { Match, MatchDetail } from "../domain/types";
import type { MatchesRepository } from "./repository";
import { lineupFixtures, matchFixtures, pointsFixtures, statFixtures } from "./fixtures";

export const mockMatchesRepository: MatchesRepository = {
  listMatches: (leagueId, options) =>
    mockCall<Match[]>(() => {
      void leagueId;
      const all = options?.gameweekId ? matchFixtures.filter((m) => m.gameweekId === options.gameweekId) : matchFixtures;
      return [...all].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
    }, { empty: () => [] }),

  getMatch: (leagueId, matchId) =>
    mockCall<MatchDetail>(() => {
      void leagueId;
      const match = matchFixtures.find((m) => m.id === matchId);
      if (!match) throw new MockError("We couldn't find that match.");
      return {
        match,
        lineups: lineupFixtures[matchId] ?? null,
        stats: statFixtures[matchId] ?? [],
        points: pointsFixtures[matchId] ?? [],
      };
    }),
};
