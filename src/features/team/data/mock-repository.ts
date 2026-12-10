import { mockCall, MockError } from "@/shared/lib/mock";
import { applySubstitution, buildLineup, canSwap, planSeat, roundMoney, substitutionBlockReason, swapBlockReason } from "../domain/lineup";
import { repairPlan, sellSquadPlayers } from "../domain/repair";
import { canEditTeam, type MyTeam, type Slot, type SquadPlayer } from "../domain/types";
import type { CreateTeamInput, SubstitutePlayerInput, TeamRepository } from "./repository";
import { myTeamFixture } from "./fixtures";

// In-memory "server" so committed changes survive navigation within the session.
const store = new Map<string, MyTeam>([[myTeamFixture.leagueId, structuredClone(myTeamFixture)]]);
const forLeague = (leagueId: string) => {
  if (!store.has(leagueId)) store.set(leagueId, { ...structuredClone(myTeamFixture), leagueId });
  return store.get(leagueId)!;
};

/** An empty squad: the default shape's starter slots (all empty) plus the bench. */
function emptyLineup(): { slots: Slot[]; formation: MyTeam["rules"]["formation"] } {
  return buildLineup([], [], myTeamFixture.rules);
}

function assertEditable(team: MyTeam) {
  if (!canEditTeam(team)) throw new MockError("The gameweek is locked. Transfers and substitutions reopen next week.");
}

const filledSlot = (team: MyTeam, playerId: string) => team.slots.find((slot) => slot.player?.id === playerId) ?? null;

