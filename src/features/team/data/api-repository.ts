import { ApiError, apiFetch, fromApiPosition, toApiPosition, type Dto } from "@/shared/api";
import { formationPositions, type FormationCode, type MyTeam, type Slot, type SquadPlayer, type TeamRules } from "../domain/types";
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
    position: fromApiPosition(dto.assignedPosition),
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
function toTeamRules(config: RulesDto, squad: SquadSlotDto[]): TeamRules {
  const { startersCount, maxSubstitutes, positionConstraints } = config.formation;
  const { enabled, starters } = positionConstraints;
  const goalkeepers = enabled ? starters.GK.min : 1;
  const outfield = Math.max(0, startersCount - goalkeepers);
  const bounds = (p: ApiPosition) => (enabled ? { min: starters[p].min, max: starters[p].max } : { min: 0, max: outfield });

  const formations: FormationCode[] = [];
  for (let def = bounds("DEF").min; def <= bounds("DEF").max; def++)
    for (let mid = bounds("MID").min; mid <= bounds("MID").max; mid++) {
      const att = outfield - def - mid;
      if (att >= bounds("ST").min && att <= bounds("ST").max) formations.push(outfieldCode(def, mid, att));
    }

  // The squad itself is the best answer to "which formation is this?"; fall back to the first legal one.
  const counts: Record<ApiPosition, number> = { GK: 0, DEF: 0, MID: 0, ST: 0 };
  for (const slot of squad) if (slot.slot === "STARTER") counts[slot.assignedPosition] += 1;
  const actual = outfieldCode(counts.DEF, counts.MID, counts.ST);
  const formation = (counts.DEF + counts.MID + counts.ST > 0 && (formations.includes(actual) || !enabled) ? actual : formations[0]) ?? "2-1-1";

  return {
    budget: config.budget.initialBudgetUnits,
    starters: startersCount,
    subs: maxSubstitutes,
    goalkeepers,
    formation,
    formations: formations.length ? formations : [formation],
    freeTransfers: config.transfers.freeTransfersPerGameweek,
  };
}

/** Starters in formation order (so the pitch fills every line), plus one bench seat. */
function toSlots(squad: SquadSlotDto[], rules: TeamRules, roster: Map<string, PlayerDto>): Slot[] {
  const starters = squad.filter((s) => s.slot === "STARTER");
  const queues = new Map<ApiPosition, SquadSlotDto[]>();
  for (const slot of starters) {
    const key: ApiPosition = slot.assignedPosition === "GK" ? "GK" : slot.assignedPosition;
    const queue = queues.get(key) ?? [];
    queue.push(slot);
    queues.set(key, queue);
  }
  const take = (position: ApiPosition) => queues.get(position)?.shift();

  // The domain lines are GK/DEF/MID/ATT while the API says ST: line the two up per slot.
  const apiLine = (line: string): ApiPosition => (line === "ATT" ? "ST" : (line as ApiPosition));
  const slots: Slot[] = formationPositions(rules.formation, rules.goalkeepers).map((line, i) => {
    const dto = take(apiLine(line));
    return { id: `s${i + 1}`, role: "STARTER" as const, position: line, player: dto ? toSquadPlayer(dto, roster) : null };
  });

  // Anything the formation didn't account for still belongs on the team rather than vanishing.
  for (const leftover of starters.filter((s) => !slots.some((slot) => slot.player?.id === s.playerId))) {
    slots.push({ id: `s-${leftover.playerId}`, role: "STARTER", position: fromApiPosition(leftover.assignedPosition), player: toSquadPlayer(leftover, roster) });
  }

  const subs = squad.filter((s) => s.slot === "SUBSTITUTE");
  const subCount = Math.max(rules.subs, subs.length);
  for (let i = 0; i < subCount; i++) {
    const dto = subs[i];
    slots.push({ id: `sub${i + 1}`, role: "SUB", position: dto ? fromApiPosition(dto.assignedPosition) : null, player: dto ? toSquadPlayer(dto, roster) : null });
  }
  return slots;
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
  const rules = toTeamRules(ruleVersion.resolved, team.squad);
  const me = standings?.standings.find((s) => s.teamId === team.id);
  const captain = readCaptain(leagueId);
  const squadIds = new Set(team.squad.map((s) => s.playerId));

  return {
    id: team.id,
    leagueId,
    name: team.name,
    slots: toSlots(team.squad, rules, roster),
    // The API has no captain field: keep the last set one while it is still in the squad.
    captainId: captain && squadIds.has(captain.playerId) && captain.gameweekId === team.openGameweek?.id ? captain.playerId : null,
    budget: {
      total: rules.budget,
      spent: round(rules.budget - team.budgetUnits, 2),
      remaining: team.budgetUnits,
    },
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

    // Seat choice is the app's, not the server's: keep the swap-out's seat, else the first free
    // spot on the pitch, else the bench. The server validates the rest (budget, rules, deadline).
    const outgoing = input.playerOutId ? current.slots.find((s) => s.player?.id === input.playerOutId) : null;
    const free =
      current.slots.find((s) => !s.player && s.role === "STARTER" && s.position === input.player.position) ??
      current.slots.find((s) => !s.player && s.role === "STARTER") ??
      current.slots.find((s) => !s.player) ??
      null;
    const seat = outgoing ?? free;

    // `slot`/`assignedPosition` are untyped objects in the spec (Nest DTO quirk): send the values
    // the server documents for squad slots and normalise whatever it answers back.
    const body = {
      idempotencyKey: input.idempotencyKey,
      playerInId: input.player.id,
      playerOutId: input.playerOutId,
      slot: seat?.role === "SUB" ? "SUBSTITUTE" : "STARTER",
      assignedPosition: toApiPosition(seat?.position ?? input.player.position),
    } as unknown as Dto<"TransferDto">;

    await apiFetch(`${base}/teams/me/transfers`, { method: "POST", body });
    const refreshed = await loadMyTeam(leagueId);
    if (!refreshed) throw new ApiError("Your team disappeared. Refresh and try again.", 409);
    return refreshed;
  },
};