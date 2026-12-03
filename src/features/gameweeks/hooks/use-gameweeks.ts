"use client";

import { useQuery } from "@tanstack/react-query";
import { gameweeksRepository } from "../data";

export const gameweekKeys = {
  all: (leagueId: string) => ["gameweeks", leagueId] as const,
  list: (leagueId: string) => ["gameweeks", leagueId, "list"] as const,
  detail: (leagueId: string, gameweekId: string) => ["gameweeks", leagueId, "detail", gameweekId] as const,
  awards: (leagueId: string) => ["gameweeks", leagueId, "awards"] as const,
};

export const useGameweeks = (leagueId: string) =>
  useQuery({ queryKey: gameweekKeys.list(leagueId), queryFn: () => gameweeksRepository.listGameweeks(leagueId) });

export const useGameweek = (leagueId: string, gameweekId: string) =>
  useQuery({ queryKey: gameweekKeys.detail(leagueId, gameweekId), queryFn: () => gameweeksRepository.getGameweek(leagueId, gameweekId) });

export const useGameweekAwards = (leagueId: string) =>
  useQuery({ queryKey: gameweekKeys.awards(leagueId), queryFn: () => gameweeksRepository.listAwards(leagueId) });
