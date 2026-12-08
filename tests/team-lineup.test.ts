import assert from "node:assert/strict";
import test from "node:test";
import { applySubstitution, buildLineup, canSwap, canSubstitute, isLegalSquad, planSeat, previewSwap, substitutionBlockReason, substitutionOptions, swapBlockReason } from "../src/features/team/domain/lineup";
import { budgetFromRemaining } from "../src/features/team/domain/budget";
import { signingCheck } from "../src/features/players/domain/signing";
import type { Player } from "../src/features/players/domain/types";
import type { MyTeam, Position, Slot, SquadPlayer, TeamRules } from "../src/features/team/domain/types";
import { myTeamFixture } from "../src/features/team/data/fixtures";
import { mockTeamRepository } from "../src/features/team/data/mock-repository";

const RULES: TeamRules = {
  budget: 55,
  starters: 5,
  subs: 1,
  goalkeepers: 1,
  formation: "2-1-1",
  formations: ["2-1-1", "1-2-1", "1-1-2"],
  freeTransfers: 1,
};

const player = (id: string, position: Position, price = 5): SquadPlayer => ({
  id,
  name: id,
  shortName: id,
  position,
  price,
  rating: 5,
  games: 0,
  pointsPerGame: null,
  points: 0,
  status: "AVAILABLE",
});

function team(starting: SquadPlayer[], bench: SquadPlayer[], rules: TeamRules = RULES): MyTeam {
  const lineup = buildLineup(starting, bench, rules);
  return {
    id: "t",
    leagueId: "l",
    name: "Test",
    slots: lineup.slots,
    captainId: null,
    budget: { total: rules.budget, spent: 0, remaining: rules.budget },
    transfers: { free: 1, used: 0 },
    gameweek: { number: 1, status: "OPEN", deadline: "" },
    totalPoints: 0,
    rank: 0,
    managers: 0,
    rules: { ...rules, formation: lineup.formation },
  };
}

const slotOf = (t: MyTeam, id: string): Slot & { player: SquadPlayer } => {
  const slot = t.slots.find((s) => s.player?.id === id);
  assert.ok(slot?.player, `expected ${id} in the squad`);
  return slot as Slot & { player: SquadPlayer };
};

const formationOf = (t: MyTeam) => t.rules.formation;
const startersOf = (t: MyTeam) => t.slots.filter((s) => s.role === "STARTER").flatMap((s) => (s.player ? [s.player] : []));
const benchOf = (t: MyTeam) => t.slots.filter((s) => s.role === "SUB").flatMap((s) => (s.player ? [s.player] : []));

const baseStarters = () => [player("gk", "GK"), player("def1", "DEF"), player("def2", "DEF"), player("mid", "MID"), player("att", "ATT")];

/** 1-2-1: one defender, two midfielders, one attacker. */
const oneTwoOne = () => team([player("gk", "GK"), player("def", "DEF"), player("mid1", "MID"), player("mid2", "MID"), player("att", "ATT")], [player("bench-gk", "GK")]);

/** 1-1-2: one defender, one midfielder, two attackers. */
const oneOneTwo = () => team([player("gk", "GK"), player("def", "DEF"), player("mid", "MID"), player("att1", "ATT"), player("att2", "ATT")], [player("bench-gk", "GK")]);

test("formation follows the players actually signed", () => {
  const t = team(baseStarters(), [player("bench-gk", "GK")]);
  assert.equal(formationOf(t), "2-1-1");
  assert.deepEqual(startersOf(t).map((p) => p.position), ["GK", "DEF", "DEF", "MID", "ATT"]);
  assert.deepEqual(benchOf(t).map((p) => p.id), ["bench-gk"]);

  assert.equal(formationOf(oneTwoOne()), "1-2-1");
  assert.equal(formationOf(oneOneTwo()), "1-1-2");
});

test("a starter can be replaced across positions when the resulting XI is legal", () => {
  const t = team(baseStarters(), [player("bench-gk", "GK")]);

  // DEF -> MID: 2-1-1 becomes 1-2-1, and the signing really starts.
  assert.equal(canSwap(t, slotOf(t, "def1"), "MID"), true);
  assert.deepEqual(previewSwap(t, player("new-mid", "MID"), "def1"), { formation: "1-2-1", role: "STARTER" });
  // DEF -> ATT: 2-1-1 becomes 1-1-2.
  assert.equal(canSwap(t, slotOf(t, "def1"), "ATT"), true);
  assert.equal(previewSwap(t, player("new-att", "ATT"), "def1").formation, "1-1-2");

  // MID -> ATT from 1-2-1 becomes 1-1-2 and is allowed.
  const shape121 = oneTwoOne();
  assert.equal(canSwap(shape121, slotOf(shape121, "mid1"), "ATT"), true);
  assert.equal(previewSwap(shape121, player("new-att", "ATT"), "mid1").formation, "1-1-2");

  // ATT -> DEF from 1-1-2 becomes 2-1-1 and is allowed.
  const shape112 = oneOneTwo();
  assert.equal(canSwap(shape112, slotOf(shape112, "att1"), "DEF"), true);
  assert.equal(previewSwap(shape112, player("new-def", "DEF"), "att1").formation, "2-1-1");
});