export const mockTeamRepository: TeamRepository = {
  getMyTeam: (leagueId) => mockCall<MyTeam | null>(() => forLeague(leagueId), { empty: () => null }),

  createTeam: (leagueId, input: CreateTeamInput) =>
    mockCall<MyTeam>(
      () => {
        const name = input.name.trim();
        if (name.length < 3) throw new MockError("Team names need at least 3 characters.");
        if (store.has(leagueId)) throw new MockError("You already have a team in this league.");
        const { budget } = myTeamFixture.rules;
        const lineup = emptyLineup();
        const team: MyTeam = {
          ...structuredClone(myTeamFixture),
          id: `team-${leagueId}`,
          leagueId,
          name,
          slots: lineup.slots,
          captainId: null,
          budget: { total: budget, spent: 0, remaining: budget },
          transfers: { free: myTeamFixture.rules.freeTransfers, used: 0 },
          totalPoints: 0,
          rank: 0,
          managers: 0,
          rules: { ...myTeamFixture.rules, formation: lineup.formation },
        };
        store.set(leagueId, team);
        return team;
      },
      { honorEmpty: false },
    ),

  setCaptain: (leagueId, playerId) =>
    mockCall(
      () => {
        const team = forLeague(leagueId);
        if (team.gameweek.status !== "OPEN") throw new MockError("The gameweek is locked. Captain changes reopen next gameweek.");
        const slot = filledSlot(team, playerId);
        if (!slot) throw new MockError("That player isn't in your squad.");
        if (slot.role === "SUB") throw new MockError(`Your captain has to be one of your ${team.rules.starters} starters.`);
        const next: MyTeam = { ...team, captainId: playerId };
        store.set(leagueId, next);
        return next;
      },
      { honorEmpty: false },
    ),

  signPlayer: (leagueId, input) =>
    mockCall(
      () => {
        const team = forLeague(leagueId);
        assertEditable(team);
        const { player, playerOutId } = input;
        if (team.slots.some((slot) => slot.player?.id === player.id)) throw new MockError(`${player.name} is already in your squad.`);

        // Seat the signing the same way the real API does: start, bench or a swap. Any squad
        // member can go out, in any line; only the resulting XI has to be legal.
        const plan = planSeat(team, player.position);
        if (plan.kind === "blocked") throw new MockError(plan.reason);
        const requestedOut = playerOutId ? filledSlot(team, playerOutId) : null;
        if (playerOutId && !requestedOut) throw new MockError("That player isn't in your squad.");
        if (requestedOut?.player && !canSwap(team, { ...requestedOut, player: requestedOut.player }, player.position)) {
          throw new MockError(`${swapBlockReason(team, { ...requestedOut, player: requestedOut.player }, player.position) ?? "That would break your shape"}.`);
        }

        const plannedOut = plan.kind === "swap" ? plan.candidates[0] : null;
        const outgoing = requestedOut ?? plannedOut;
        const role = outgoing?.role ?? (plan.kind === "bench" ? "SUB" : "STARTER");

        // Sell at the outgoing player's current price, then buy: the remainder is derived from
        // money actually spent, not from whatever the old slot happened to hold.
        const refund = outgoing?.player?.price ?? 0;
        const remaining = roundMoney(team.budget.remaining + refund - player.price);
        if (remaining < -1e-9) throw new MockError(`Over budget by ${roundMoney(-remaining).toFixed(2)}m.`);

        const signed: SquadPlayer = { ...player, games: 0, pointsPerGame: null, points: 0, status: "AVAILABLE" };
        const kept = team.slots.filter((slot) => slot.player && slot.player.id !== outgoing?.player?.id);
        const starters = kept.filter((slot) => slot.role === "STARTER").map((slot) => slot.player!);
        const subs = kept.filter((slot) => slot.role === "SUB").map((slot) => slot.player!);
        if (role === "STARTER") starters.push(signed);
        else subs.push(signed);

        const lineup = buildLineup(starters, subs, team.rules);
        // All-or-nothing: build the next team first, then replace the stored one in one step.
        const next: MyTeam = {
          ...team,
          slots: lineup.slots,
          rules: { ...team.rules, formation: lineup.formation },
          captainId: team.captainId === outgoing?.player?.id ? null : team.captainId,
          budget: { total: team.budget.total, spent: roundMoney(team.budget.total - remaining), remaining },
        };
        store.set(leagueId, next);
        return next;
      },
      { honorEmpty: false },
    ),

  sellPlayers: (leagueId, playerIds) =>
    mockCall(
      () => {
        const team = forLeague(leagueId);
        assertEditable(team);
        const ids = [...new Set(playerIds)];
        if (!ids.length) return team;
        if (ids.some((id) => !filledSlot(team, id)?.player)) throw new MockError("That player isn't in your squad.");

        const sale = sellSquadPlayers(team, ids);
        const next: MyTeam = {
          ...team,
          slots: sale.lineup.slots,
          rules: { ...team.rules, formation: sale.lineup.formation },
          captainId: team.captainId && ids.includes(team.captainId) ? null : team.captainId,
          budget: sale.budget,
        };
        store.set(leagueId, next);
        return next;
      },
      { honorEmpty: false },
    ),

  repairSquad: (leagueId) =>
    mockCall(
      () => {
        const team = forLeague(leagueId);
        assertEditable(team);
        const plan = repairPlan(team);
        if (!plan.needed) return team;

        const ids = plan.sell.map((slot) => slot.player.id);
        const sale = ids.length ? sellSquadPlayers(team, ids) : null;
        // Always seat the repaired XI: selling one spare can still promote a bench player, and a
        // pure sale would keep them on the bench.
        const next: MyTeam = {
          ...team,
          slots: plan.lineup.slots,
          rules: { ...team.rules, formation: plan.lineup.formation },
          captainId: team.captainId && ids.includes(team.captainId) ? null : team.captainId,
          budget: sale?.budget ?? team.budget,
        };
        store.set(leagueId, next);
        return next;
      },
      { honorEmpty: false },
    ),

  substitutePlayer: (leagueId, input: SubstitutePlayerInput) =>
    mockCall(
      () => {
        const team = forLeague(leagueId);
        assertEditable(team);
        if (input.benchPlayerId === input.starterPlayerId) throw new MockError("Pick two different players.");

        // Validate first; a rejected substitution must leave the squad exactly as it was.
        const reason = substitutionBlockReason(team, input.benchPlayerId, input.starterPlayerId);
        if (reason) throw new MockError(`${reason}.`);

        const lineup = applySubstitution(team, input.benchPlayerId, input.starterPlayerId);
        const next: MyTeam = {
          ...team,
          slots: lineup.slots,
          rules: { ...team.rules, formation: lineup.formation },
          // A captain who drops to the bench can't stay captain.
          captainId: team.captainId === input.starterPlayerId ? null : team.captainId,
        };
        store.set(leagueId, next);
        return next;
      },
      { honorEmpty: false },
    ),
};
