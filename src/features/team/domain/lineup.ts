import type { MyTeam, Position, Slot, TeamRules } from "./types";

type FilledSlot = Slot & { player: NonNullable<Slot["player"]> };

/** Starters per line from the team's effective rules (formation is DEF-MID-ATT, plus `goalkeepers`). */
export function lineDemand(rules: TeamRules): Record<Position, number> {
  const [def = 0, mid = 0, att = 0] = rules.formation.split("-").map(Number);
  return { GK: rules.goalkeepers, DEF: def, MID: mid, ATT: att };
}

export type SigningPlan =
  | { kind: "start"; role: "STARTER" }
  | { kind: "bench"; role: "SUB" }
  | { kind: "swap"; role: "STARTER" };

/**
 * Where a new signing can go. League rules with position constraints disabled allow any squad,
 * so the app uses the pitch shape (`team.rules.formation`) as the guide:
 *
 * - a free starting place -> start there;
 * - the starting five are full but a line has more players than the shape asks for (the legacy
 *   "one keeper + four strikers" squads) -> swap one of those surplus starters out, so the new
 *   defender/midfielder actually gets on the pitch;
 * - otherwise fill the bench, and only then swap someone out.
 */
export function planSigningSeat(team: MyTeam): SigningPlan {
  const starters = team.slots.filter((s) => s.role === "STARTER" && s.player);
  const subs = team.slots.filter((s) => s.role === "SUB" && s.player);

  if (starters.length < team.rules.starters) return { kind: "start", role: "STARTER" };

  const demand = lineDemand(team.rules);
  const counts = countStarters(starters);
  const hasSurplus = starters.some((s) => counts[s.player!.position] > (demand[s.player!.position] ?? 0));
  if (hasSurplus) return { kind: "swap", role: "STARTER" };

  if (subs.length < team.rules.subs) return { kind: "bench", role: "SUB" };

  return { kind: "swap", role: "STARTER" };
}

/**
 * Players to consider swapping out, most expendable first: surplus starters (so the shape moves
 * towards the formation), then the same line, then the rest. The only goalkeeper is kept unless
 * the incoming player is a goalkeeper too. Substitutes are included because they are squad members.
 */
export function signingCandidates(team: MyTeam, incoming: Position): FilledSlot[] {
  const filled = team.slots.filter((s): s is FilledSlot => !!s.player);
  if (!filled.length) return [];

  const demand = lineDemand(team.rules);
  const counts = countStarters(filled.filter((s) => s.role === "STARTER"));

  const isSurplus = (slot: FilledSlot) =>
    slot.role === "STARTER" && counts[slot.player.position] > (demand[slot.player.position] ?? 0);
  const keepsLastGoalkeeper = (slot: FilledSlot) =>
    slot.player.position === "GK" && counts.GK <= 1 && incoming !== "GK";

  // Never offer the only keeper to an outfield signing; fall back to the whole squad only for an
  // impossible squad (e.g. a single keeper), where there is nothing else to sell.
  const usable = filled.filter((s) => !keepsLastGoalkeeper(s));
  const pool = usable.length ? usable : filled;

  return [...pool].sort((a, b) => {
    const sameLine = Number(b.player.position === incoming) - Number(a.player.position === incoming);
    // A new keeper should replace the current one; outfield signings first take a surplus place
    // (say, one of four strikers) so the line they join gets stronger rather than swapped 1-for-1.
    if (incoming === "GK" && sameLine !== 0) return sameLine;
    const surplus = Number(isSurplus(b)) - Number(isSurplus(a));
    if (surplus !== 0) return surplus;
    if (sameLine !== 0) return sameLine;
    const role = Number(a.role === "SUB") - Number(b.role === "SUB");
    if (role !== 0) return role;
    return a.player.price - b.player.price;
  });
}

/** The cheapest candidate that makes the signing affordable; null when nothing works. */
export function pickOutgoing(team: MyTeam, incoming: Position, price: number): FilledSlot | null {
  const candidates = signingCandidates(team, incoming);
  return candidates.find((s) => team.budget.remaining + s.player.price >= price) ?? null;
}

function countStarters(starters: readonly Slot[]): Record<Position, number> {
  const counts: Record<Position, number> = { GK: 0, DEF: 0, MID: 0, ATT: 0 };
  for (const slot of starters) if (slot.player) counts[slot.player.position] += 1;
  return counts;
}