test("a cross-position transfer that would break the XI is rejected with a reason", () => {
  const t = team(baseStarters(), [player("bench-gk", "GK")]);

  // Selling the only midfielder for an attacker leaves 2-0-2 with no midfielder.
  assert.equal(canSwap(t, slotOf(t, "mid"), "ATT"), false);
  assert.match(swapBlockReason(t, slotOf(t, "mid"), "ATT") ?? "", /without a midfielder/i);
  // Selling the only attacker for a defender leaves 3-1-0 with no attacker.
  assert.equal(canSwap(t, slotOf(t, "att"), "DEF"), false);
  assert.match(swapBlockReason(t, slotOf(t, "att"), "DEF") ?? "", /without an attacker/i);
});

test("a bench player can be replaced by any position and stays on the bench", () => {
  const t = team(baseStarters(), [player("bench-def", "DEF")]);

  for (const incoming of ["MID", "ATT", "GK"] as Position[]) {
    assert.equal(canSwap(t, slotOf(t, "bench-def"), incoming), true, `bench DEF -> ${incoming}`);
    const preview = previewSwap(t, player(`new-${incoming}`, incoming), "bench-def");
    assert.equal(preview.role, "SUB");
    assert.equal(preview.formation, "2-1-1");
  }

  // The XI and formation are untouched; only the bench changes.
  assert.deepEqual(startersOf(t).map((p) => p.id), ["gk", "def1", "def2", "mid", "att"]);
});

test("substitutions swap roles, recalculate the formation and reject illegal XIs", () => {
  const t = team(baseStarters(), [player("bench-mid", "MID")]);

  // Bench MID for a defender: 2-1-1 -> 1-2-1.
  assert.equal(canSubstitute(t, "bench-mid", "def1"), true);
  const options = substitutionOptions(t, "bench-mid");
  assert.equal(options.find((o) => o.player.id === "def1")?.allowed, true);
  assert.equal(options.find((o) => o.player.id === "def1")?.formationAfter, "1-2-1");
  // Bench MID for the only attacker would leave 2-2-0.
  const attOption = options.find((o) => o.player.id === "att");
  assert.equal(attOption?.allowed, false);
  assert.match(attOption?.reason ?? "", /without an attacker/i);

  const lineup = applySubstitution(t, "bench-mid", "def1");
  assert.equal(lineup.formation, "1-2-1");
  assert.equal(lineup.slots.find((s) => s.player?.id === "bench-mid")?.role, "STARTER");
  assert.equal(lineup.slots.find((s) => s.player?.id === "def1")?.role, "SUB");
});

test("an illegal substitution is blocked and can't be applied", () => {
  const t = team(baseStarters(), [player("bench-gk", "GK")]);
  assert.equal(canSubstitute(t, "bench-gk", "def1"), false);
  assert.match(substitutionBlockReason(t, "bench-gk", "def1") ?? "", /only start one goalkeeper/i);
  assert.equal(canSubstitute(t, "bench-gk", "gk"), true);
});

test("bench attacker coming on for a defender is a legal cross-position substitution", () => {
  const t = team(baseStarters(), [player("bench-att", "ATT")]);
  assert.equal(canSubstitute(t, "bench-att", "def1"), true);
  assert.equal(substitutionOptions(t, "bench-att").find((o) => o.player.id === "def1")?.formationAfter, "1-1-2");
});

test("squad size and required lines are still enforced", () => {
  const legal = [...baseStarters(), player("bench", "MID")];
  assert.equal(isLegalSquad(legal, RULES), true);
  assert.equal(isLegalSquad([...legal, player("extra", "MID")], RULES), false);
  assert.equal(isLegalSquad(baseStarters().slice(0, 4), RULES), false, "only four starters");
  assert.equal(
    isLegalSquad([player("gk", "GK"), player("def", "DEF"), player("def2", "DEF"), player("mid", "MID"), player("att", "ATT")], RULES),
    true,
  );
});

