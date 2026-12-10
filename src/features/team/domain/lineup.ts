import { lineLabel } from "@/shared/pitch/formation";
import type { FormationCode, MyTeam, Position, SignablePlayer, Slot, SlotRole, SquadPlayer, TeamRules } from "./types";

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

/**
 * Generic five-a-side bounds, used when a league does not publish its legal formations.
 * This is deliberately derived from the rules (starters / keepers), never a fixed shape.
 */
export function lineBounds(rules: Pick<TeamRules, "starters" | "goalkeepers">): LineBounds {
  const outfield = Math.max(0, rules.starters - rules.goalkeepers);
  return { min: 1, max: Math.max(1, outfield - (OUTFIELD_LINES.length - 1)) };
}

/** Rules that describe the shape of a starting XI. `formations` is optional for older callers. */
type ShapeRules = Pick<TeamRules, "starters" | "goalkeepers"> & Partial<Pick<TeamRules, "subs" | "formations">>;

export interface LineLimit {
  min: number;
  max: number;
}

export type LineLimits = Record<Position, LineLimit>;

export const parseFormation = (code: FormationCode): Record<OutfieldLine, number> => {
  const [DEF = 0, MID = 0, ATT = 0] = code.split("-").map(Number);
  return { DEF, MID, ATT };
};

/**
 * Per-line minimum/maximum from the league's own formation list (e.g. 2-1-1 / 1-2-1 / 1-1-2),
 * falling back to the derived five-a-side bounds. Nothing here assumes a hardcoded formation.
 */
