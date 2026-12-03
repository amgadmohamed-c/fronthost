"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { leaguesRepository } from "../data";
import type { CreateLeagueInput } from "../data/repository";

export const leagueKeys = {
  all: ["leagues"] as const,
  detail: (id: string) => ["leagues", id] as const,
};

export const useLeagues = () => useQuery({ queryKey: leagueKeys.all, queryFn: () => leaguesRepository.listLeagues() });

export const useLeague = (leagueId: string) =>
  useQuery({ queryKey: leagueKeys.detail(leagueId), queryFn: () => leaguesRepository.getLeague(leagueId) });

/**
 * Onboarding mutations. Both hand the new league back so the caller can route into it;
 * the league list is refetched so the switcher knows about it too.
 */
function useLeagueCreated() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: leagueKeys.all });
}

export function useCreateLeague() {
  const refreshed = useLeagueCreated();
  return useMutation({
    mutationFn: (input: CreateLeagueInput) => leaguesRepository.createLeague(input),
    onSuccess: (league) => {
      refreshed();
      toast.success(`${league.name} is live`, {
        description: league.inviteCode ? `Invite code ${league.inviteCode} — send it to your crew.` : "You're the owner.",
      });
    },
  });
}

export function useJoinLeague() {
  const refreshed = useLeagueCreated();
  return useMutation({
    mutationFn: (inviteCode: string) => leaguesRepository.joinLeague(inviteCode),
    onSuccess: (league) => {
      refreshed();
      toast.success(`Welcome to ${league.name}`);
    },
  });
}

/**
 * DRAFT -> ACTIVE. Everything the season needs (teams, gameweeks, the market) stays locked until an
 * admin runs this, so the league detail is refetched and every consumer re-reads `status`.
 */
export function useActivateLeague(leagueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => leaguesRepository.activateLeague(leagueId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: leagueKeys.all });
      void qc.invalidateQueries({ queryKey: leagueKeys.detail(leagueId) });
      toast.success("League activated", { description: "The season is live — teams and gameweeks are unlocked." });
    },
    onError: (err) => toast.error("League not activated", { description: err instanceof Error ? err.message : "Try again." }),
  });
}
