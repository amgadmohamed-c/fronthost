import { mockCall } from "@/shared/lib/mock";
import type { LeaderboardRepository } from "./repository";
import { leaderboardFixture } from "./fixtures";

export const mockLeaderboardRepository: LeaderboardRepository = {
  getLeaderboard: (leagueId) =>
    mockCall(() => ({ ...leaderboardFixture, leagueId }), {
      empty: () => ({ leagueId, gameweek: 0, standings: [] }),
    }),
};
