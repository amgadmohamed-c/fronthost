import type { NotificationItem } from "../domain/types";

const hours = (n: number) => new Date(Date.now() + n * 3_600_000).toISOString();

export const notificationFixtures: NotificationItem[] = [
  {
    id: "n1",
    type: "WEEKLY_AWARD",
    payload: { gameweekNumber: 4, playerId: "bahr", playerName: "Bahr" },
    readAt: null,
    createdAt: hours(-3),
  },
  {
    id: "n2",
    type: "GAMEWEEK_RESULTS_PUBLISHED",
    payload: { gameweekNumber: 4 },
    readAt: null,
    createdAt: hours(-4),
  },
  {
    id: "n3",
    type: "GAMEWEEK_RESULTS_PUBLISHED",
    payload: { gameweekNumber: 3 },
    readAt: hours(-24 * 6),
    createdAt: hours(-24 * 7),
  },
  {
    id: "n4",
    type: "WEEKLY_AWARD",
    payload: { gameweekNumber: 2, playerId: "mando", playerName: "Mando" },
    readAt: hours(-24 * 13),
    createdAt: hours(-24 * 14),
  },
];
