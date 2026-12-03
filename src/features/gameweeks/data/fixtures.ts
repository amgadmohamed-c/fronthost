import type { Gameweek, GameweekAward, GameweekPoints } from "../domain/types";

const hours = (n: number) => new Date(Date.now() + n * 3_600_000).toISOString();

/** Mock league timeline: 1–4 finalized, 5 open, 6 upcoming. Matches the overview hero's "GW5 open". */
export const gameweekFixtures: Gameweek[] = [
  { id: "gw1", number: 1, status: "FINALIZED", startsAt: hours(-24 * 28), endsAt: hours(-24 * 21), transferDeadline: hours(-24 * 29), marketLocked: true },
  { id: "gw2", number: 2, status: "FINALIZED", startsAt: hours(-24 * 21), endsAt: hours(-24 * 14), transferDeadline: hours(-24 * 22), marketLocked: true },
  { id: "gw3", number: 3, status: "FINALIZED", startsAt: hours(-24 * 14), endsAt: hours(-24 * 7), transferDeadline: hours(-24 * 15), marketLocked: true },
  { id: "gw4", number: 4, status: "FINALIZED", startsAt: hours(-24 * 7), endsAt: hours(-24 * 3), transferDeadline: hours(-24 * 8), marketLocked: true },
  { id: "gw5", number: 5, status: "OPEN", startsAt: hours(24 * 2), endsAt: hours(24 * 4), transferDeadline: hours(52), marketLocked: false },
  { id: "gw6", number: 6, status: "UPCOMING", startsAt: hours(24 * 9), endsAt: hours(24 * 11), transferDeadline: hours(24 * 8 + 4), marketLocked: false },
];

/** Breakdown for the last finalized gameweek (GW4). */
export const myPointsFixtures: Record<string, GameweekPoints> = {
  gw4: {
    gameweekId: "gw4",
    finalized: true,
    totalPoints: 49,
    playersPoints: 49,
    transferPenalty: 0,
    captainPlayerId: "bahr",
    activeCards: [],
    droppedCards: [],
    players: [
      { playerId: "omar", name: "Omar", slot: "STARTER", basePoints: 6, captainRule: "NONE", multiplier: 1, countedPoints: 6, counted: true },
      { playerId: "amgad", name: "Amgad", slot: "STARTER", basePoints: 8, captainRule: "NONE", multiplier: 1, countedPoints: 8, counted: true },
      { playerId: "belal", name: "Belal", slot: "STARTER", basePoints: 2, captainRule: "NONE", multiplier: 1, countedPoints: 2, counted: true },
      { playerId: "bahr", name: "Bahr", slot: "STARTER", basePoints: 12, captainRule: "CAPTAIN", multiplier: 2, countedPoints: 24, counted: true },
      { playerId: "mando", name: "Mando", slot: "STARTER", basePoints: 9, captainRule: "NONE", multiplier: 1, countedPoints: 9, counted: true },
      { playerId: "3bassy", name: "3bassy", slot: "SUBSTITUTE", basePoints: 3, captainRule: "NONE", multiplier: 1, countedPoints: 0, counted: false },
    ],
  },
};

export const awardFixtures: GameweekAward[] = [
  {
    gameweekId: "gw4",
    gameweekNumber: 4,
    playerId: "bahr",
    playerName: "Bahr",
    reason: "Ran the midfield: a goal, two assists and a clean sheet in a 5–1 win.",
    createdAt: hours(-24 * 3),
  },
];
