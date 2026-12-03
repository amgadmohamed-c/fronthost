import { displayName } from "@/shared/lib/format";
import type { PlayerDetail, Position } from "../domain/types";

/** The league's players: real friends, straight from the salary sheet. */
// handle, pos, games, pts/game, old rating, new rating, old salary, new salary
type Row = [string, Position, number, number | null, number, number, number, number];
const rows: Row[] = [
  ["eyad", "GK", 0, null, 7.0, 6.2, 7.0, 6.2],
  ["3bassy", "GK", 4, 8.0, 4.6, 4.8, 5.0, 4.8],
  ["omar", "GK", 4, 10.0, 6.0, 6.8, 6.0, 6.8],
  ["amgad", "DEF", 6, 8.0, 5.8, 6.6, 8.12, 9.24],
  ["belal", "DEF", 6, 6.17, 4.5, 4.3, 6.3, 6.02],
  ["attay", "DEF", 5, 6.4, 6.8, 6.1, 9.52, 8.54],
  ["khedr", "DEF", 6, 6.67, 5.8, 5.8, 8.12, 8.12],
  ["farghal", "MID", 7, 7.57, 7.0, 7.2, 10.5, 10.8],
  ["bahr", "MID", 7, 9.71, 9.1, 9.6, 13.65, 14.4],
  ["abdelhameed", "MID", 6, 7.0, 8.6, 8.0, 12.9, 12.0],
  ["3wad", "MID", 5, 6.2, 6.5, 6.1, 9.75, 9.15],
  ["3esmat", "MID", 4, 7.5, 7.5, 7.5, 11.25, 11.25],
  ["khaled", "MID", 2, 4.0, 6.0, 5.7, 9.0, 8.55],
  ["ebrahim", "MID", 5, 9.6, 6.0, 6.8, 9.0, 10.2],
  ["mando", "ATT", 7, 9.86, 8.3, 8.8, 11.62, 12.32],
  ["hamza", "ATT", 6, 6.5, 7.5, 7.1, 10.5, 9.94],
  ["neblo", "ATT", 6, 7.5, 7.2, 7.2, 10.08, 10.08],
];

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;

export const playerFixtures: PlayerDetail[] = rows.map(([handle, position, games, pointsPerGame, oldRating, rating, oldPrice, price]) => ({
  id: handle,
  name: displayName(handle),
  shortName: displayName(handle),
  position,
  price,
  previousPrice: oldPrice,
  priceChange: round(price - oldPrice, 2),
  rating,
  previousRating: oldRating,
  ratingChange: round(rating - oldRating, 1),
  games,
  pointsPerGame,
  points: Math.round(games * (pointsPerGame ?? 0)),
  status: "AVAILABLE",
  priceHistory: [
    { label: "Old", price: oldPrice },
    { label: "Now", price },
  ],
}));
