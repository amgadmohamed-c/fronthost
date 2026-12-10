import { roundMoney } from "./lineup";
import type { MyTeam } from "./types";

/**
 * Budget figures from the players the squad actually holds (starters AND bench):
 * spent = sum of their prices, remaining = total - spent. Same maths everywhere, 2dp.
 *
 * Only safe while the prices are the ones the players were bought at (the mock store). In API mode
 * salaries can be reviewed after purchase, so the squad's current prices are *not* the money spent —
 * use `budgetFromRemaining` with the server's balance there.
 */
export function deriveBudget(total: number, prices: readonly number[]): MyTeam["budget"] {
  const spent = roundMoney(prices.reduce((sum, price) => sum + price, 0));
  return { total, spent, remaining: roundMoney(total - spent) };
}

/** What the current squad is worth at today's prices (starters AND bench). */
export const squadValue = (players: readonly { price: number }[]) => roundMoney(players.reduce((sum, player) => sum + player.price, 0));

/**
 * Budget figures when the balance is authoritative (the API debits/credits it on every transfer):
 * `remaining` is the server's figure, so a salary review can never change the money you have, and
 * the screen's affordability check uses exactly the money the server will check. `spent` is what is
 * no longer available (net of any sale); if a sale ever leaves more than the starting budget, the
 * meter's total follows it so the numbers stay coherent.
 */
export function budgetFromRemaining(total: number, remaining: number): MyTeam["budget"] {
  const left = roundMoney(remaining);
  const cap = Math.max(total, left);
  return { total: cap, spent: roundMoney(cap - left), remaining: left };
}

/** How a team's starting budget is reconstructed. */
export interface TeamBudgetInput {
  /** the current league rule: what a team created *today* would be seeded with */
  ruleBudget: number;
  /** the server's authoritative cash balance */
  remaining: number;
  /**
   * Balance before the team's oldest recorded transfer — the cash it was actually seeded with.
   * Null when the ledger is unavailable or a team has no transfers yet.
   */
  seed: number | null;
}

/**
 * The team's own starting budget, which is not always the league's current rule budget: a league
 * can raise `initialBudgetUnits` after teams already exist, and those teams keep the money they
 * were seeded with. Showing the new rule budget made a 46.00-seeded team read "14.70 of 55.00
 * used" — a 9.00 hole that never existed.
 *
 * The oldest transfer's `budgetBeforeUnits` is the true seed. Without a ledger, the current rule
 * budget is the best guess (and the only one that keeps a team created today exact). Either way
 * `remaining` stays the server's number, so affordability is unchanged.
 */
export function resolveTeamBudget({ ruleBudget, remaining, seed }: TeamBudgetInput): MyTeam["budget"] {
  const left = roundMoney(remaining);
  const known = seed !== null && Number.isFinite(seed) && seed >= left - 0.005 ? roundMoney(seed) : null;
  return budgetFromRemaining(known ?? Math.max(ruleBudget, left), left);
}
