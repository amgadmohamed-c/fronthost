import type { Position } from "@/features/players";
import { displayName } from "@/shared/lib/format";
import type { DirectoryPlayer, Eligibility } from "../domain/types";

/** The league's real players: same handles as the market, plus who has claimed them. */
// handle, position, rating, salary, linkedUserId, eligibility
type Row = [string, Position, number, number, string | null, Eligibility?];

const rows: Row[] = [
  ["eyad", "GK", 6.2, 6.2, "mock-user"],
  ["omar", "GK", 6.8, 6.8, null],
  ["3bassy", "GK", 4.8, 4.8, null],
  ["amgad", "DEF", 6.6, 9.24, null],
  ["belal", "DEF", 4.3, 6.02, "u5"],
  ["attay", "DEF", 6.1, 8.54, null],
  ["khedr", "DEF", 5.8, 8.12, null],
  ["farghal", "MID", 7.2, 10.8, "u6"],
  ["bahr", "MID", 9.6, 14.4, "u2"],
  ["abdelhameed", "MID", 8.0, 12.0, "u8"],
  ["3wad", "MID", 6.1, 9.15, null],
  ["3esmat", "MID", 7.5, 11.25, "u7"],
  ["khaled", "MID", 5.7, 8.55, null, "ARCHIVED"],
  ["ebrahim", "MID", 6.8, 10.2, null],
  ["mando", "ATT", 8.8, 12.32, "u3"],
  ["hamza", "ATT", 7.1, 9.94, null],
  ["neblo", "ATT", 7.2, 10.08, null, "INELIGIBLE"],
];

export const directoryFixtures: DirectoryPlayer[] = rows.map(([handle, position, rating, price, linkedUserId, eligibility]) => ({
  id: handle,
  name: displayName(handle),
  position,
  secondaryPosition: null,
  rating,
  price,
  eligibility: eligibility ?? "ELIGIBLE",
  archived: eligibility === "ARCHIVED",
  linkedUserId,
}));
