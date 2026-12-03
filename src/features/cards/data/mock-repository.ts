import { mockCall, MockError } from "@/shared/lib/mock";
import type { CardType, FantasyCard } from "../domain/types";
import type { CardsRepository } from "./repository";
import { cardFixtures } from "./fixtures";

// In-memory inventory so activate/cancel feel real this session (nothing hits a server in mock mode).
let cards: FantasyCard[] = structuredClone(cardFixtures);

export const mockCardsRepository: CardsRepository = {
  listMyCards: () => mockCall(() => cards, { empty: () => [] }),

  activateCard: (leagueId, type: CardType, idempotencyKey: string) =>
    mockCall(() => {
      void leagueId;
      void idempotencyKey;
      const card = cards.find((c) => c.type === type);
      if (!card) throw new MockError("You don't own that card.");
      if (card.activeNow) return; // idempotent replay
      if (!card.available) throw new MockError(`${type} has already been used this season.`);
      cards = cards.map((c) =>
        c.inventoryId === card.inventoryId ? { ...c, available: false, activeNow: true, usageId: `usage-${c.type}`, usedInGameweekId: "gw5" } : c,
      );
    }),

  cancelCard: (leagueId, usageId: string) =>
    mockCall(() => {
      void leagueId;
      const card = cards.find((c) => c.usageId === usageId);
      if (!card) throw new MockError("That card isn't active.");
      cards = cards.map((c) => (c.usageId === usageId ? { ...c, available: true, activeNow: false, usageId: null, usedInGameweekId: null } : c));
    }),
};
