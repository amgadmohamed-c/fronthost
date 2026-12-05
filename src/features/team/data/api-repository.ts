import { ApiError, apiFetch, fromApiPosition, toApiPosition, type Dto } from "@/shared/api";
import { deriveBudget } from "../domain/budget";
import { buildLineup, canSwap, planSeat, roundMoney, swapBlockReason } from "../domain/lineup";
import type { FormationCode, MyTeam, Slot, SquadPlayer, TeamRules } from "../domain/types";
import type { CreateTeamInput, SignPlayerInput, TeamRepository } from "./repository";
import { rememberCaptain, readCaptain } from "./captain-cache";

type TeamDto = Dto<"MyTeamResponseDto">;
type SquadSlotDto = Dto<"SquadSlotResponseDto">;
type PlayerDto = Dto<"PlayerResponseDto">;
type RuleVersionDto = Dto<"RuleVersionResponseDto">;
type RulesDto = RuleVersionDto["resolved"];
type ApiPosition = "GK" | "DEF" | "MID" | "ST";

const round = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d;
const outfieldCode = (def: number, mid: number, att: number): FormationCode => `${def}-${mid}-${att}`;

/** Server messages are written for the UI: surface them, only fall back when they're missing. */
function friendly(err: unknown, fallback: string): Error {
  if (err instanceof ApiError) return err.status === 0 ? err : new Error(err.message || fallback);
  return new Error(fallback);
}

/** The API has no injury feed: `eligibility` is the only availability signal it sends. */
function squadStatus(dto: PlayerDto | undefined): SquadPlayer["status"] {
  if (!dto || dto.eligibility !== "ELIGIBLE") return "SUSPENDED";
  return "AVAILABLE";
}

function toSquadPlayer(dto: SquadSlotDto, roster: Map<string, PlayerDto>): SquadPlayer {
  const full = roster.get(dto.playerId);
  return {
    id: dto.playerId,
    name: dto.name,
    shortName: dto.name,
    // The roster knows the player's real line; the slot only says where the server parked
    // them. Using the real line is what lets the formation follow the players you signed.
    position: fromApiPosition(full?.primaryPosition ?? dto.assignedPosition),
    price: dto.priceUnits,
    rating: full ? round(full.ratingCenti / 100, 1) : 0,
    games: 0,
    pointsPerGame: null,
    points: 0,
    status: squadStatus(full),
  };
}

/**
 * The rule snapshot is per league and far richer than the UI needs: keep the squad-shape fields
 * and derive the legal formations from the per-position min/max the same rules carry.
 */
function toTeamRules(config: RulesDto): TeamRules {
  const { startersCount, maxSubstitutes, positionConstraints } = config.formation;
  const { enabled, starters } = positionConstraints;
  const goalkeepers = enabled ? starters.GK.min : 1;
  const outfield = Math.max(0, startersCount - goalkeepers);
  const bounds = (p: ApiPosition) => (enabled ? { min: starters[p].min, max: starters[p].max } : { min: 0, max: outfield });

  const derived: FormationCode[] = [];
  for (let def = bounds("DEF").min; def <= bounds("DEF").max; def++)
    for (let mid = bounds("MID").min; mid <= bounds("MID").max; mid++) {
      const att = outfield - def - mid;
      if (att >= bounds("ST").min && att <= bounds("ST").max) derived.push(outfieldCode(def, mid, att));
    }
  // The app's own shape rule: never a line with zero outfield starters. A disabled or loose
  // server config still reads back as the three legal five-a-side shapes.
  const formations = derived.filter((code) => code.split("-").every((n) => Number(n) >= 1));

  return {
    budget: config.budget.initialBudgetUnits,
    starters: startersCount,
    subs: maxSubstitutes,
    goalkeepers,
    // Provisional; `toLineup` replaces it with the shape the live squad actually is.
    formation: formations[0] ?? "2-1-1",
    formations: formations.length ? formations : ["2-1-1", "1-2-1", "1-1-2"],
    freeTransfers: config.transfers.freeTransfersPerGameweek,
  };
}

/** Map the server squad to domain players, then rebuild slots + formation from their real lines. */
function toLineup(squad: SquadSlotDto[], rules: TeamRules, roster: Map<string, PlayerDto>): { slots: Slot[]; rules: TeamRules } {
  const players = squad.map((slot) => ({ slot, player: toSquadPlayer(slot, roster) }));
  // Anything that isn't explicitly a starter is a substitute. Matching "SUBSTITUTE" exactly used to
  // drop any player the server labelled differently (SUB, BENCH, ...): they vanished from the pitch
  // but were still charged to the budget, so the money no longer added up.
  const isStarter = (p: { slot: SquadSlotDto }) => String(p.slot.slot).toUpperCase() === "STARTER";
  const starters = players.filter(isStarter).map((p) => p.player);
  const subs = players.filter((p) => !isStarter(p)).map((p) => p.player);
  const lineup = buildLineup(starters, subs, rules);
  return { slots: lineup.slots, rules: { ...rules, formation: lineup.formation } };
}

