import type { FormationCode, MyTeam, SquadPlayer } from "@/features/team/domain/types";
import { canSwap, planSeat, previewSwap, roundMoney, swapBlockReason, swapCandidates } from "@/features/team/domain/lineup";
import { formatPrice } from "@/shared/lib/format";
import { isSelectable, statusReason, type Player, type Position } from "./types";

export interface Outgoing {
  id: string;
  name: string;
  price: number;
  position: Position;
}

/** One squad member the manager could replace with the player on screen. */
export interface SwapOption extends Outgoing {
  role: "STARTER" | "SUB";
  /** false = selling them would break the shape (no keeper / no defender / ...) or can't be afforded */
  allowed: boolean;
  /** why it's not allowed, for the disabled row */
  reason: string | null;
}

export type SigningCheck =
  | { kind: "blocked"; reason: string }
  | {
      kind: "ok";
      outgoing: Outgoing | null;
      remainingAfter: number;
      warning?: string;
      /** the squad is full (or too tight on budget): somebody has to go out */
      mustSwap: boolean;
      /** everyone in the squad, with whether they can be the one replaced */
      options: SwapOption[];
      formationBefore: FormationCode;
      formationAfter: FormationCode;
    };

/** Money comparisons are 2dp; beat binary-float dust so an exact-budget signing isn't blocked. */
const EPSILON = 1e-9;

/** The market's player as the squad would hold them (only used to preview the shape). */
const asSquadPlayer = (p: Player): SquadPlayer => ({
  id: p.id,
  name: p.name,
  shortName: p.shortName,
  position: p.position,
  price: p.price,
  rating: p.rating,
  games: 0,
  pointsPerGame: null,
  points: 0,
  status: "AVAILABLE",
});

/**
 * Can this player be signed under the team's league rules (`team.rules`, never SQUAD_RULES)?
 *
 * The formation is fixed (1-2-1), so a starter can only be replaced by a player from the same
 * line; the substitute slot is position-free. The resulting XI is always validated, and the
 * formation after the swap is reported (`formationAfter`). `outId` is the manager's pick; leave it
 * `undefined` to let the app suggest the most sensible swap (like-for-like first, then the bench,
 * cheapest that the sale can afford).
 */
export function signingCheck(p: Player, team: MyTeam | null | undefined, outId?: string | null): SigningCheck {
  if (!team) return { kind: "blocked", reason: "Create your team on My team first." };
  if (!isSelectable(p)) return { kind: "blocked", reason: statusReason[p.status] ?? "Not available right now." };

  const filled = team.slots.flatMap((s) => (s.player ? [{ ...s, player: s.player }] : []));
  if (filled.some((s) => s.player.id === p.id)) return { kind: "blocked", reason: `${p.name} is already in your squad.` };

  const remaining = team.budget.remaining;
  const freeLeft = team.rules.freeTransfers - team.transfers.used;
  const warning = p.status === "DOUBTFUL" ? (statusReason.DOUBTFUL ?? undefined) : freeLeft <= 0 ? "No free transfers left, so this one costs points." : undefined;

  const plan = planSeat(team, p.position);
  if (plan.kind === "blocked") return { kind: "blocked", reason: plan.reason };
  const mustSwap = plan.kind === "swap";

  const options: SwapOption[] = filled.map((s) => {
    const shapeReason = swapBlockReason(team, s, p.position);
    const afford = remaining + s.player.price + EPSILON >= p.price;
    return {
      id: s.player.id,
      name: s.player.name,
      price: s.player.price,
      position: s.player.position,
      role: s.role,
      allowed: !shapeReason && afford,
      reason: shapeReason ?? (afford ? null : `Over budget by ${formatPrice(roundMoney(p.price - remaining - s.player.price))}`),
    };
  });

  const finish = (out: Outgoing | null): SigningCheck => ({
    kind: "ok",
    outgoing: out,
    remainingAfter: roundMoney(remaining + (out?.price ?? 0) - p.price),
    warning,
    mustSwap,
    options,
    formationBefore: team.rules.formation,
    formationAfter: previewSwap(team, asSquadPlayer(p), out?.id ?? null).formation,
  });
  const toOutgoing = (o: SwapOption): Outgoing => ({ id: o.id, name: o.name, price: o.price, position: o.position });

  // the manager picked someone: honour it when it's legal and affordable, otherwise say why not
  if (outId) {
    const chosen = options.find((o) => o.id === outId);
    if (chosen?.allowed) return finish(toOutgoing(chosen));
    return { kind: "blocked", reason: chosen?.reason ? `${chosen.name}: ${chosen.reason.toLowerCase()}.` : "Pick someone from your squad to replace." };
  }

  // a free seat and enough money: a plain signing, nobody goes out
  const overBudget = p.price > remaining + EPSILON;
  if (!mustSwap && !overBudget) return finish(null);

  // someone has to go: suggest the best-fitting sale that works
  const suggested = swapCandidates(team, p.position).find((c) => canSwap(team, c, p.position) && remaining + c.player.price + EPSILON >= p.price);
  if (suggested) {
    return finish({ id: suggested.player.id, name: suggested.player.name, price: suggested.player.price, position: suggested.player.position });
  }
  if (!mustSwap) return { kind: "blocked", reason: `Over budget by ${formatPrice(roundMoney(p.price - remaining))}, and nobody can go out without breaking your shape.` };
  const best = options.reduce<SwapOption | null>((a, o) => (!o.reason || o.reason.startsWith("Over budget") ? (!a || o.price > a.price ? o : a) : a), null);
  return best
    ? { kind: "blocked", reason: `Over budget by ${formatPrice(roundMoney(p.price - remaining - best.price))}, even with ${best.name} out.` }
    : { kind: "blocked", reason: "Nobody in your squad can make room without breaking the shape." };
}