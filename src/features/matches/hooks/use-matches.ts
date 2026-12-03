"use client";

import { useQuery } from "@tanstack/react-query";
import { matchesRepository } from "../data";
import type { MatchListOptions } from "../data/repository";

export const matchKeys = {
  all: (leagueId: string) => ["matches", leagueId] as const,
  list: (leagueId: string, gameweekId?: string) => ["matches", leagueId, "list", gameweekId ?? "all"] as const,
  detail: (leagueId: string, matchId: string) => ["matches", leagueId, "detail", matchId] as const,
};

export const useMatches = (leagueId: string, options?: MatchListOptions) =>
  useQuery({ queryKey: matchKeys.list(leagueId, options?.gameweekId), queryFn: () => matchesRepository.listMatches(leagueId, options) });

export const useMatch = (leagueId: string, matchId: string) =>
  useQuery({ queryKey: matchKeys.detail(leagueId, matchId), queryFn: () => matchesRepository.getMatch(leagueId, matchId) });
