"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { formatPrice } from "@/shared/lib/format";
import type { SignablePlayer } from "../domain/types";
import { teamRepository } from "../data";

export const teamKeys = { mine: (leagueId: string) => ["team", leagueId, "mine"] as const };

export const useMyTeam = (leagueId: string) =>
  useQuery({ queryKey: teamKeys.mine(leagueId), queryFn: () => teamRepository.getMyTeam(leagueId) });

/** Enter the league: creates the empty squad, then the market fills it. */
export function useCreateTeam(leagueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => teamRepository.createTeam(leagueId, { name }),
    onSuccess: (team) => {
      qc.setQueryData(teamKeys.mine(leagueId), team);
      toast.success(`${team.name} is in the league`, { description: "Now sign your five from the market." });
    },
    onError: (err) => toast.error("Team not created", { description: err instanceof Error ? err.message : "Try again." }),
  });
}

/** Captain is a committed change: UI reflects it only after the repository confirms. */
export function useSetCaptain(leagueId: string, onConfirmed?: (playerId: string) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (playerId: string) => teamRepository.setCaptain(leagueId, playerId),
    onSuccess: (team, playerId) => {
      qc.setQueryData(teamKeys.mine(leagueId), team);
      const name = team.slots.find((s) => s.player?.id === playerId)?.player?.name;
      toast.success(`${name ?? "Player"} is your captain`, { description: "Double points this gameweek." });
      onConfirmed?.(playerId);
    },
    onError: (err) => toast.error("Captain not changed", { description: err.message }),
  });
}

/**
 * Transfer-window signing. The repository seats the player (and picks the swap-out seat when the
 * squad is full) and returns the refreshed team; each attempt gets its own idempotency key so a
 * retry after a network blip can't charge the transfer twice.
 */
export function useSignPlayer(leagueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { player: SignablePlayer; playerOutId?: string }) =>
      teamRepository.signPlayer(leagueId, { ...input, idempotencyKey: crypto.randomUUID() }),
    onSuccess: (team, input) => {
      qc.setQueryData(teamKeys.mine(leagueId), team);
      const out = input.playerOutId ? team.slots.find((s) => s.player?.id === input.playerOutId)?.player?.name : undefined;
      toast.success(`${input.player.name} signed`, {
        description: out ? `${out} heads out.` : `You have ${formatPrice(team.budget.remaining)} left.`,
      });
    },
    onError: (err) => toast.error("Transfer not completed", { description: err instanceof Error ? err.message : "Try again." }),
  });
}
