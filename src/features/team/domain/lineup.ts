import { lineLabel } from "@/shared/pitch";
import type { FormationCode, MyTeam, Position, SignablePlayer, Slot, SquadPlayer, TeamRules } from "./types";

/** The outfield lines, in the order they're drawn from the back. */
export const OUTFIELD_LINES = ["DEF", "MID", "ATT"] as const;
export type OutfieldLine = (typeof OUTFIELD_LINES)[number];

/** All lines a starter can occupy, goalkeeper first (pitch order). */
export const STARTER_LINES: readonly Position[] = ["GK", "DEF", "MID", "ATT"];

export type LineCounts = Record<Position, number>;

export const zeroCounts = (): LineCounts => ({ GK: 0, DEF: 0, MID: 0, ATT: 0 });

export const roundMoney = (value: number) => Math.round(value * 100) / 100;

export function countByLine(players: readonly { position: Position }[]): LineCounts {
  const counts = zeroCounts();
  for (const player of players) counts[player.position] += 1;
  return counts;
}

export interface LineBounds {
  /** every outfield line starts at least this many (the formation never loses a line) */
  min: number;
  /** a single line can't take so many that another line can't reach its minimum */
  max: number;
}

export function lineBounds(rules: Pick<TeamRules, "starters" | "goalkeepers">): LineBounds {
  const outfield = Math.max(0, rules.starters - rules.goalkeepers);
  return { min: 1, max: Math.max(1, outfield - (OUTFIELD_LINES.length - 1)) };
}

export interface FormationShape {
  code: FormationCode;
  /** starters the shape asks for, per line (GK included) */
  demand: LineCounts;
}

/**
 * The shape a squad currently is, or is building toward.
 *
 * Selected players keep their real line. Empty seats are projected into the lines that
 * keep the shape legal: exactly `goalkeepers` keepers, and at least one player in every
 * outfield line. With 5 starters + 1 GK that means one line doubles up (2-1-1, 1-2-1 or
 * 1-1-2) — the shape follows whoever you sign instead of being fixed up front.
 */
export function resolveFormation(starters: readonly { position: Position }[], rules: Pick<TeamRules, "starters" | "goalkeepers">): FormationShape {
  const counts = countByLine(starters);
  const outfield = Math.max(0, rules.starters - rules.goalkeepers);
  const { min, max } = lineBounds(rules);
  const demand = zeroCounts();
  demand.GK = Math.max(rules.goalkeepers, counts.GK);

  // If the server already holds an illegal shape, mirror it so no player disappears.
  const projected = OUTFIELD_LINES.reduce((total, line) => total + Math.max(min, counts[line]), 0);
  const overfull = OUTFIELD_LINES.some((line) => counts[line] > max) || projected > outfield;

  if (overfull) {
    for (const line of OUTFIELD_LINES) demand[line] = counts[line];
  } else {
    let total = 0;
    for (const line of OUTFIELD_LINES) {
      demand[line] = Math.max(min, counts[line]);
      total += demand[line];
    }
    // Fill the leftover seats where they unblock a missing line first (so every projected
    // empty seat can actually be signed into), then honour the line the manager has picked
    // most into — "I picked two midfielders" reads back as 1-2-1.
    let empty = outfield - total;
    while (empty > 0) {
      const line = OUTFIELD_LINES.filter((l) => demand[l] < max).sort(
        (a, b) => (counts[a] === 0 ? 0 : 1) - (counts[b] === 0 ? 0 : 1) || counts[b] - counts[a] || OUTFIELD_LINES.indexOf(a) - OUTFIELD_LINES.indexOf(b),
      )[0];
      if (!line) break;
      demand[line] += 1;
      empty -= 1;
    }
  }

  return { code: `${demand.DEF}-${demand.MID}-${demand.ATT}` as FormationCode, demand };
}

export interface Lineup {
  slots: Slot[];
  formation: FormationCode;
}

/**
 * The pitch never shows more than `rules.starters` players. If the server (or a mislabelled slot)
 * hands us extra starters, keep a legal XI (goalkeepers first, then one of every outfield line,
 * then the rest in order up to each line's max) and move the extras to the bench.
 */
