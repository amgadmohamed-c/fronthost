import type { Leaderboard } from "../domain/types";

// Managers are the league's own players. "eyad" is the signed-in user.
type Row = [teamId: string, teamName: string, manager: string, rank: number, previousRank: number, total: number, gw: number, isYou?: boolean];
const rows: Row[] = [
  ["t2", "Bahr Rush", "Bahr", 1, 1, 334, 71],
  ["t1", "Eyad's Hoomies", "Eyad", 2, 4, 312, 88, true],
  ["t3", "Mando Magic", "Mando", 3, 2, 305, 54],
  ["t4", "Omar's Wall", "Omar", 4, 3, 298, 61],
  ["t5", "Farghal FC", "Farghal", 5, 6, 271, 66],
  ["t6", "Amgad Army", "Amgad", 6, 5, 262, 49],
  ["t7", "3esmat Express", "3esmat", 7, 8, 241, 63],
  ["t8", "Abdelhameed United", "Abdelhameed", 8, 7, 228, 40],
];

export const leaderboardFixture: Leaderboard = {
  leagueId: "sunday-league",
  gameweek: 4,
  standings: rows.map(([teamId, teamName, managerName, rank, previousRank, totalPoints, gameweekPoints, isYou = false]) => ({
    teamId,
    teamName,
    managerName,
    initials: managerName.slice(0, 2).toUpperCase(),
    rank,
    previousRank,
    totalPoints,
    gameweekPoints,
    isYou,
  })),
};
