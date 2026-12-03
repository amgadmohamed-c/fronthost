import { displayName } from "@/shared/lib/format";
import { formationPositions, SQUAD_RULES, type MyTeam, type SquadPlayer } from "../domain/types";

const p = (handle: string, position: SquadPlayer["position"], price: number, rating: number, games: number, pointsPerGame: number | null): SquadPlayer => ({
  id: handle,
  name: displayName(handle),
  shortName: displayName(handle),
  position,
  price,
  rating,
  games,
  pointsPerGame,
  points: Math.round(games * (pointsPerGame ?? 0)),
  status: "AVAILABLE",
});

// Same ids as the players market so links line up (in the real API the team endpoint embeds these).
// Requested khedr (DEF) + farghal (sub) came to 61.68 > 55, so belal and 3bassy keep it legal.
const starting = [
  p("omar", "GK", 6.8, 6.8, 4, 10.0),
  p("amgad", "DEF", 9.24, 6.6, 6, 8.0),
  p("belal", "DEF", 6.02, 4.3, 6, 6.17),
  p("bahr", "MID", 14.4, 9.6, 7, 9.71),
  p("mando", "ATT", 12.32, 8.8, 7, 9.86),
];
const sub = p("3bassy", "GK", 4.8, 4.8, 4, 8.0);

const positions = formationPositions(SQUAD_RULES.defaultFormation, SQUAD_RULES.goalkeepers);
const spent = Math.round([...starting, sub].reduce((sum, s) => sum + s.price, 0) * 100) / 100;

export const myTeamFixture: MyTeam = {
  id: "t1",
  leagueId: "sunday-league",
  name: "Eyad's Hoomies",
  slots: [
    ...positions.map((position, i) => ({ id: `s${i + 1}`, role: "STARTER" as const, position, player: starting[i] ?? null })),
    { id: "sub1", role: "SUB", position: sub.position, player: sub },
  ],
  captainId: "bahr",
  budget: { total: SQUAD_RULES.budget, spent, remaining: Math.round((SQUAD_RULES.budget - spent) * 100) / 100 },
  transfers: { free: 1, used: 0 },
  gameweek: { number: 5, status: "OPEN", deadline: new Date(Date.now() + 52 * 3_600_000).toISOString() },
  totalPoints: 312,
  rank: 2,
  managers: 8,
  rules: {
    budget: SQUAD_RULES.budget,
    starters: SQUAD_RULES.starters,
    subs: SQUAD_RULES.subs,
    goalkeepers: SQUAD_RULES.goalkeepers,
    formation: SQUAD_RULES.defaultFormation,
    formations: [...SQUAD_RULES.formations],
    freeTransfers: 1,
  },
};