export function capStarters<T extends { position: Position }>(
  starters: readonly T[],
  rules: Pick<TeamRules, "starters" | "goalkeepers">,
): { starters: T[]; demoted: T[] } {
  const { max } = lineBounds(rules);
  const outfieldCapacity = Math.max(0, rules.starters - rules.goalkeepers);
  const legal =
    starters.filter((p) => p.position !== "GK").length <= outfieldCapacity &&
    starters.filter((p) => p.position === "GK").length <= rules.goalkeepers &&
    OUTFIELD_LINES.every((line) => starters.filter((p) => p.position === line).length <= max);
  if (legal) return { starters: [...starters], demoted: [] };
  const kept = new Set<T>();
  const counts = zeroCounts();
  const take = (player: T) => {
    kept.add(player);
    counts[player.position] += 1;
  };
  for (const player of starters) if (player.position === "GK" && counts.GK < rules.goalkeepers) take(player);
  for (const line of OUTFIELD_LINES) {
    const first = starters.find((p) => p.position === line && !kept.has(p));
    if (first && kept.size - counts.GK < outfieldCapacity) take(first);
  }
  for (const player of starters) {
    if (kept.size - counts.GK >= outfieldCapacity) break;
    if (kept.has(player) || player.position === "GK" || counts[player.position] >= max) continue;
    take(player);
  }
  return { starters: starters.filter((p) => kept.has(p)), demoted: starters.filter((p) => !kept.has(p)) };
}

/** Rebuild starter + bench slots from the players a squad owns, projecting empty seats. */
export function buildLineup(rawStarters: readonly SquadPlayer[], rawSubs: readonly (SquadPlayer | null)[], rules: TeamRules): Lineup {
  // A bench player whose line has no starter belongs on the pitch (e.g. you sold your only
  // defender but a defender sits on the bench).
  const pool = [...rawStarters];
  const bench = rawSubs.filter((p): p is SquadPlayer => !!p);
  for (const line of STARTER_LINES) {
    const needed = line === "GK" ? rules.goalkeepers : 1;
    while (pool.filter((p) => p.position === line).length < needed) {
      const i = bench.findIndex((p) => p.position === line);
      if (i < 0) break;
      pool.push(...bench.splice(i, 1));
    }
  }
  const { starters, demoted } = capStarters(pool, rules);
  const subs = [...bench, ...demoted];
  const { code, demand } = resolveFormation(starters, rules);
  const slots: Slot[] = [];
  const placed = new Set<string>();

  for (const line of STARTER_LINES) {
    const pool = starters.filter((player) => player.position === line);
    const seats = Math.max(demand[line], pool.length);
    for (let i = 0; i < seats; i++) {
      const player = pool[i] ?? null;
      if (player) placed.add(player.id);
      slots.push({
        id: player ? `starter-${player.id}` : `empty-${line.toLowerCase()}-${i + 1}`,
        role: "STARTER",
        position: line,
        player,
      });
    }
  }

  // Safety net: a player the shape didn't account for still belongs on the team.
  for (const player of starters) {
    if (placed.has(player.id)) continue;
    slots.push({ id: `starter-${player.id}`, role: "STARTER", position: player.position, player });
  }

  const benchSeats = Math.max(rules.subs, subs.length);
  for (let i = 0; i < benchSeats; i++) {
    const player = subs[i] ?? null;
    slots.push({
      id: `sub-${i + 1}`,
      role: "SUB",
      position: player?.position ?? null,
      player,
    });
  }

  return { slots, formation: code };
}

export type SeatPlan =
  | { kind: "blocked"; reason: string }
  | { kind: "start"; position: Position }
  | { kind: "bench"; position: Position }
  /** No free seat: replace one of these same-line players to keep the shape legal. */
  | { kind: "swap"; position: Position; candidates: (Slot & { player: SquadPlayer })[] };

type FilledSlot = Slot & { player: SquadPlayer };

/** Can these players form a legal XI (right keepers, one in every outfield line) plus a bench that fits? */
export function isLegalSquad(players: readonly { position: Position }[], rules: Pick<TeamRules, "starters" | "subs" | "goalkeepers">): boolean {
  if (players.length > rules.starters + rules.subs) return false;
  const { starters, demoted } = capStarters(players, rules);
  const counts = countByLine(starters);
  return starters.length === rules.starters && counts.GK === rules.goalkeepers && OUTFIELD_LINES.every((line) => counts[line] >= 1) && demoted.length <= rules.subs;
}

