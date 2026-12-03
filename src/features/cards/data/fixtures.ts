import type { FantasyCard } from "../domain/types";

/** One of each card: three fresh, one spent last gameweek. */
export const cardFixtures: FantasyCard[] = [
  { inventoryId: "card-tc", type: "TRIPLE_CAPTAIN", source: "SEASON_GRANT", available: true, usedInGameweekId: null, activeNow: false, usageId: null },
  { inventoryId: "card-wc", type: "WILDCARD", source: "SEASON_GRANT", available: true, usedInGameweekId: null, activeNow: false, usageId: null },
  { inventoryId: "card-fh", type: "FREE_HIT", source: "SEASON_GRANT", available: true, usedInGameweekId: null, activeNow: false, usageId: null },
  { inventoryId: "card-bb", type: "BENCH_BOOST", source: "ACHIEVEMENT", available: false, usedInGameweekId: "gw4", activeNow: false, usageId: "usage-bb" },
];
