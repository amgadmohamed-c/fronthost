"use client";

import { useQuery } from "@tanstack/react-query";
import { leaderboardRepository } from "../data";

export const leaderboardKeys = { table: (leagueId: string) => ["leaderboard", leagueId] as const };

export const useLeaderboard = (leagueId: string) =>
  useQuery({ queryKey: leaderboardKeys.table(leagueId), queryFn: () => leaderboardRepository.getLeaderboard(leagueId) });
