import { ApiError, apiFetch, fromApiPosition, toApiPosition, type Dto } from "@/shared/api";
import { budgetFromRemaining, resolveTeamBudget, squadValue } from "../domain/budget";
import { applySubstitution, buildLineup, canSwap, isLegalLineup, planSeat, roundMoney, substitutionBlockReason, swapBlockReason } from "../domain/lineup";
import { repairPlan } from "../domain/repair";
import { canEditTeam, FIXED_FORMATION, type FormationCode, type MyTeam, type Slot, type SquadPlayer, type TeamRules } from "../domain/types";
import type { CreateTeamInput, SignPlayerInput, SubstitutePlayerInput, TeamRepository } from "./repository";
import { rememberCaptain, readCaptain } from "./captain-cache";
import { forgetLineup, readLineup, rememberLineup, type LineupPick } from "./lineup-cache";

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
  const legal = derived.filter((code) => code.split("-").every((n) => Number(n) >= 1));
  // The app plays one shape (1-2-1) and a position-free sub. When the league's constraints allow
  // it, that is the only formation the UI offers, even if the server's ranges permit others.
  const formations = legal.includes(FIXED_FORMATION) ? [FIXED_FORMATION] : legal;

  return {
    budget: config.budget.initialBudgetUnits,
    starters: startersCount,
    subs: maxSubstitutes,
    goalkeepers,
    // Provisional; `toLineup` replaces it with the shape the live squad actually is.
    formation: formations[0] ?? FIXED_FORMATION,
    formations: formations.length ? formations : [FIXED_FORMATION],
    freeTransfers: config.transfers.freeTransfersPerGameweek,
  };
}

/**
 * Map the server squad to domain players, then rebuild slots + formation from their real lines.
 * A locally-saved substitution is applied only when its ids exactly match the live squad and the
 * saved XI is still legal; otherwise the server's own STARTER/SUBSTITUTE flags win.
 */
function toLineup(
  squad: SquadSlotDto[],
  rules: TeamRules,
  roster: Map<string, PlayerDto>,
  cached: LineupPick | null,
  teamId: string,
): { slots: Slot[]; rules: TeamRules; usedCache: boolean } {
  const players = squad.map((slot) => ({ slot, player: toSquadPlayer(slot, roster) }));
  const byId = new Map(players.map((entry) => [entry.player.id, entry.player]));
  let starters: SquadPlayer[] | null = null;
  let subs: SquadPlayer[] | null = null;
  let usedCache = false;

  if (cached && cached.teamId === teamId) {
    const cachedIds = [...cached.starterIds, ...cached.benchIds];
    const squadIds = new Set(byId.keys());
    const unique = new Set(cachedIds).size === cachedIds.length;
    const coversSquad = cachedIds.length === squadIds.size && cachedIds.every((id) => squadIds.has(id));
    const savedStarters = cached.starterIds.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
    if (unique && coversSquad && cached.starterIds.length === rules.starters && cached.benchIds.length <= rules.subs && isLegalLineup(savedStarters, rules)) {
      starters = savedStarters;
      subs = cached.benchIds.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
      usedCache = true;
    }
  }

  if (!starters || !subs) {
    // Anything that isn't explicitly a starter is a substitute. Matching "SUBSTITUTE" exactly used
    // to drop any player the server labelled differently (SUB, BENCH, ...): they vanished from the
    // pitch but were still charged to the budget, so the money no longer added up.
    const isStarter = (p: { slot: SquadSlotDto }) => String(p.slot.slot).toUpperCase() === "STARTER";
    starters = players.filter(isStarter).map((p) => p.player);
    subs = players.filter((p) => !isStarter(p)).map((p) => p.player);
  }

  const lineup = buildLineup(starters, subs, rules);
  return { slots: lineup.slots, rules: { ...rules, formation: lineup.formation }, usedCache };
}

/**
 * Pure sale through the transfer endpoint: `playerOutId` with no `playerInId` is documented as
 * "null for a pure purchase", so one request credits the price and frees the seat.
 */
