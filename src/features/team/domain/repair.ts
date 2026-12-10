import { budgetFromRemaining } from "./budget";
import { buildLineup, countByLine, legalFormations, parseFormation, roundMoney, STARTER_LINES, type LineCounts, type Lineup } from "./lineup";
import type { MyTeam, Slot, SquadPlayer } from "./types";

export type FilledSlot = Slot & { player: SquadPlayer };

/**
 * Sell players back at their current price and rebuild the squad around whoever is left.
 * Like a transfer's outgoing half, a sale may leave an empty seat (the manager fills it from
 * the market); the money is credited immediately. Throws when an id isn't in the squad, so a
 * caller can never half-apply a sale.
 */
export function sellSquadPlayers(team: Pick<MyTeam, "slots" | "rules" | "budget">, playerIds: readonly string[]): SquadSale {
  const ids = new Set(playerIds);
  const sold = team.slots.filter((slot): slot is FilledSlot => !!slot.player && ids.has(slot.player.id));
  if (sold.length !== ids.size) throw new Error("That player isn't in your squad.");

  const kept = team.slots.filter((slot): slot is FilledSlot => !!slot.player && !ids.has(slot.player.id));
  const starters = kept.filter((slot) => slot.role === "STARTER").map((slot) => slot.player);
  const subs = kept.filter((slot) => slot.role === "SUB").map((slot) => slot.player);
  const lineup = buildLineup(starters, subs, team.rules);
  const refund = roundMoney(sold.reduce((sum, slot) => sum + slot.player.price, 0));
  const remaining = roundMoney(team.budget.remaining + refund);

  return { lineup, sold, refund, budget: budgetFromRemaining(team.budget.total, remaining) };
}

export interface SquadSale {
  /** the rebuilt squad (empty seats projected) */
  lineup: Lineup;
  sold: FilledSlot[];
  refund: number;
  budget: MyTeam["budget"];
}

/** The starters each line may hold in the shape the team is meant to play. */
export function shapeCaps(team: Pick<MyTeam, "rules">): LineCounts {
  const { rules } = team;
  const code = rules.formations.includes(rules.formation) ? rules.formation : legalFormations(rules)[0];
  return { GK: rules.goalkeepers, ...(code ? parseFormation(code) : { DEF: 0, MID: 0, ATT: 0 }) };
}

/** Best player first: points per game, then rating, then experience, then price. */
const betterPlayer = (a: SquadPlayer, b: SquadPlayer) =>
  (b.pointsPerGame ?? -1) - (a.pointsPerGame ?? -1) ||
  b.rating - a.rating ||
  b.games - a.games ||
  b.price - a.price ||
  a.name.localeCompare(b.name);

export interface SquadRepair {
  /** players who keep a place: the projected XI first, then the bench */
  keep: FilledSlot[];
  /** players who can't be fielded in the fixed shape and should be sold back */
  sell: FilledSlot[];
  /** money credited by selling them */
  refund: number;
  /** the squad rebuilt into the fixed shape (empty seats projected) */
  lineup: Lineup;
  /** true when the current sheet differs from the repaired one */
  needed: boolean;
}

/**
 * Put a squad back into the league's fixed shape. Deployed teams predate the 1-2-1 rule:
 * some carry a second defender in the XI, or two players on a one-seat bench. The repair keeps
 * the best legal XI plus the single substitute and sells everyone who cannot be fielded, so the
 * manager gets that money back to buy the positions they are missing.
 */
export function repairPlan(team: Pick<MyTeam, "slots" | "rules">): SquadRepair {
  const caps = shapeCaps(team);
  const filled = team.slots.filter((slot): slot is FilledSlot => !!slot.player);
  const starterKeep = new Set<FilledSlot>();

  // Fill each line with the best players available for it (a bench player can cover a hole);
  // the rest compete for the single bench seat and the weakest are sold.
  for (const line of STARTER_LINES) {
    filled
      .filter((slot) => slot.player.position === line)
      .sort((a, b) => betterPlayer(a.player, b.player))
      .slice(0, caps[line])
      .forEach((slot) => starterKeep.add(slot));
  }

  const spare = filled.filter((slot) => !starterKeep.has(slot)).sort((a, b) => betterPlayer(a.player, b.player));
  const benchKeep = new Set(spare.slice(0, Math.max(0, team.rules.subs)));
  const sell = spare.filter((slot) => !benchKeep.has(slot));

  const starters = filled.filter((slot) => starterKeep.has(slot)).map((slot) => slot.player);
  const subs = filled.filter((slot) => benchKeep.has(slot)).map((slot) => slot.player);
  const lineup = buildLineup(starters, subs, team.rules);
  const refund = roundMoney(sell.reduce((sum, slot) => sum + slot.player.price, 0));

  // Only a real rule breach asks for a repair: too many starters in a line, more bench seats than
  // the league allows, a squad past its size, or a formation the league doesn't publish.
  const currentStarters = team.slots.flatMap((slot) => (slot.role === "STARTER" && slot.player ? [slot.player] : []));
  const counts = countByLine(currentStarters);
  const lineOverflow = STARTER_LINES.some((line) => counts[line] > caps[line]);
  const extraBench = team.slots.filter((slot) => slot.role === "SUB").length > team.rules.subs;
  const overSize = filled.length > team.rules.starters + team.rules.subs;
  const oddFormation = !team.rules.formations.includes(team.rules.formation);
  const needed = lineOverflow || extraBench || overSize || oddFormation;

  return { keep: [...starterKeep, ...benchKeep], sell, refund, lineup, needed };
}
