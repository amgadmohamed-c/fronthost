import type { CardType, FantasyCard } from "../domain/types";

export interface CardsRepository {
  /** the caller's card inventory, oldest first */
  listMyCards(leagueId: string): Promise<FantasyCard[]>;
  /** activate a card for the open gameweek; `idempotencyKey` makes retries safe */
  activateCard(leagueId: string, type: CardType, idempotencyKey: string): Promise<void>;
  /** return an active card to the inventory (before the deadline only) */
  cancelCard(leagueId: string, usageId: string): Promise<void>;
}