test("a full squad offers every legal outgoing player, including the bench", () => {
  const t = team(baseStarters(), [player("bench-gk", "GK")]);
  const plan = planSeat(t, "MID");
  assert.equal(plan.kind, "swap");
  if (plan.kind !== "swap") return;
  const ids = plan.candidates.map((slot) => slot.player.id);
  assert.ok(ids.includes("def1"), "a defender can make room for a midfielder");
  assert.ok(ids.includes("bench-gk"), "the bench seat can make room");
});

/* ------------------------------------------------------------------------------------------------
 * Pricing: the player being replaced is sold first, so their price is credited before the buy check.
 * ---------------------------------------------------------------------------------------------- */

const marketPlayer = (id: string, position: Position, price: number): Player => ({
  ...player(id, position, price),
  previousPrice: price,
  priceChange: 0,
  previousRating: 5,
  ratingChange: 0,
});

test("a replacement is affordable when the sale covers the gap", () => {
  const t = team(baseStarters(), [player("bench-gk", "GK")]);
  // 5.00 in the bank can't buy a 9.00 player on its own; selling the 5.00 defender can (5 + 5 >= 9).
  t.budget = { total: 55, spent: 50, remaining: 5 };

  const check = signingCheck(marketPlayer("new-mid", "MID", 9), t, "def1");
  assert.equal(check.kind, "ok");
  if (check.kind !== "ok") return;
  assert.equal(check.outgoing?.id, "def1");
  assert.equal(check.remainingAfter, 1);

  // Even with the sale it is short: say by how much instead of silently swapping someone else out.
  const blocked = signingCheck(marketPlayer("too-dear", "MID", 12), t, "def1");
  assert.equal(blocked.kind, "blocked");
  if (blocked.kind !== "blocked") return;
  assert.match(blocked.reason, /over budget by 2\.00m/i);
});

test("the balance is the money actually spent, not today's squad prices", () => {
  // The server debited 38.00 on purchases; salaries now total 1,030 (a review changed a price).
  // The balance is still 9,962, so a 9,965 replacement a 6.00 sale can pay for must not be blocked.
  const budget = budgetFromRemaining(10_000, 9_962);
  assert.deepEqual(budget, { total: 10_000, spent: 38, remaining: 9_962 });

  const t = team(baseStarters(), [player("bench-gk", "GK")]);
  t.budget = budget;
  const def = slotOf(t, "def1");
  def.player = { ...def.player, price: 6 };

  const check = signingCheck(marketPlayer("star-mid", "MID", 9_965), t, "def1");
  assert.equal(check.kind, "ok", check.kind === "blocked" ? check.reason : "");
  if (check.kind !== "ok") return;
  assert.equal(check.outgoing?.id, "def1");
  assert.equal(check.remainingAfter, 3);
});