async function sellPlayersAtApi(leagueId: string, playerIds: string[]): Promise<MyTeam> {
  const base = `/api/v1/leagues/${leagueId}`;
  let creditedAfter: number | null = null;
  for (const playerId of playerIds) {
    const body = { idempotencyKey: crypto.randomUUID(), playerOutId: playerId } as unknown as Dto<"TransferDto">;
    const transfer = await apiFetch<Dto<"TransferResponseDto">>(`${base}/teams/me/transfers`, { method: "POST", body });
    if (typeof transfer.budgetAfterUnits === "number") creditedAfter = roundMoney(transfer.budgetAfterUnits);
    // A sale must only ever add money. If the ledger disagrees, say so loudly: the screen would
    // otherwise show the price gone with no refund and look like the budget lost the difference.
    if (typeof transfer.priceOutUnits === "number" && typeof transfer.budgetDeltaUnits === "number" && Math.abs(transfer.budgetDeltaUnits - transfer.priceOutUnits) > 0.005) {
      console.warn(`[budget] sale of ${playerId}: expected +${transfer.priceOutUnits}, server moved ${transfer.budgetDeltaUnits}`);
    }
  }
  forgetLineup(leagueId);
  const refreshed = await loadMyTeam(leagueId);
  if (!refreshed) throw new ApiError("Your team disappeared. Refresh and try again.", 409);

  // The reload is the source of truth for the squad, but its balance can lag the sale response by a
  // moment. Never show less money than the sale just credited (that was the "missing refund" look).
  if (creditedAfter !== null && creditedAfter > refreshed.budget.remaining + 0.005) {
    return { ...refreshed, budget: budgetFromRemaining(refreshed.budget.total, creditedAfter) };
  }
  return refreshed;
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

  const [ruleVersion, rosterPage, gameweeks, standings, ledger] = await Promise.all([
    apiFetch<RuleVersionDto>(`${base}/rules`),
    apiFetch<Dto<"PlayerListResponseDto">>(`${base}/players`, { query: { limit: 100, page: 1 } }),
    apiFetch<Dto<"GameweekResponseDto">[]>(`${base}/gameweeks`),
    apiFetch<Dto<"StandingsResponseDto">>(`${base}/leaderboard`).catch(() => null),
    // Newest-first ledger, max 200. Used only to recover the budget the team was seeded with.
    apiFetch<Dto<"TransferResponseDto">[]>(`${base}/teams/me/transfers`).catch(() => []),
  ]);

  const roster = new Map(rosterPage.items.map((p) => [p.id, p]));
  const cached = readLineup(leagueId);
  const { slots, rules, usedCache } = toLineup(team.squad, toTeamRules(ruleVersion.resolved), roster, cached, team.id);
  // A cache whose ids no longer match the live squad (e.g. after a transfer) is discarded.
  if (cached && !usedCache) forgetLineup(leagueId);
  const me = standings?.standings.find((s) => s.teamId === team.id);
  const captain = readCaptain(leagueId);
  const squadIds = new Set(team.squad.map((s) => s.playerId));

  // The server's balance is the money that actually exists: every transfer debits/credits it, while
  // a salary review does not. Deriving it from the squad's *current* prices used to disagree with the
  // server whenever a price changed after purchase, which blocked replacements the server would allow.
  // Use the server figure so `remaining + outgoing.price >= incoming.price` matches exactly.
  //
  // The *total* is the cash the team was seeded with, not today's league rule: a league can raise its
  // initial budget after teams exist, and those teams keep the old money. Without this, a 46.00 team
  // read "14.70 of 55.00 used" and looked 9.00 short. The oldest transfer's `budgetBeforeUnits` is the
  // seed; the roster is newest-first, so sort by time rather than trusting the array order.
  const oldest = [...ledger].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))[0];
  // The endpoint returns at most 200 rows: a full page may be truncated, so its oldest row is not
  // necessarily the first transfer (and therefore not the seed).
  const completeLedger = ledger.length < 200;
  const seed = completeLedger && oldest && Number.isFinite(oldest.budgetBeforeUnits) ? roundMoney(oldest.budgetBeforeUnits) : null;
  const budget = resolveTeamBudget({ ruleBudget: rules.budget, remaining: team.budgetUnits, seed });
  const value = squadValue(team.squad.map((slot) => ({ price: slot.priceUnits })));
  if (seed !== null && Math.abs(seed - rules.budget) > 0.005) {
    console.info(`[budget] team seeded with ${seed} but the league now starts at ${rules.budget}; showing the team's own budget`);
  }
  if (Math.abs(value - budget.spent) > 0.005) {
    console.warn(`[budget] squad prices total ${value} but ${budget.spent} has been spent; the server balance ${budget.remaining} is authoritative (a salary changed after purchase)`);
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
    if (!canEditTeam(current)) throw new ApiError("The gameweek is locked. Transfers and substitutions reopen next week.", 409);

    // Read the local line-up before the refresh can invalidate it: a substitution made before
    // this transfer must survive by moving the incoming player into the outgoing player's role.
    const cachedBefore = readLineup(leagueId);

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

    // Keep a locally-saved substitution in sync with the transfer: the new player takes the
    // outgoing player's role, and a free signing goes wherever the seat plan put them.
    if (cachedBefore && cachedBefore.teamId === refreshed.id) {
      const outId = outgoing?.player?.id;
      const replacement = (ids: string[]) => ids.map((id) => (id === outId ? input.player.id : id));
      const starterIds = replacement(cachedBefore.starterIds);
      const benchIds = replacement(cachedBefore.benchIds);
      if (!outId) (role === "STARTER" ? starterIds : benchIds).push(input.player.id);
      const squadIds = new Set(refreshed.slots.flatMap((slot) => (slot.player ? [slot.player.id] : [])));
      const ids = [...starterIds, ...benchIds];
      const matches =
        ids.length === squadIds.size &&
        new Set(ids).size === ids.length &&
        ids.every((id) => squadIds.has(id)) &&
        isLegalLineup(
          starterIds.flatMap((id) => {
            const player = refreshed.slots.find((slot) => slot.player?.id === id)?.player;
            return player ? [player] : [];
          }),
          refreshed.rules,
        );
      if (matches) rememberLineup(leagueId, { teamId: refreshed.id, starterIds, benchIds });
      else forgetLineup(leagueId);
    }

    // Don't overwrite the derived budget with `budgetAfterUnits`: it can disagree with the squad
    // prices on screen. Just flag a mismatch.
    if (typeof transfer?.budgetAfterUnits === "number" && Math.abs(roundMoney(transfer.budgetAfterUnits) - refreshed.budget.remaining) > 0.005) {
      console.warn(`[budget] after signing: squad says ${refreshed.budget.remaining} left, server says ${transfer.budgetAfterUnits}`);
    }
    return refreshed;
  },

  async sellPlayers(leagueId: string, playerIds: string[]): Promise<MyTeam> {
    const current = await loadMyTeam(leagueId);
    if (!current) throw new ApiError("You don't have a team in this league yet.", 409);
    if (!canEditTeam(current)) throw new ApiError("The gameweek is locked. Transfers and substitutions reopen next week.", 409);

    const ids = [...new Set(playerIds)];
    if (!ids.length) return current;
    const squadIds = new Set(current.slots.flatMap((slot) => (slot.player ? [slot.player.id] : [])));
    if (ids.some((id) => !squadIds.has(id))) throw new ApiError("That player isn't in your squad.", 409);
    return sellPlayersAtApi(leagueId, ids);
  },

  /**
   * Teams deployed before the 1-2-1 rule can hold an extra defender or two bench players. Sell
   * back whoever cannot be fielded (the API credits their price) and remember the repaired XI:
   * the server only stores STARTER/SUBSTITUTE flags, so the fixed shape lives in the local cache.
   */
  async repairSquad(leagueId: string): Promise<MyTeam> {
    let current = await loadMyTeam(leagueId);
    if (!current) throw new ApiError("You don't have a team in this league yet.", 409);
    if (!canEditTeam(current)) throw new ApiError("The gameweek is locked. Transfers and substitutions reopen next week.", 409);

    let plan = repairPlan(current);
    if (!plan.needed) return current;

    if (plan.sell.length) {
      current = await sellPlayersAtApi(leagueId, plan.sell.map((slot) => slot.player.id));
      plan = repairPlan(current);
    }

    const { lineup } = plan;
    const starters = lineup.slots.flatMap((slot) => (slot.role === "STARTER" && slot.player ? [slot.player] : []));
    const benchIds = lineup.slots.flatMap((slot) => (slot.role === "SUB" && slot.player ? [slot.player.id] : []));
    if (starters.length === current.rules.starters && benchIds.length <= current.rules.subs && isLegalLineup(starters, current.rules)) {
      rememberLineup(leagueId, { teamId: current.id, starterIds: starters.map((player) => player.id), benchIds });
    }
    return { ...current, slots: lineup.slots, rules: { ...current.rules, formation: lineup.formation } };
  },

  /**
   * The public league API has no manager-lineup write (only `POST /transfers`), so the starting
   * XI/bench swap is stored in the same small local cache as the captain and reconciled against
   * the server squad on every read. Validation is identical to the mock and to the pitch UI.
   */
  async substitutePlayer(leagueId: string, input: SubstitutePlayerInput): Promise<MyTeam> {
    const current = await loadMyTeam(leagueId);
    if (!current) throw new ApiError("You don't have a team in this league yet.", 409);
    if (!canEditTeam(current)) throw new ApiError("The gameweek is locked. Transfers and substitutions reopen next week.", 409);
    if (input.benchPlayerId === input.starterPlayerId) throw new ApiError("Pick two different players.", 409);

    const reason = substitutionBlockReason(current, input.benchPlayerId, input.starterPlayerId);
    if (reason) throw new ApiError(`${reason}.`, 409);

    const lineup = applySubstitution(current, input.benchPlayerId, input.starterPlayerId);
    const starterIds = lineup.slots.filter((slot) => slot.role === "STARTER" && slot.player).map((slot) => slot.player!.id);
    const benchIds = lineup.slots.filter((slot) => slot.role === "SUB" && slot.player).map((slot) => slot.player!.id);
    rememberLineup(leagueId, { teamId: current.id, starterIds, benchIds });

    return {
      ...current,
      slots: lineup.slots,
      rules: { ...current.rules, formation: lineup.formation },
      captainId: current.captainId === input.starterPlayerId ? null : current.captainId,
    };
  },
};