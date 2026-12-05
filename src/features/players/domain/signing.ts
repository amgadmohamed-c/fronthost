import type { MyTeam } from "@/features/team";
<<<<<<< HEAD
import { pickOutgoing, planSigningSeat, signingCandidates } from "@/features/team/domain/lineup";
=======
import { planSeat, roundMoney } from "@/features/team";
>>>>>>> 8804801 (fix for lineups)
import { formatPrice } from "@/shared/lib/format";
import { isSelectable, statusReason, type Player } from "./types";

export interface Outgoing {
  id: string;
  name: string;
  price: number;
}

export type SigningCheck =
  | { kind: "blocked"; reason: string }
  | { kind: "ok"; outgoing: Outgoing | null; remainingAfter: number; warning?: string };

/** Money comparisons are 2dp; beat binary-float dust so an exact-budget signing isn't blocked. */
const EPSILON = 1e-9;

/**
 * Can this player be signed under the team's league rules (`team.rules`, never SQUAD_RULES)?
<<<<<<< HEAD
 * When the starting five is full, a surplus player (e.g. one of four strikers in a two-defender
 * shape) makes room, so defenders and midfielders can be signed too — not just a same-line swap.
 * The bench is filled before an otherwise balanced starter is replaced.
=======
 *
 * Seats follow the live formation: a free starter seat in the player's real line, else the
 * bench, else a same-line swap (so the shape still has a keeper and one player in every line).
 * The swap-out is the cheapest player of that line the sale can afford, keeping your best.
>>>>>>> 8804801 (fix for lineups)
 */
export function signingCheck(p: Player, team: MyTeam | null | undefined): SigningCheck {
  if (!team) return { kind: "blocked", reason: "Create your team on My team first." };
  if (!isSelectable(p)) return { kind: "blocked", reason: statusReason[p.status] ?? "Not available right now." };

  const squad = team.slots.flatMap((s) => (s.player ? [s.player] : []));
  if (squad.some((s) => s.id === p.id)) return { kind: "blocked", reason: `${p.name} is already in your squad.` };

  const remaining = team.budget.remaining;
  const freeLeft = team.rules.freeTransfers - team.transfers.used;
  const warning = p.status === "DOUBTFUL" ? (statusReason.DOUBTFUL ?? undefined) : freeLeft <= 0 ? "No free transfers left, so this one costs points." : undefined;
  const plan = planSigningSeat(team);

<<<<<<< HEAD
  if (plan.kind === "swap") {
    const out = pickOutgoing(team, p.position, p.price);
    if (!out) {
      const best = signingCandidates(team, p.position)[0];
      return {
        kind: "blocked",
        reason: best
          ? `Over budget by ${formatPrice(p.price - remaining - best.player.price)}, even with ${best.player.name} out.`
          : `No one in your squad can make room for ${p.name} (${team.rules.formation}).`,
      };
    }
    return {
      kind: "ok",
      outgoing: { id: out.player.id, name: out.player.name, price: out.player.price },
      remainingAfter: remaining + out.player.price - p.price,
      warning,
    };
  }

  if (p.price > remaining) return { kind: "blocked", reason: `Over budget by ${formatPrice(p.price - remaining)}.` };
  return { kind: "ok", outgoing: null, remainingAfter: remaining - p.price, warning };
=======
  const plan = planSeat(team, p.position);
  if (plan.kind === "blocked") return { kind: "blocked", reason: plan.reason };

  if (plan.kind === "start" || plan.kind === "bench") {
    if (p.price > remaining + EPSILON) return { kind: "blocked", reason: `Over budget by ${formatPrice(roundMoney(p.price - remaining))}.` };
    return { kind: "ok", outgoing: null, remainingAfter: roundMoney(remaining - p.price), warning };
  }

  const affordable = plan.candidates.filter((candidate) => remaining + candidate.player.price + EPSILON >= p.price);
  if (!affordable.length) {
    const best = plan.candidates.reduce((a, b) => (b.player.price > a.player.price ? b : a));
    return { kind: "blocked", reason: `Over budget by ${formatPrice(roundMoney(p.price - remaining - best.player.price))}, even with ${best.player.name} out.` };
  }
  const out = affordable[0]!;
  return {
    kind: "ok",
    outgoing: { id: out.player.id, name: out.player.name, price: out.player.price },
    remainingAfter: roundMoney(remaining + out.player.price - p.price),
    warning,
  };
>>>>>>> 8804801 (fix for lineups)
}
