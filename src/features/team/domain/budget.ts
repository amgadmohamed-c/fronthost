import { roundMoney } from "./lineup";
import type { MyTeam } from "./types";

/**
 * Budget figures from the players the squad actually holds (starters AND bench):
 * spent = sum of their prices, remaining = total - spent. Same maths everywhere, 2dp.
 */
export function deriveBudget(total: number, prices: readonly number[]): MyTeam["budget"] {
  const spent = roundMoney(prices.reduce((sum, price) => sum + price, 0));
  return { total, spent, remaining: roundMoney(total - spent) };
}