/** How many required lines (keeper, defence, midfield, attack) have nobody in them. */
export function lineDeficit(players: readonly { position: Position }[], rules: Pick<TeamRules, "goalkeepers">): number {
  const counts = countByLine(players);
  return Math.max(0, rules.goalkeepers - counts.GK) + OUTFIELD_LINES.filter((line) => counts[line] === 0).length;
}

/**
 * Who can make room for `incoming` in a full squad: anyone whose exit still leaves a legal squad
 * (so the formation simply adjusts, e.g. sell a defender, buy a midfielder -> 1-2-1). Same line
 * first (like for like), then the lines with the most players, starters before the bench, cheapest first.
 */
export function swapCandidates(team: Pick<MyTeam, "slots" | "rules">, incoming: Position): FilledSlot[] {
  const filled = team.slots.filter((slot): slot is FilledSlot => !!slot.player);
  const lineCounts = countByLine(filled.map((slot) => slot.player));
  return filled
    .filter((slot) => canSwap(team, slot, incoming))
    .sort(
      (a, b) =>
        Number(b.player.position === incoming) - Number(a.player.position === incoming) ||
        lineCounts[b.player.position] - lineCounts[a.player.position] ||
        Number(a.role === "SUB") - Number(b.role === "SUB") ||
        a.player.price - b.player.price,
    );
}

/**
 * Would selling `slot` and signing a player of line `incoming` leave a legal squad (one keeper, at
 * least one player in every outfield line)? An already-illegal squad may move towards legal one
 * signing at a time, but never gets worse. This is the single rule behind every swap in the app.
 */
export function canSwap(team: Pick<MyTeam, "slots" | "rules">, slot: FilledSlot, incoming: Position): boolean {
  const filled = team.slots.filter((s): s is FilledSlot => !!s.player);
  const before = filled.map((s) => s.player);
  const after = [...filled.filter((other) => other.player.id !== slot.player.id).map((other) => other.player), { position: incoming }];
  return isLegalSquad(after, team.rules) || (!isLegalSquad(before, team.rules) && lineDeficit(after, team.rules) <= lineDeficit(before, team.rules));
}

const WITHOUT: Record<Position, string> = { GK: "a goalkeeper", DEF: "a defender", MID: "a midfielder", ATT: "an attacker" };

/** Why a swap is not allowed, in words a manager understands ("you'd have no defender left"). */
export function swapBlockReason(team: Pick<MyTeam, "slots" | "rules">, slot: FilledSlot, incoming: Position): string | null {
  if (canSwap(team, slot, incoming)) return null;
  const filled = team.slots.filter((s): s is FilledSlot => !!s.player);
  const after = [...filled.filter((other) => other.player.id !== slot.player.id).map((other) => other.player), { position: incoming }];
  const counts = countByLine(after);
  if (counts.GK < team.rules.goalkeepers) return `You'd be left without ${WITHOUT.GK}`;
  if (counts.GK > team.rules.goalkeepers) return "You can only start one goalkeeper";
  const empty = OUTFIELD_LINES.find((line) => counts[line] === 0);
  return empty ? `You'd be left without ${WITHOUT[empty]}` : "That would break your shape";
}

export interface SwapPreview {
  /** the shape the squad resolves to once the swap is done */
  formation: FormationCode;
  /** the swap-out's seat: a starter on the pitch or the bench */
  role: Slot["role"];
}

/**
 * What the squad looks like after `incoming` joins and `outId` leaves (null = nobody leaves).
 * Mirrors what the repositories do on signing, so the formation shown before you confirm is the
 * formation you get: sell a defender, buy a midfielder -> 2-1-1 turns into 1-2-1 on its own.
 */
export function previewSwap(team: Pick<MyTeam, "slots" | "rules">, incoming: SquadPlayer, outId: string | null): SwapPreview {
  const out = outId ? team.slots.find((s) => s.player?.id === outId) ?? null : null;
  const kept = team.slots.filter((s): s is FilledSlot => !!s.player && s.player.id !== outId);
  const role: Slot["role"] = out?.role ?? (planSeat(team, incoming.position).kind === "bench" ? "SUB" : "STARTER");
  const starters = kept.filter((s) => s.role === "STARTER").map((s) => s.player);
  const subs = kept.filter((s) => s.role === "SUB").map((s) => s.player);
  (role === "STARTER" ? starters : subs).push(incoming);
  return { formation: buildLineup(starters, subs, team.rules).formation, role };
}

