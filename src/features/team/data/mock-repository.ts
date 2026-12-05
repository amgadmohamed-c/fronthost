import { mockCall, MockError } from "@/shared/lib/mock";
import { buildLineup, canSwap, planSeat, roundMoney, swapBlockReason } from "../domain/lineup";
import type { MyTeam, Slot, SquadPlayer } from "../domain/types";
import type { CreateTeamInput, TeamRepository } from "./repository";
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
        const slot = team.slots.find((s) => s.player?.id === playerId);
        if (!slot) throw new MockError("That player isn't in your squad.");
        if (slot.role === "SUB") throw new MockError(`Your captain has to be one of your ${team.rules.starters} starters.`);
        team.captainId = playerId;
        return team;
      },
      { honorEmpty: false },
    ),

  signPlayer: (leagueId, input) =>
    mockCall(
      () => {
        const team = forLeague(leagueId);
        const { player, playerOutId } = input;
        if (team.slots.some((s) => s.player?.id === player.id)) throw new MockError(`${player.name} is already in your squad.`);

        // Seat the signing the same way the real API does: start, bench or same-line swap.
        const plan = planSeat(team, player.position);
        if (plan.kind === "blocked") throw new MockError(plan.reason);
        const requestedOut = playerOutId ? team.slots.find((s) => s.player?.id === playerOutId) : null;
        if (playerOutId && !requestedOut) throw new MockError("That player isn't in your squad.");
        // any squad member can go out, as long as the shape stays legal (the formation then follows on its own)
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
        const kept = team.slots.filter((s) => s.player && s.player.id !== outgoing?.player?.id);
        const starters = kept.filter((s) => s.role === "STARTER").map((s) => s.player!);
        const subs = kept.filter((s) => s.role === "SUB").map((s) => s.player!);
        if (role === "STARTER") starters.push(signed);
        else subs.push(signed);

        const lineup = buildLineup(starters, subs, team.rules);
        team.slots = lineup.slots;
        team.rules = { ...team.rules, formation: lineup.formation };
        if (team.captainId === outgoing?.player?.id) team.captainId = null;
        team.budget = { total: team.budget.total, spent: roundMoney(team.budget.total - remaining), remaining };
        return team;
      },
      { honorEmpty: false },
    ),
};