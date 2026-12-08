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