test("mock repository: the outgoing price is credited before the budget check", async () => {
  const leagueId = `budget-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await repo.createTeam(leagueId, { name: "Budget XI" });
  for (const [id, position] of [
    ["b-gk", "GK"],
    ["b-def1", "DEF"],
    ["b-def2", "DEF"],
    ["b-mid", "MID"],
    ["b-att", "ATT"],
    ["b-sub", "MID"],
  ] as [string, Position][])
    await sign(leagueId, id, position, 1);

  const before = await repo.getMyTeam(leagueId);
  assert.equal(before?.budget.remaining, 49);

  // 49 + the 1.00 sale is exactly 50.00: allowed, and nothing is left.
  const exact = await sign(leagueId, "b-star", "MID", 50, "b-mid");
  assert.equal(exact.budget.remaining, 0);

  // One more penny than the sale can fund is rejected, and the squad is untouched.
  await assert.rejects(() => sign(leagueId, "b-penny", "ATT", 1.01, "b-att"), /Over budget by 0\.01m/);
  const after = await repo.getMyTeam(leagueId);
  assert.equal(after?.budget.remaining, 0);
  assert.ok(after?.slots.some((s) => s.player?.id === "b-att"));
});

/* ------------------------------------------------------------------------------------------------
 * Repository integration: persistence, atomic rejection and budget/team-limit rules.
 * ---------------------------------------------------------------------------------------------- */

const repo = mockTeamRepository;
const sign = (leagueId: string, id: string, position: Position, price: number, playerOutId?: string) =>
  repo.signPlayer(leagueId, { player: { ...player(id, position, price) }, playerOutId, idempotencyKey: `${leagueId}-${id}` });

test("mock repository: transfers and substitutions persist and stay atomic", async () => {
  const leagueId = `test-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const created = await repo.createTeam(leagueId, { name: "Test XI" });

  assert.equal(created.rules.formation, "2-1-1");
  assert.equal(created.budget.remaining, 55);
  assert.equal(created.slots.filter((s) => s.player).length, 0);

  // Fill the starting XI and one bench seat, one credit each.
  await sign(leagueId, "r-gk", "GK", 1);
  await sign(leagueId, "r-def1", "DEF", 1);
  await sign(leagueId, "r-def2", "DEF", 1);
  await sign(leagueId, "r-mid1", "MID", 1);
  await sign(leagueId, "r-att1", "ATT", 1);
  const filled = await sign(leagueId, "r-mid2", "MID", 1);
  assert.equal(filled.budget.remaining, 49);
  assert.equal(formationOf(filled), "2-1-1");
  assert.equal(filled.slots.find((s) => s.player?.id === "r-mid2")?.role, "SUB");

  // Over budget: rejected without changing anything (the outgoing player stays).
  await assert.rejects(() => sign(leagueId, "r-expensive", "MID", 100, "r-mid1"), /Over budget/);
  const afterReject = await repo.getMyTeam(leagueId);
  assert.ok(afterReject);
  assert.equal(afterReject.budget.remaining, 49);
  assert.ok(afterReject.slots.some((s) => s.player?.id === "r-mid1"));
  assert.ok(!afterReject.slots.some((s) => s.player?.id === "r-expensive"));

  // Starter DEF -> MID: the formation follows the squad, budget is recalculated.
  const crossed = await sign(leagueId, "r-mid3", "MID", 2, "r-def1");
  assert.equal(formationOf(crossed), "1-2-1");
  assert.equal(crossed.budget.remaining, 48);
  assert.equal(crossed.slots.find((s) => s.player?.id === "r-mid3")?.role, "STARTER");
  assert.ok(!crossed.slots.some((s) => s.player?.id === "r-def1"));

  // Bench replacement through the same transfer flow: the signing inherits the SUB role.
  const benchSwap = await sign(leagueId, "r-att2", "ATT", 2, "r-mid2");
  assert.equal(formationOf(benchSwap), "1-2-1");
  assert.equal(benchSwap.budget.remaining, 47);
  assert.equal(benchSwap.slots.find((s) => s.player?.id === "r-att2")?.role, "SUB");

  // An explicitly-chosen illegal outgoing player is rejected, not silently replaced.
  await assert.rejects(() => sign(leagueId, "r-def3", "DEF", 1, "r-att1"), /without an attacker/i);
  const afterIllegal = await repo.getMyTeam(leagueId);
  assert.ok(afterIllegal?.slots.some((s) => s.player?.id === "r-att1"));

  // Captain drops to the bench: substitution persists and clears the armband.
  await repo.setCaptain(leagueId, "r-mid1");
  const subbed = await repo.substitutePlayer(leagueId, { benchPlayerId: "r-att2", starterPlayerId: "r-mid1" });
  assert.equal(formationOf(subbed), "1-1-2");
  assert.equal(subbed.slots.find((s) => s.player?.id === "r-att2")?.role, "STARTER");
  assert.equal(subbed.slots.find((s) => s.player?.id === "r-mid1")?.role, "SUB");
  assert.equal(subbed.captainId, null);

  const persisted = await repo.getMyTeam(leagueId);
  assert.deepEqual(
    persisted?.slots
      .filter((s) => s.role === "STARTER")
      .flatMap((s) => (s.player ? [s.player.id] : []))
      .sort(),
    ["r-att1", "r-att2", "r-def2", "r-gk", "r-mid3"],
  );
  assert.deepEqual(
    persisted?.slots
      .filter((s) => s.role === "SUB")
      .flatMap((s) => (s.player ? [s.player.id] : []))
      .sort(),
    ["r-mid1"],
  );

  // Illegal substitution keeps the stored lineup untouched.
  await assert.rejects(() => repo.substitutePlayer(leagueId, { benchPlayerId: "r-mid1", starterPlayerId: "r-def2" }), /without a defender/i);
  const stillThere = await repo.getMyTeam(leagueId);
  assert.equal(stillThere?.slots.find((s) => s.player?.id === "r-def2")?.role, "STARTER");
  assert.equal(stillThere?.slots.find((s) => s.player?.id === "r-mid1")?.role, "SUB");
});

test("the shipped fixture is a legal 2-1-1 squad", () => {
  assert.equal(myTeamFixture.rules.formation, "2-1-1");
  assert.equal(isLegalSquad(startersOf(myTeamFixture), myTeamFixture.rules), true);
});
