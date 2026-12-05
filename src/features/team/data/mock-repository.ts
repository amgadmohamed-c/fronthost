import { mockCall, MockError } from "@/shared/lib/mock";
import { planSigningSeat, signingCandidates } from "../domain/lineup";
import { formationPositions, type MyTeam, type Slot, type SquadPlayer } from "../domain/types";
import type { CreateTeamInput, TeamRepository } from "./repository";
import { myTeamFixture } from "./fixtures";

// In-memory "server" so committed changes survive navigation within the session.
const store = new Map<string, MyTeam>([[myTeamFixture.leagueId, structuredClone(myTeamFixture)]]);
const forLeague = (leagueId: string) => {
  if (!store.has(leagueId)) store.set(leagueId, { ...structuredClone(myTeamFixture), leagueId });
  return store.get(leagueId)!;
};

/** An empty squad: the formation's starter slots (all empty) plus the bench. */
function emptySlots(): Slot[] {
  const rules = myTeamFixture.rules;
  const starters: Slot[] = formationPositions(rules.formation, rules.goalkeepers).map((position, i) => ({
    id: `s${i + 1}`,
    role: "STARTER",
    position,
    player: null,
  }));
  const bench: Slot[] = Array.from({ length: rules.subs }, (_, i) => ({ id: `sub${i + 1}`, role: "SUB", position: null, player: null }));
  return [...starters, ...bench];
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
        const team: MyTeam = {
          ...structuredClone(myTeamFixture),
          id: `team-${leagueId}`,
          leagueId,
          name,
          slots: emptySlots(),
          captainId: null,
          budget: { total: budget, spent: 0, remaining: budget },
          transfers: { free: myTeamFixture.rules.freeTransfers, used: 0 },
          totalPoints: 0,
          rank: 0,
          managers: 0,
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

        const plan = planSigningSeat(team);
        const outgoing =
          (playerOutId ? team.slots.find((s) => s.player?.id === playerOutId) : undefined) ??
          (plan.kind === "swap" ? signingCandidates(team, player.position)[0] : undefined) ??
          null;
        const seat =
          outgoing ??
          (plan.kind === "bench"
            ? team.slots.find((s) => s.role === "SUB" && !s.player)
            : team.slots.find((s) => s.role === "STARTER" && !s.player));
        if (!seat) throw new MockError("No room in the squad: swap someone out first.");

        const signed: SquadPlayer = { ...player, games: 0, pointsPerGame: null, points: 0, status: "AVAILABLE" };
        const refund = outgoing?.player?.price ?? 0;
        const remaining = Math.round((team.budget.remaining + refund - player.price) * 100) / 100;
        if (remaining < 0) throw new MockError(`Over budget by ${(-remaining).toFixed(2)}m.`);

        if (outgoing) outgoing.player = null;
        seat.player = signed;
        seat.position = player.position;
        team.budget.spent = Math.round((team.budget.total - remaining) * 100) / 100;
        team.budget.remaining = remaining;
        return team;
      },
      { honorEmpty: false },
    ),
};