export function lineLimits(rules: ShapeRules): LineLimits {
  const outfield = Math.max(0, rules.starters - rules.goalkeepers);
  const fallback = lineBounds(rules);
  const limits: LineLimits = {
    GK: { min: rules.goalkeepers, max: rules.goalkeepers },
    DEF: { ...fallback },
    MID: { ...fallback },
    ATT: { ...fallback },
  };
  if (!rules.formations?.length) return limits;

  for (const line of OUTFIELD_LINES) {
    const values = rules.formations.map((code) => parseFormation(code)[line] ?? 0);
    limits[line] = {
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }
  // Never let a malformed config exceed the outfield seats the rules actually have.
  for (const line of OUTFIELD_LINES) limits[line].max = Math.min(limits[line].max, outfield);
  return limits;
}

/** Every formation the league allows (or the shape combinations implied by its line bounds). */
export function legalFormations(rules: ShapeRules): FormationCode[] {
  if (rules.formations?.length) return [...rules.formations];
  const outfield = Math.max(0, rules.starters - rules.goalkeepers);
  const { min, max } = lineBounds(rules);
  const formations: FormationCode[] = [];
  for (let def = min; def <= max; def++)
    for (let mid = min; mid <= max; mid++) {
      const att = outfield - def - mid;
      if (att >= min && att <= max) formations.push(`${def}-${mid}-${att}`);
    }
  return formations;
}

export interface FormationShape {
  code: FormationCode;
  /** starters the shape asks for, per line (GK included) */
  demand: LineCounts;
}

const shapeOf = (code: FormationCode, goalkeepers: number): FormationShape => ({
  code,
  demand: { GK: goalkeepers, ...parseFormation(code) },
});

const codeFromCounts = (counts: LineCounts): FormationCode => `${counts.DEF}-${counts.MID}-${counts.ATT}`;

/**
 * The shape a squad currently is, or is building toward.
 *
 * Selected players keep their real line. Empty seats are projected into the lines that
 * keep the shape legal, following the league's own formation list. The league publishes one
 * shape (1-2-1, plus a position-free sub), so the projection always fills that shape.
 */
export function resolveFormation(starters: readonly { position: Position }[], rules: ShapeRules): FormationShape {
  const counts = countByLine(starters);
  const outfield = Math.max(0, rules.starters - rules.goalkeepers);
  const demand = zeroCounts();
  demand.GK = Math.max(rules.goalkeepers, counts.GK);

  // Fast path: a complete XI that already matches one of the league's legal shapes.
  if (starters.length === rules.starters && counts.GK === rules.goalkeepers) {
    const exact = legalFormations(rules).find((code) => {
      const parts = parseFormation(code);
      return OUTFIELD_LINES.every((line) => parts[line] === counts[line]);
    });
    if (exact) return shapeOf(exact, rules.goalkeepers);
  }

  const limits = lineLimits(rules);
  // If the server already holds an illegal/full shape, mirror it so no player disappears.
  const projected = OUTFIELD_LINES.reduce((total, line) => total + Math.max(limits[line].min, counts[line]), 0);
  const overfull =
    starters.length >= rules.starters ||
    OUTFIELD_LINES.some((line) => counts[line] > limits[line].max) ||
    projected > outfield;

  if (overfull) {
    for (const line of OUTFIELD_LINES) demand[line] = counts[line];
    return { code: codeFromCounts(demand), demand };
  }

  let total = 0;
  for (const line of OUTFIELD_LINES) {
    demand[line] = Math.max(limits[line].min, counts[line]);
    total += demand[line];
  }

  // Fill the leftover seats where they unblock a missing line first, then honour the line the
  // manager has picked most into — "I picked two midfielders" reads back as 1-2-1.
  let empty = outfield - total;
  while (empty > 0) {
    const line = OUTFIELD_LINES.filter((l) => demand[l] < limits[l].max).sort(
      (a, b) =>
        (counts[a] === 0 ? 0 : 1) - (counts[b] === 0 ? 0 : 1) ||
        counts[b] - counts[a] ||
        OUTFIELD_LINES.indexOf(a) - OUTFIELD_LINES.indexOf(b),
    )[0];
    if (!line) break;
    demand[line] += 1;
    empty -= 1;
  }

  // The projection can miss a league shape when its bounds are asymmetric; use the first
  // legal shape that can still seat every player in the squad.
  const projectedCode = codeFromCounts(demand);
  if (!legalFormations(rules).includes(projectedCode)) {
    const compatible = legalFormations(rules).find((code) => {
      const parts = parseFormation(code);
      return OUTFIELD_LINES.every((line) => parts[line] >= counts[line]);
    });
    if (compatible) return shapeOf(compatible, rules.goalkeepers);
  }

  return { code: projectedCode, demand };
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
  rules: ShapeRules,
): { starters: T[]; demoted: T[] } {
  const limits = lineLimits(rules);
  const outfieldCapacity = Math.max(0, rules.starters - rules.goalkeepers);
  const outfieldCount = (line: OutfieldLine) => starters.filter((p) => p.position === line).length;
  const legal =
    starters.filter((p) => p.position !== "GK").length <= outfieldCapacity &&
    starters.filter((p) => p.position === "GK").length <= limits.GK.max &&
    OUTFIELD_LINES.every((line) => outfieldCount(line) <= limits[line].max);
  if (legal) return { starters: [...starters], demoted: [] };
  const kept = new Set<T>();
  const counts = zeroCounts();
  const take = (player: T) => {
    kept.add(player);
    counts[player.position] += 1;
  };
  for (const player of starters) if (player.position === "GK" && counts.GK < limits.GK.max) take(player);
  for (const line of OUTFIELD_LINES) {
    const first = starters.find((p) => p.position === line && !kept.has(p));
    if (first && kept.size - counts.GK < outfieldCapacity) take(first);
  }
  for (const player of starters) {
    if (kept.size - counts.GK >= outfieldCapacity) break;
    if (kept.has(player) || player.position === "GK") continue;
    const line = player.position as OutfieldLine;
    if (counts[line] >= limits[line].max) continue;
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

const WITHOUT: Record<Position, string> = { GK: "a goalkeeper", DEF: "a defender", MID: "a midfielder", ATT: "an attacker" };

/** The player's line in a squad slot (starters always have one; subs carry their real line). */
const slotLine = (slot: FilledSlot): Position => slot.position ?? slot.player.position;

/**
 * A starter seat can only be filled by a player from the same line: a defender replaces a
 * defender, a midfielder a midfielder. The substitute seat is position-free, so its player can
 * be replaced by any position. Null means the role/line rule allows the swap.
 */
function sameSeatIssue(slot: FilledSlot, incoming: Position): string | null {
  if (slot.role !== "STARTER" || slotLine(slot) === incoming) return null;
  const line = slotLine(slot);
  return `${WITHOUT[line]} can only be replaced by another ${lineLabel[line].toLowerCase()}`;
}

const codeOf = (counts: LineCounts): FormationCode => codeFromCounts(counts);

/** Explain why a set of starters is not a legal XI. Null means it is valid. */
export function lineupIssue(starters: readonly { position: Position }[], rules: ShapeRules): string | null {
  if (starters.length !== rules.starters) {
    const diff = rules.starters - starters.length;
    return diff > 0 ? `You need ${diff} more starter${diff === 1 ? "" : "s"} in your XI` : "That would give you too many starters";
  }
  const counts = countByLine(starters);
  if (counts.GK < rules.goalkeepers) return `You'd be left without ${WITHOUT.GK}`;
  if (counts.GK > rules.goalkeepers) {
    return rules.goalkeepers === 1 ? "You can only start one goalkeeper" : `You can only start ${rules.goalkeepers} goalkeepers`;
  }
  const empty = OUTFIELD_LINES.find((line) => counts[line] === 0);
  if (empty) return `You'd be left without ${WITHOUT[empty]}`;

  if (rules.formations?.length && !rules.formations.includes(codeOf(counts))) return "That would break your shape";
  const limits = lineLimits(rules);
  for (const line of OUTFIELD_LINES) {
    if (counts[line] > limits[line].max) return "That would break your shape";
  }
  return null;
}

/** Can these players form a legal XI (right keepers, a legal shape) plus a bench that fits? */
export function isLegalLineup(starters: readonly { position: Position }[], rules: ShapeRules): boolean {
  if (lineupIssue(starters, rules)) return false;
  return true;
}

/**
 * A half-built XI still projects into the fixed shape as long as no line has outgrown its seats.
 * This lets a manager replace somebody before the five is complete instead of being blocked by
 * "you need one more starter".
 */
function partialLineupFits(starters: readonly { position: Position }[], rules: ShapeRules): boolean {
  const limits = lineLimits(rules);
  const outfield = Math.max(0, rules.starters - rules.goalkeepers);
  const counts = countByLine(starters);
  return (
    counts.GK <= limits.GK.max &&
    starters.filter((player) => player.position !== "GK").length <= outfield &&
    OUTFIELD_LINES.every((line) => counts[line] <= limits[line].max)
  );
}

/** Can these players form a legal XI (right keepers, one in every outfield line) plus a bench that fits? */
export function isLegalSquad(
  players: readonly { position: Position }[],
  rules: Pick<TeamRules, "starters" | "subs" | "goalkeepers"> & Partial<Pick<TeamRules, "formations">>,
): boolean {
  if (players.length > rules.starters + rules.subs) return false;
  const { starters, demoted } = capStarters(players, rules);
  return isLegalLineup(starters, rules) && demoted.length <= rules.subs;
}

/** How many required lines (keeper, defence, midfield, attack) have nobody in them. */
export function lineDeficit(players: readonly { position: Position }[], rules: Pick<TeamRules, "goalkeepers">): number {
  const counts = countByLine(players);
  return Math.max(0, rules.goalkeepers - counts.GK) + OUTFIELD_LINES.filter((line) => counts[line] === 0).length;
}

/* ------------------------------------------------------------------------------------------------
 * Transfer (sign a market player, optionally replacing any squad member — starters and bench).
 * ---------------------------------------------------------------------------------------------- */

const placeholderPlayer = (id: string, position: Position): SquadPlayer => ({
  id,
  name: id,
  shortName: id,
  position,
  price: 0,
  rating: 0,
  games: 0,
  pointsPerGame: null,
  points: 0,
  status: "AVAILABLE",
});

/**
 * The exact score-sheet result of moving the squad into `role` after one player leaves.
 * The incoming player is added to the outgoing player's role; no hidden auto-substitution.
 */
function roleLineup(
  team: Pick<MyTeam, "slots" | "rules">,
  out: FilledSlot | null,
  incoming: SquadPlayer,
  role: SlotRole,
): { starters: SquadPlayer[]; subs: SquadPlayer[] } {
  const kept = team.slots.filter((slot): slot is FilledSlot => !!slot.player && slot.player.id !== out?.player.id);
  const starters = kept.filter((slot) => slot.role === "STARTER").map((slot) => slot.player);
  const subs = kept.filter((slot) => slot.role === "SUB").map((slot) => slot.player);
  (role === "STARTER" ? starters : subs).push(incoming);
  return { starters, subs };
}

function swapLineup(team: Pick<MyTeam, "slots" | "rules">, out: FilledSlot | null, incoming: SquadPlayer, role: SlotRole): Lineup {
  const { starters, subs } = roleLineup(team, out, incoming, role);
  return buildLineup(starters, subs, team.rules);
}

const finalRole = (lineup: Lineup, playerId: string): SlotRole | null =>
  lineup.slots.find((slot) => slot.player?.id === playerId)?.role ?? null;

/**
 * Would selling `slot` and signing a player of line `incoming` leave a legal squad, with the
 * incoming player actually taking the outgoing player's place (starter stays a starter in the
 * same line, sub stays a sub)? This is the single rule behind every transfer in the app. The
 * shape is fixed, so a starter can never be swapped across lines.
 */
export function canSwap(team: Pick<MyTeam, "slots" | "rules">, slot: FilledSlot, incoming: Position): boolean {
  if (sameSeatIssue(slot, incoming)) return false;
  const incomingPlayer = placeholderPlayer("__incoming__", incoming);
  const { starters, subs } = roleLineup(team, slot, incomingPlayer, slot.role);
  const fits = starters.length >= team.rules.starters ? isLegalLineup(starters, team.rules) : partialLineupFits(starters, team.rules);
  if (!fits || subs.length > team.rules.subs) return false;
  const lineup = swapLineup(team, slot, incomingPlayer, slot.role);
  return finalRole(lineup, incomingPlayer.id) === slot.role;
}

/** Why a swap is not allowed, in words a manager understands ("you'd have no defender left"). */
export function swapBlockReason(team: Pick<MyTeam, "slots" | "rules">, slot: FilledSlot, incoming: Position): string | null {
  const seatIssue = sameSeatIssue(slot, incoming);
  if (seatIssue) return seatIssue;
  if (canSwap(team, slot, incoming)) return null;
  const incomingPlayer = placeholderPlayer("__incoming__", incoming);
  const { starters, subs } = roleLineup(team, slot, incomingPlayer, slot.role);
  const issue = subs.length > team.rules.subs ? "There is no room on the bench for that player" : lineupIssue(starters, team.rules);
  if (issue) return issue;
  const role = finalRole(swapLineup(team, slot, incomingPlayer, slot.role), incomingPlayer.id);
  if (role && role !== slot.role) {
    return slot.role === "STARTER" ? "That signing would have to start on the bench" : "That signing would force a substitution";
  }
  return "That would break your shape";
}

/**
 * Who can make room for `incoming` in a full squad: the starter in the same line (like for like)
 * or the position-free bench substitute. The formation is fixed, so nothing else can leave without
 * breaking the shape. Same line first, then the bench, cheapest first.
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

export interface SwapPreview {
  /** the shape the squad resolves to once the swap is done */
  formation: FormationCode;
  /** the seat the incoming player actually ends up in */
  role: SlotRole;
}

/**
 * What the squad looks like after `incoming` joins and `outId` leaves (null = nobody leaves).
 * Mirrors what the repositories do on signing, so the formation shown before you confirm is the
 * formation you get: the fixed 1-2-1 with a position-free sub.
 */
export function previewSwap(team: Pick<MyTeam, "slots" | "rules">, incoming: SquadPlayer, outId: string | null): SwapPreview {
  const out = outId ? team.slots.find((slot): slot is FilledSlot => slot.player?.id === outId) ?? null : null;
  const plan = out ? null : planSeat(team, incoming.position);
  const role: SlotRole = out?.role ?? (plan?.kind === "bench" ? "SUB" : "STARTER");
  const lineup = swapLineup(team, out, incoming, role);
  return { formation: lineup.formation, role: finalRole(lineup, incoming.id) ?? role };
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
  const limits = lineLimits(team.rules);
  const squadCount = team.slots.filter((slot) => slot.player).length;
  const hasRoom = squadCount < team.rules.starters + team.rules.subs;

  if (hasRoom) {
    // Starting the player must still leave room for every line's minimum.
    const after = { ...counts, [position]: counts[position] + 1 };
    const missing = OUTFIELD_LINES.reduce((total, line) => total + Math.max(0, limits[line].min - after[line]), 0);
    const remainingSeats = team.rules.starters - (starterPlayers.length + 1);
    const keepsMinimums = missing <= remainingSeats;

    const canStart =
      position === "GK"
        ? counts.GK < limits.GK.max && starterPlayers.length < team.rules.starters
        : counts[position] < limits[position].max && outfieldStarters < outfieldCapacity && keepsMinimums;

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

/* ------------------------------------------------------------------------------------------------
 * Substitutions (bring a bench player into the XI, or send a starter to the bench).
 * ---------------------------------------------------------------------------------------------- */

export interface SubstitutionOption {
  /** slot id of the player who would move in the opposite direction */
  slotId: string;
  player: SquadPlayer;
  role: SlotRole;
  allowed: boolean;
  reason: string | null;
  /** the formation that results if this swap is made */
  formationAfter: FormationCode;
}

const findFilled = (team: Pick<MyTeam, "slots">, playerId: string): FilledSlot | null =>
  team.slots.find((slot): slot is FilledSlot => slot.player?.id === playerId) ?? null;

function substitutionLineup(team: Pick<MyTeam, "slots" | "rules">, benchPlayerId: string, starterPlayerId: string): { starters: SquadPlayer[]; subs: SquadPlayer[] } | null {
  const subSlot = findFilled(team, benchPlayerId);
  const starterSlot = findFilled(team, starterPlayerId);
  if (!subSlot || !starterSlot || subSlot.role !== "SUB" || starterSlot.role !== "STARTER") return null;
  const starters = team.slots.filter((slot): slot is FilledSlot => slot.role === "STARTER" && !!slot.player).map((slot) => slot.player);
  const subs = team.slots.filter((slot): slot is FilledSlot => slot.role === "SUB" && !!slot.player).map((slot) => slot.player);
  const si = starters.findIndex((p) => p.id === starterPlayerId);
  const bi = subs.findIndex((p) => p.id === benchPlayerId);
  if (si < 0 || bi < 0) return null;
  [starters[si], subs[bi]] = [subs[bi]!, starters[si]!];
  return { starters, subs };
}

/** Why this substitution would produce an invalid XI. Null means it is allowed. */
export function substitutionBlockReason(team: Pick<MyTeam, "slots" | "rules">, benchPlayerId: string, starterPlayerId: string): string | null {
  const swap = substitutionLineup(team, benchPlayerId, starterPlayerId);
  if (!swap) return "Pick one starter and one bench player from your own squad.";
  if (swap.subs.length > team.rules.subs) return "That would leave too many players on the bench";
  return lineupIssue(swap.starters, team.rules);
}

/** Can the bench player come on for the starter without leaving an illegal shape? */
export function canSubstitute(team: Pick<MyTeam, "slots" | "rules">, benchPlayerId: string, starterPlayerId: string): boolean {
  return substitutionBlockReason(team, benchPlayerId, starterPlayerId) === null;
}

/**
 * Every player the selected squad member could swap places with: starters for a bench player,
 * bench players for a starter. Cross-position substitutions are allowed whenever the resulting
 * XI is still legal; invalid rows carry the exact reason.
 */
export function substitutionOptions(team: Pick<MyTeam, "slots" | "rules">, playerId: string): SubstitutionOption[] {
  const selected = findFilled(team, playerId);
  if (!selected) return [];
  const candidates =
    selected.role === "SUB"
      ? team.slots.filter((slot): slot is FilledSlot => slot.role === "STARTER" && !!slot.player)
      : team.slots.filter((slot): slot is FilledSlot => slot.role === "SUB" && !!slot.player);

  return candidates.map((slot) => {
    const benchId = selected.role === "SUB" ? selected.player.id : slot.player.id;
    const starterId = selected.role === "SUB" ? slot.player.id : selected.player.id;
    const swap = substitutionLineup(team, benchId, starterId);
    const reason = swap ? substitutionBlockReason(team, benchId, starterId) : "That swap isn't possible";
    const formationAfter = swap ? codeOf(countByLine(swap.starters)) : team.rules.formation;
    return { slotId: slot.id, player: slot.player, role: slot.role, allowed: !reason, reason, formationAfter };
  });
}

/** Apply an already-validated substitution; rebuilds slots + formation from the new roles. */
export function applySubstitution(team: Pick<MyTeam, "slots" | "rules">, benchPlayerId: string, starterPlayerId: string): Lineup {
  const swap = substitutionLineup(team, benchPlayerId, starterPlayerId);
  if (!swap) throw new Error("Pick one starter and one bench player from your own squad.");
  return buildLineup(swap.starters, swap.subs, team.rules);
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
