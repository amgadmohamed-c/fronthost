"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cardName, type CardType } from "../domain/types";
import { cardsRepository } from "../data";

export const cardKeys = { all: (leagueId: string) => ["cards", leagueId] as const };

export const useMyCards = (leagueId: string) =>
  useQuery({ queryKey: cardKeys.all(leagueId), queryFn: () => cardsRepository.listMyCards(leagueId) });

/** Activation is a committed change: refetch so the inventory reflects the server's truth. */
export function useActivateCard(leagueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (type: CardType) => cardsRepository.activateCard(leagueId, type, crypto.randomUUID()),
    onSuccess: (_res, type) => {
      void qc.invalidateQueries({ queryKey: cardKeys.all(leagueId) });
      toast.success(`${cardName(type)} is active`, { description: "It applies to the open gameweek." });
    },
    onError: (err) => toast.error("Card not activated", { description: err instanceof Error ? err.message : "Try again." }),
  });
}

export function useCancelCard(leagueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (usageId: string) => cardsRepository.cancelCard(leagueId, usageId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: cardKeys.all(leagueId) });
      toast.success("Card returned", { description: "It's back in your inventory." });
    },
    onError: (err) => toast.error("Card not cancelled", { description: err instanceof Error ? err.message : "Try again." }),
  });
}
