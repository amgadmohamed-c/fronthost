import type { MyTeam } from "@/features/team";
import { formatPrice } from "@/shared/lib/format";
import { lineLabel } from "@/shared/pitch";
import { isSelectable, statusReason, type Player } from "./types";

export interface Outgoing {
  id: string;
  name: string;
  price: number;
}

export type SigningCheck =
  | { kind: "blocked"; reason: string }
  | { kind: "ok"; outgoing: Outgoing | null; remainingAfter: number; warning?: string };

/**
 * Can this player be signed under the team's league rules (`team.rules`, never SQUAD_RULES)?
 * Full squad: the swap is like-for-like (same position) so the formation and the 1-GK rule still hold;
 * we pick the cheapest same-position player whose salary covers the gap, keeping your best one.
 */
export function signingCheck(p: Player, team: MyTeam | null | undefined): SigningCheck {
  if (!team) return { kind: "blocked", reason: "Create your team on My team first." };
  if (!isSelectable(p)) return { kind: "blocked", reason: statusReason[p.status] ?? "Not available right now." };

  const squad = team.slots.flatMap((s) => (s.player ? [s.player] : []));
  if (squad.some((s) => s.id === p.id)) return { kind: "blocked", reason: `${p.name} is already in your squad.` };

  const remaining = team.budget.remaining;
  const size = team.rules.starters + team.rules.subs;
  const freeLeft = team.rules.freeTransfers - team.transfers.used;
  const warning = p.status === "DOUBTFUL" ? (statusReason.DOUBTFUL ?? undefined) : freeLeft <= 0 ? "No free transfers left, so this one costs points." : undefined;

  if (squad.length < size) {
    if (p.price > remaining) return { kind: "blocked", reason: `Over budget by ${formatPrice(p.price - remaining)}.` };
    return { kind: "ok", outgoing: null, remainingAfter: remaining - p.price, warning };
  }

  const candidates = squad.filter((s) => s.position === p.position).sort((a, b) => b.price - a.price);
  if (!candidates.length)
    return { kind: "blocked", reason: `No ${lineLabel[p.position].toLowerCase()} in your squad to swap out (${team.rules.formation}).` };
  const affordable = candidates.filter((c) => remaining + c.price >= p.price);
  if (!affordable.length) {
    const best = candidates[0]!;
    return { kind: "blocked", reason: `Over budget by ${formatPrice(p.price - remaining - best.price)}, even with ${best.name} out.` };
  }
  const out = affordable[affordable.length - 1]!;
  return { kind: "ok", outgoing: { id: out.id, name: out.name, price: out.price }, remainingAfter: remaining + out.price - p.price, warning };
}