/**
 * Where a signing can go without breaking the shape: a free starter seat that line still
 * allows, else the bench, else (squad full) a swap that keeps the shape legal. Never fills the
 * goalkeeper seat with an outfielder, never lets a line exceed its share of the starters and never
 * lets the squad grow past starters + subs.
 */
export function planSeat(team: Pick<MyTeam, "slots" | "rules">, position: Position): SeatPlan {
  const starters = team.slots.filter((slot) => slot.role === "STARTER" && slot.player);
  const starterPlayers = starters.flatMap((slot) => (slot.player ? [slot.player] : []));
  const counts = countByLine(starterPlayers);
  const outfieldStarters = starterPlayers.filter((player) => player.position !== "GK").length;
  const outfieldCapacity = Math.max(0, team.rules.starters - team.rules.goalkeepers);
  const { max } = lineBounds(team.rules);
  const squadCount = team.slots.filter((slot) => slot.player).length;
  const hasRoom = squadCount < team.rules.starters + team.rules.subs;

  if (hasRoom) {
    // Starting the player must still leave room for one of every outfield line.
    const after = { ...counts, [position]: counts[position] + 1 };
    const missing = OUTFIELD_LINES.reduce((total, line) => total + Math.max(0, 1 - after[line]), 0);
    const keepsMinimums = missing <= outfieldCapacity - (outfieldStarters + 1);

    const canStart =
      position === "GK"
        ? counts.GK < team.rules.goalkeepers && starterPlayers.length < team.rules.starters
        : counts[position] < max && outfieldStarters < outfieldCapacity && keepsMinimums;

    if (canStart) return { kind: "start", position };

    const subCount = team.slots.filter((slot) => slot.role === "SUB" && slot.player).length;
    if (subCount < team.rules.subs) return { kind: "bench", position };
  }

  const candidates = swapCandidates(team, position);
  if (!candidates.length) {
    return { kind: "blocked", reason: `No one in your squad can make room for another ${lineLabel[position].toLowerCase()} without breaking the shape.` };
  }
  return { kind: "swap", position, candidates };
}

/* ---- helpers kept for callers written against the earlier lineup API ---- */

/** Starters per line from the team's effective rules (formation is DEF-MID-ATT, plus `goalkeepers`). */
export function lineDemand(rules: Pick<TeamRules, "formation" | "goalkeepers">): LineCounts {
  const [def = 0, mid = 0, att = 0] = rules.formation.split("-").map(Number);
  return { GK: rules.goalkeepers, DEF: def, MID: mid, ATT: att };
}

/** Players that could make room for `incoming`, most expendable first. */
export function signingCandidates(team: Pick<MyTeam, "slots" | "rules">, incoming: Position): FilledSlot[] {
  return swapCandidates(team, incoming);
}

/** The first candidate whose sale makes the signing affordable; null when nothing works. */
export function pickOutgoing(team: Pick<MyTeam, "slots" | "rules" | "budget">, incoming: Position, price: number): FilledSlot | null {
  return swapCandidates(team, incoming).find((slot) => team.budget.remaining + slot.player.price + 1e-9 >= price) ?? null;
}

/** Start, bench or swap for the next signing (pass the incoming position for an exact answer). */
export function planSigningSeat(team: MyTeam, incoming?: Position): { kind: "start" | "bench" | "swap" } {
  if (incoming) {
    const plan = planSeat(team, incoming);
    return { kind: plan.kind === "start" || plan.kind === "bench" ? plan.kind : "swap" };
  }
  const filled = team.slots.filter((slot) => slot.player).length;
  if (filled >= team.rules.starters + team.rules.subs) return { kind: "swap" };
  return { kind: team.slots.filter((slot) => slot.role === "STARTER" && slot.player).length < team.rules.starters ? "start" : "bench" };
}

/** Starter + bench players already in the squad, in slot order. */
export function squadPlayers(team: Pick<MyTeam, "slots">): SquadPlayer[] {
  return team.slots.flatMap((slot) => (slot.player ? [slot.player] : []));
}

/** Whether the player is already in the squad. */
export function isInSquad(team: Pick<MyTeam, "slots">, player: Pick<SignablePlayer, "id">): boolean {
  return team.slots.some((slot) => slot.player?.id === player.id);
}