/** The gameweek the team is playing in: the open one, else the latest that exists. */
function teamGameweek(team: TeamDto, gameweeks: Dto<"GameweekResponseDto">[]): MyTeam["gameweek"] {
  if (team.openGameweek) return { number: team.openGameweek.number, status: "OPEN", deadline: team.openGameweek.transferDeadline };
  const latest = [...gameweeks].sort((a, b) => b.number - a.number)[0];
  if (!latest) return { number: 0, status: "UPCOMING", deadline: new Date(Date.now() + 7 * 86_400_000).toISOString() };
  return { number: latest.number, status: latest.status === "FINALIZED" ? "FINALIZED" : "LOCKED", deadline: latest.transferDeadline };
}

/** Fan-out read: team + rules + roster (ratings) + gameweeks + standings, into one `MyTeam`. */
async function loadMyTeam(leagueId: string): Promise<MyTeam | null> {
  const base = `/api/v1/leagues/${leagueId}`;
  let team: TeamDto | null;
  try {
    team = await apiFetch<TeamDto>(`${base}/teams/me`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null; // no team yet
    throw err;
  }
  if (!team) return null;

  const [ruleVersion, rosterPage, gameweeks, standings] = await Promise.all([
    apiFetch<RuleVersionDto>(`${base}/rules`),
    apiFetch<Dto<"PlayerListResponseDto">>(`${base}/players`, { query: { limit: 100, page: 1 } }),
    apiFetch<Dto<"GameweekResponseDto">[]>(`${base}/gameweeks`),
    apiFetch<Dto<"StandingsResponseDto">>(`${base}/leaderboard`).catch(() => null),
  ]);

  const roster = new Map(rosterPage.items.map((p) => [p.id, p]));
  const { slots, rules } = toLineup(team.squad, toTeamRules(ruleVersion.resolved), roster);
  const me = standings?.standings.find((s) => s.teamId === team.id);
  const captain = readCaptain(leagueId);
  const squadIds = new Set(team.squad.map((s) => s.playerId));

  // Money is derived from the players you actually own, so "spent" always equals the sum of the
  // prices on screen. The server's balance is only used to flag a mismatch.
  const budget = deriveBudget(rules.budget, team.squad.map((s) => s.priceUnits));
  if (Math.abs(budget.remaining - round(team.budgetUnits, 2)) > 0.005) {
    console.warn(`[budget] squad prices say ${budget.remaining} left but the server says ${team.budgetUnits}`);
  }

  return {
    id: team.id,
    leagueId,
    name: team.name,
    slots,
    // The API has no captain field: keep the last set one while it is still in the squad.
    captainId: captain && squadIds.has(captain.playerId) && captain.gameweekId === team.openGameweek?.id ? captain.playerId : null,
    budget,
    transfers: {
      free: Math.max(0, rules.freeTransfers - (team.openGameweek?.transfersUsed ?? 0)),
      used: team.openGameweek?.transfersUsed ?? 0,
    },
    gameweek: teamGameweek(team, gameweeks),
    totalPoints: me ? round(me.totalCentipoints / 100, 0) : 0,
    rank: me?.rank ?? standings?.standings.length ?? 0,
    managers: standings?.standings.length ?? 0,
    rules,
  };
}

export const apiTeamRepository: TeamRepository = {
  getMyTeam: loadMyTeam,

  async createTeam(leagueId: string, input: CreateTeamInput): Promise<MyTeam> {
    const base = `/api/v1/leagues/${leagueId}`;
    try {
      const body = { name: input.name.trim() } as Dto<"CreateTeamDto">;
      await apiFetch<Dto<"TeamCreatedResponseDto">>(`${base}/teams`, { method: "POST", body });
    } catch (err) {
      throw friendly(err, "We couldn't create your team. Try a different name.");
    }
    // The team now exists (empty squad); load it so the pitch renders its formation and budget.
    const team = await loadMyTeam(leagueId);
    if (!team) throw new ApiError("Your team was created but didn't load. Refresh the page.", 0);
    return team;
  },

  async setCaptain(leagueId: string, playerId: string): Promise<MyTeam> {
    const base = `/api/v1/leagues/${leagueId}`;
    const current = await loadMyTeam(leagueId);
    if (!current) throw new ApiError("You don't have a team in this league yet.", 409);
    if (current.gameweek.status !== "OPEN") throw new ApiError("The gameweek is locked. Captain changes reopen next gameweek.", 409);
    const slot = current.slots.find((s) => s.player?.id === playerId);
    if (!slot?.player) throw new ApiError("That player isn't in your squad.", 409);
    if (slot.role === "SUB") throw new ApiError(`Your captain has to be one of your ${current.rules.starters} starters.`, 409);

    const open = await apiFetch<TeamDto>(`${base}/teams/me`).then((t) => t.openGameweek?.id);
    if (!open) throw new ApiError("The gameweek is locked. Captain changes reopen next gameweek.", 409);
    const res = await apiFetch<Dto<"SetCaptainResponseDto">>(`${base}/teams/me/captain`, { method: "PUT", body: { playerId } });
    rememberCaptain(leagueId, { gameweekId: res.gameweekId ?? open, playerId: res.captainPlayerId ?? playerId });
    return loadMyTeam(leagueId).then((t) => t ?? Promise.reject(new ApiError("Your team disappeared. Refresh and try again.", 409)));
  },

  async signPlayer(leagueId: string, input: SignPlayerInput): Promise<MyTeam> {
    const base = `/api/v1/leagues/${leagueId}`;
    const current = await loadMyTeam(leagueId);
    if (!current) throw new ApiError("You don't have a team in this league yet.", 409);

    // The app owns the seat: an explicit swap-out keeps the squad shape, otherwise the plan
    // starts the player, benches them or replaces the same line. The player always keeps their
    // real position (the server counts `assignedPosition` when validating the formation).
    const plan = planSeat(current, input.player.position);
    if (plan.kind === "blocked") throw new ApiError(plan.reason, 409);
    const requestedOut = input.playerOutId ? current.slots.find((s) => s.player?.id === input.playerOutId) : null;
    if (input.playerOutId && !requestedOut) throw new ApiError("That player isn't in your squad.", 409);
    // any squad member can go out, as long as the shape stays legal (the formation then follows on its own)
    if (requestedOut?.player && !canSwap(current, { ...requestedOut, player: requestedOut.player }, input.player.position)) {
      throw new ApiError(`${swapBlockReason(current, { ...requestedOut, player: requestedOut.player }, input.player.position) ?? "That would break your shape"}.`, 409);
    }
    const plannedOut = plan.kind === "swap" ? plan.candidates[0] : null;
    const outgoing = requestedOut ?? plannedOut;
    const role = outgoing?.role ?? (plan.kind === "bench" ? "SUB" : "STARTER");

    // `slot`/`assignedPosition` are untyped objects in the spec (Nest DTO quirk): send the values
    // the server documents for squad slots and normalise whatever it answers back.
    const body = {
      idempotencyKey: input.idempotencyKey,
      playerInId: input.player.id,
      playerOutId: outgoing?.player?.id,
      slot: role === "SUB" ? "SUBSTITUTE" : "STARTER",
      assignedPosition: toApiPosition(input.player.position),
    } as unknown as Dto<"TransferDto">;

    // ONE atomic request carries both the sale (playerOutId) and the purchase (playerInId); the frontend never
    // sends them separately, so who is credited first is decided by the server. If this fails with an
    // insufficient-funds error while the screen says you can afford it, the numbers below show who is wrong.
    let transfer: Dto<"TransferResponseDto">;
    try {
      transfer = await apiFetch<Dto<"TransferResponseDto">>(`${base}/teams/me/transfers`, { method: "POST", body });
    } catch (err) {
      console.error("[transfer] rejected", {
        body,
        screenRemaining: current.budget.remaining,
        screenOutPrice: outgoing?.player?.price ?? 0,
        screenInPrice: input.player.price,
        screenAfter: roundMoney(current.budget.remaining + (outgoing?.player?.price ?? 0) - input.player.price),
        error: err,
      });
      throw err;
    }
    const refreshed = await loadMyTeam(leagueId);
    if (!refreshed) throw new ApiError("Your team disappeared. Refresh and try again.", 409);

    // Don't overwrite the derived budget with `budgetAfterUnits`: it can disagree with the squad
    // prices on screen. Just flag a mismatch.
    if (typeof transfer?.budgetAfterUnits === "number" && Math.abs(roundMoney(transfer.budgetAfterUnits) - refreshed.budget.remaining) > 0.005) {
      console.warn(`[budget] after signing: squad says ${refreshed.budget.remaining} left, server says ${transfer.budgetAfterUnits}`);
    }
    return refreshed;
  },
};