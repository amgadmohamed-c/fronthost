"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { playersDirectoryRepository } from "../data";
import type { DirectoryQuery } from "../domain/types";

export const directoryKeys = {
  all: (leagueId: string) => ["players-directory", leagueId] as const,
  list: (leagueId: string, query: DirectoryQuery) => ["players-directory", leagueId, "list", query] as const,
  applications: (leagueId: string) => ["players-directory", leagueId, "applications"] as const,
};

export const useDirectory = (leagueId: string, query: DirectoryQuery) =>
  useQuery({
    queryKey: directoryKeys.list(leagueId, query),
    queryFn: () => playersDirectoryRepository.listPlayers(leagueId, query),
    placeholderData: keepPreviousData,
  });

export const useMyApplications = (leagueId: string) =>
  useQuery({
    queryKey: directoryKeys.applications(leagueId),
    queryFn: () => playersDirectoryRepository.listMyApplications(leagueId),
  });

export function useApplyToJoin(leagueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (note: string) => playersDirectoryRepository.apply(leagueId, note),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: directoryKeys.applications(leagueId) });
      toast.success("Application sent", { description: "An admin will review it and get back to you." });
    },
    onError: (err) => toast.error("Application not sent", { description: err instanceof Error ? err.message : "Try again." }),
  });
}

export function useRequestLink(leagueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (playerId: string) => playersDirectoryRepository.requestLink(leagueId, playerId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: directoryKeys.all(leagueId) });
      toast.success("Claim request sent", { description: "An admin links the player to your account once they confirm." });
    },
    onError: (err) => toast.error("Claim not sent", { description: err instanceof Error ? err.message : "Try again." }),
  });
}

/** Debounce a value (search boxes) so the roster doesn't refetch on every keystroke. */
export function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}
