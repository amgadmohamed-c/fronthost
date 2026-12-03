import { ApiError, apiFetch, type Dto } from "@/shared/api";
import type { CardType, FantasyCard } from "../domain/types";
import type { CardsRepository } from "./repository";

type CardDto = Dto<"MyCardResponseDto">;

/** Server messages are written for the UI: surface them, only fall back when they're missing. */
function friendly(err: unknown, fallback: string): Error {
  if (err instanceof ApiError) return err.status === 0 ? err : new Error(err.message || fallback);
  return new Error(fallback);
}

const toCard = (dto: CardDto): FantasyCard => ({
  inventoryId: dto.inventoryId,
  type: dto.type,
  source: dto.source,
  available: dto.available,
  usedInGameweekId: dto.usedInGameweekId ?? null,
  activeNow: dto.activeNow,
  usageId: dto.usageId ?? null,
});

export const apiCardsRepository: CardsRepository = {
  async listMyCards(leagueId: string): Promise<FantasyCard[]> {
    const dtos = await apiFetch<CardDto[]>(`/api/v1/leagues/${leagueId}/teams/me/cards`);
    return dtos.map(toCard);
  },

  async activateCard(leagueId: string, type: CardType, idempotencyKey: string): Promise<void> {
    try {
      // `type` is an untyped object in the spec (Nest DTO quirk): send the documented enum value.
      const body = { type, idempotencyKey } as unknown as Dto<"ActivateCardDto">;
      await apiFetch<Dto<"ActivateCardResponseDto">>(`/api/v1/leagues/${leagueId}/teams/me/cards/activate`, { method: "POST", body });
    } catch (err) {
      throw friendly(err, "That card couldn't be activated. Try again.");
    }
  },

  async cancelCard(leagueId: string, usageId: string): Promise<void> {
    try {
      await apiFetch<Dto<"CancelCardResponseDto">>(`/api/v1/leagues/${leagueId}/teams/me/cards/${usageId}/cancel`, { method: "POST" });
    } catch (err) {
      throw friendly(err, "That card couldn't be cancelled. Try again.");
    }
  },
};
