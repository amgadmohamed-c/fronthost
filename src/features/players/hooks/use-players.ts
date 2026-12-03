"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { playersRepository } from "../data";
import type { PlayerQuery } from "../domain/types";

export const playerKeys = {
  list: (leagueId: string, q: PlayerQuery) => ["players", leagueId, "list", q] as const,
  detail: (leagueId: string, id: string) => ["players", leagueId, id] as const,
  movers: (leagueId: string) => ["players", leagueId, "movers"] as const,
};

export const usePlayers = (leagueId: string, query: PlayerQuery) =>
  useQuery({
    queryKey: playerKeys.list(leagueId, query),
    queryFn: () => playersRepository.listPlayers(leagueId, query),
    placeholderData: keepPreviousData,
  });

export const usePlayer = (leagueId: string, playerId: string | null) =>
  useQuery({
    queryKey: playerKeys.detail(leagueId, playerId ?? ""),
    queryFn: () => playersRepository.getPlayer(leagueId, playerId!),
    enabled: !!playerId,
  });

export const useMarketMovers = (leagueId: string) =>
  useQuery({ queryKey: playerKeys.movers(leagueId), queryFn: () => playersRepository.getMarketMovers(leagueId) });

export function useDebouncedValue<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
