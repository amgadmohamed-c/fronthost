import type { Match, MatchLineups, MatchPlayerPoints, MatchStatLine } from "../domain/types";

const hours = (n: number) => new Date(Date.now() + n * 3_600_000).toISOString();

export const matchFixtures: Match[] = [
  { id: "m1", gameweekId: "gw4", status: "SCORED", scheduledAt: hours(-24 * 4), scoreA: 5, scoreB: 1 },
  { id: "m2", gameweekId: "gw5", status: "LINEUP_FINALIZED", scheduledAt: hours(50), scoreA: null, scoreB: null },
  { id: "m3", gameweekId: "gw5", status: "SCHEDULED", scheduledAt: hours(52), scoreA: null, scoreB: null },
];

export const lineupFixtures: Record<string, MatchLineups> = {
  m1: {
    A: [
      { playerId: "omar", name: "Omar", role: "STARTER" },
      { playerId: "amgad", name: "Amgad", role: "STARTER" },
      { playerId: "belal", name: "Belal", role: "STARTER" },
      { playerId: "bahr", name: "Bahr", role: "STARTER" },
      { playerId: "mando", name: "Mando", role: "STARTER" },
      { playerId: "3bassy", name: "3bassy", role: "SUBSTITUTE" },
    ],
    B: [
      { playerId: "tarek", name: "Tarek", role: "STARTER" },
      { playerId: "hany", name: "Hany", role: "STARTER" },
      { playerId: "sherif", name: "Sherif", role: "STARTER" },
      { playerId: "khaled", name: "Khaled", role: "STARTER" },
      { playerId: "adel", name: "Adel", role: "STARTER" },
      { playerId: "wael", name: "Wael", role: "SUBSTITUTE" },
    ],
  },
  m2: {
    A: [
      { playerId: "omar", name: "Omar", role: "STARTER" },
      { playerId: "amgad", name: "Amgad", role: "STARTER" },
      { playerId: "belal", name: "Belal", role: "STARTER" },
      { playerId: "bahr", name: "Bahr", role: "STARTER" },
      { playerId: "mando", name: "Mando", role: "STARTER" },
      { playerId: "3bassy", name: "3bassy", role: "SUBSTITUTE" },
    ],
    B: [
      { playerId: "tarek", name: "Tarek", role: "STARTER" },
      { playerId: "hany", name: "Hany", role: "STARTER" },
      { playerId: "sherif", name: "Sherif", role: "STARTER" },
      { playerId: "khaled", name: "Khaled", role: "STARTER" },
      { playerId: "adel", name: "Adel", role: "STARTER" },
      { playerId: "wael", name: "Wael", role: "SUBSTITUTE" },
    ],
  },
};

const blank = (playerId: string, name: string): MatchStatLine => ({
  playerId,
  name,
  minutesPlayed: 0,
  started: false,
  goals: 0,
  assists: 0,
  cleanSheet: false,
  saves: 0,
  penaltiesSaved: 0,
  goalsConceded: 0,
  defensiveContributions: 0,
  yellowCards: 0,
  redCards: 0,
  ownGoals: 0,
});

export const statFixtures: Record<string, MatchStatLine[]> = {
  m1: [
    { ...blank("omar", "Omar"), minutesPlayed: 90, started: true, saves: 3, cleanSheet: true },
    { ...blank("amgad", "Amgad"), minutesPlayed: 90, started: true, goals: 1, cleanSheet: true, defensiveContributions: 4 },
    { ...blank("belal", "Belal"), minutesPlayed: 90, started: true, assists: 1, cleanSheet: true },
    { ...blank("bahr", "Bahr"), minutesPlayed: 90, started: true, goals: 2, assists: 2, cleanSheet: true },
    { ...blank("mando", "Mando"), minutesPlayed: 90, started: true, goals: 2 },
    { ...blank("tarek", "Tarek"), minutesPlayed: 90, started: true, goals: 1, goalsConceded: 5 },
  ],
};

export const pointsFixtures: Record<string, MatchPlayerPoints[]> = {
  m1: [
    { playerId: "bahr", name: "Bahr", basePoints: 12, components: [
      { key: "appearance", quantity: 1, unitPoints: 1, totalPoints: 1 },
      { key: "goals", quantity: 2, unitPoints: 4, totalPoints: 8 },
      { key: "assists", quantity: 2, unitPoints: 1.5, totalPoints: 3 },
    ] },
    { playerId: "mando", name: "Mando", basePoints: 9, components: [
      { key: "appearance", quantity: 1, unitPoints: 1, totalPoints: 1 },
      { key: "goals", quantity: 2, unitPoints: 4, totalPoints: 8 },
    ] },
    { playerId: "amgad", name: "Amgad", basePoints: 8, components: [
      { key: "appearance", quantity: 1, unitPoints: 1, totalPoints: 1 },
      { key: "goals", quantity: 1, unitPoints: 4, totalPoints: 4 },
      { key: "cleanSheet", quantity: 1, unitPoints: 3, totalPoints: 3 },
    ] },
    { playerId: "omar", name: "Omar", basePoints: 6, components: [
      { key: "appearance", quantity: 1, unitPoints: 1, totalPoints: 1 },
      { key: "saves", quantity: 3, unitPoints: 1, totalPoints: 3 },
      { key: "cleanSheet", quantity: 1, unitPoints: 2, totalPoints: 2 },
    ] },
    { playerId: "belal", name: "Belal", basePoints: 2, components: [
      { key: "appearance", quantity: 1, unitPoints: 1, totalPoints: 1 },
      { key: "assists", quantity: 1, unitPoints: 1.5, totalPoints: 1.5 },
    ] },
  ],
};
