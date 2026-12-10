"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { formatPrice } from "@/shared/lib/format";
import type { SignablePlayer } from "../domain/types";
import { teamRepository } from "../data";
import type { SubstitutePlayerInput } from "../data/repository";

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

/**
 * Sell squad members at their current price. Unlike a transfer, nobody comes in: the seat is
 * emptied and the money is credited, so the manager can buy the position they actually need.
 */
export function useSellPlayers(leagueId: string, onSold?: (playerIds: string[]) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (playerIds: string[]) => teamRepository.sellPlayers(leagueId, playerIds),
    onSuccess: (team, playerIds) => {
      qc.setQueryData(teamKeys.mine(leagueId), team);
      toast.success(playerIds.length === 1 ? "Player sold" : `${playerIds.length} players sold`, {
        description: `You have ${formatPrice(team.budget.remaining)} to spend.`,
      });
      onSold?.(playerIds);
    },
    onError: (err) => toast.error("Sale not completed", { description: err instanceof Error ? err.message : "Try again." }),
  });
}

/** Put an illegally-shaped squad back into 1-2-1, refunding anyone who can't be fielded. */
export function useRepairSquad(leagueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => teamRepository.repairSquad(leagueId),
    onSuccess: (team) => {
      qc.setQueryData(teamKeys.mine(leagueId), team);
      toast.success("Squad fixed", {
        description: `Your ${team.rules.formation} shape is back. You have ${formatPrice(team.budget.remaining)} to spend.`,
      });
    },
    onError: (err) => toast.error("Squad not fixed", { description: err instanceof Error ? err.message : "Try again." }),
  });
}

/**
 * Bench ↔ XI substitution. The repository validates the resulting formation (cross-position is
 * fine; an illegal XI is rejected), returns the rebuilt lineup, and the query cache is updated in
 * place so the pitch and list redraw without a refetch or page reload.
 */
export function useSubstitutePlayer(leagueId: string, onSubstituted?: (team: Awaited<ReturnType<typeof teamRepository.substitutePlayer>>, input: SubstitutePlayerInput) => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SubstitutePlayerInput) => teamRepository.substitutePlayer(leagueId, input),
    onSuccess: (team, input) => {
      qc.setQueryData(teamKeys.mine(leagueId), team);
      const bench = team.slots.find((s) => s.player?.id === input.benchPlayerId)?.player;
      const starter = team.slots.find((s) => s.player?.id === input.starterPlayerId)?.player;
      toast.success(`${bench?.name ?? "Substitute"} is in the XI`, {
        description: starter ? `${starter.name} moves to the bench.` : "The lineup is updated.",
      });
      onSubstituted?.(team, input);
    },
    onError: (err) => toast.error("Substitution not completed", { description: err instanceof Error ? err.message : "Try again." }),
  });
}
