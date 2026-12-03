import { mockCall, MockError } from "@/shared/lib/mock";
import type { GameweekAward, GameweekDetail } from "../domain/types";
import type { GameweeksRepository } from "./repository";
import { awardFixtures, gameweekFixtures, myPointsFixtures } from "./fixtures";

export const mockGameweeksRepository: GameweeksRepository = {
  listGameweeks: () => mockCall(() => gameweekFixtures, { empty: () => [] }),

  getGameweek: (leagueId, gameweekId) =>
    mockCall<GameweekDetail>(() => {
      void leagueId;
      const gameweek = gameweekFixtures.find((g) => g.id === gameweekId);
      if (!gameweek) throw new MockError("We couldn't find that gameweek.");
      return {
        gameweek,
        myPoints: myPointsFixtures[gameweekId] ?? null,
        award: awardFixtures.find((a) => a.gameweekId === gameweekId) ?? null,
      };
    }),

  listAwards: () => mockCall<GameweekAward[]>(() => awardFixtures, { empty: () => [] }),
};
