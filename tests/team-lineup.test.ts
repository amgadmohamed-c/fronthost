import assert from "node:assert/strict";
import test from "node:test";
import { applySubstitution, buildLineup, canSwap, canSubstitute, isLegalSquad, planSeat, previewSwap, substitutionBlockReason, substitutionOptions, swapBlockReason } from "../src/features/team/domain/lineup";
import { repairPlan, sellSquadPlayers } from "../src/features/team/domain/repair";
import { budgetFromRemaining, resolveTeamBudget, squadValue } from "../src/features/team/domain/budget";
import { signingCheck } from "../src/features/players/domain/signing";
import type { Player } from "../src/features/players/domain/types";
import type { MyTeam, Position, Slot, SquadPlayer, TeamRules } from "../src/features/team/domain/types";
import { myTeamFixture } from "../src/features/team/data/fixtures";
import { mockTeamRepository } from "../src/features/team/data/mock-repository";

/** The app plays one shape: 1 GK · 1 DEF · 2 MID · 1 ATT, plus one position-free sub. */
const RULES: TeamRules = {
  budget: 55,
  starters: 5,
  subs: 1,
  goalkeepers: 1,
  formation: "1-2-1",
  formations: ["1-2-1"],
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

/** The fixed 1-2-1 XI: one keeper, one defender, two midfielders and one attacker. */
const baseStarters = () => [player("gk", "GK"), player("def", "DEF"), player("mid1", "MID"), player("mid2", "MID"), player("att", "ATT")];
const squad = (benchPosition: Position = "MID") => team(baseStarters(), [player("bench", benchPosition)]);

test("the formation is fixed at 1-2-1 (1 GK, 1 DEF, 2 MID, 1 ATT)", () => {
  const t = squad();
  assert.equal(formationOf(t), "1-2-1");
  assert.deepEqual(startersOf(t).map((p) => p.position), ["GK", "DEF", "MID", "MID", "ATT"]);
  assert.deepEqual(benchOf(t).map((p) => p.id), ["bench"]);

  // An extra defender can't change the shape: the XI is capped and the extra player drops to the bench.
  const capped = buildLineup(
    [player("gk", "GK"), player("def1", "DEF"), player("def2", "DEF"), player("mid", "MID"), player("att", "ATT")],
    [],
    RULES,
  );
  assert.equal(capped.formation, "1-2-1");
  assert.equal(capped.slots.filter((s) => s.role === "STARTER" && s.player?.position === "DEF").length, 1);
  assert.equal(capped.slots.filter((s) => s.role === "SUB" && s.player?.id === "def2").length, 1);
});

test("a starter can only be replaced by a player in the same line", () => {
  const t = squad("GK");

  // Like for like keeps the fixed shape and the incoming player starts.
  assert.equal(canSwap(t, slotOf(t, "def"), "DEF"), true);
  assert.deepEqual(previewSwap(t, player("new-def", "DEF"), "def"), { formation: "1-2-1", role: "STARTER" });
  assert.equal(canSwap(t, slotOf(t, "mid1"), "MID"), true);

  // Any other line is rejected with a clear reason instead of bending the formation.
  for (const incoming of ["GK", "MID", "ATT"] as Position[]) {
    assert.equal(canSwap(t, slotOf(t, "def"), incoming), false, `DEF -> ${incoming}`);
    assert.match(swapBlockReason(t, slotOf(t, "def"), incoming) ?? "", /defender can only be replaced by another defender/i);
  }
  assert.equal(canSwap(t, slotOf(t, "mid1"), "ATT"), false);
  assert.match(swapBlockReason(t, slotOf(t, "mid1"), "ATT") ?? "", /midfielder can only be replaced by another midfielder/i);
});

test("a player can be replaced while the XI is still being built", () => {
  const partial = team([player("gk", "GK"), player("def", "DEF"), player("mid1", "MID"), player("mid2", "MID")], [player("bench", "DEF")], RULES);

  // The empty ATT seat no longer blocks a like-for-like replacement.
  assert.equal(canSwap(partial, slotOf(partial, "def"), "DEF"), true);
  const preview = previewSwap(partial, player("new-def", "DEF"), "def");
  assert.equal(preview.role, "STARTER");
  assert.equal(preview.formation, "1-2-1");

  // The line rule still applies while the squad is incomplete.
  assert.equal(canSwap(partial, slotOf(partial, "def"), "MID"), false);
});

test("the bench substitute can be any position and stays on the bench", () => {
  const t = squad("DEF");

  for (const incoming of ["GK", "DEF", "MID", "ATT"] as Position[]) {
    assert.equal(canSwap(t, slotOf(t, "bench"), incoming), true, `bench DEF -> ${incoming}`);
    const preview = previewSwap(t, player(`new-${incoming}`, incoming), "bench");
    assert.equal(preview.role, "SUB");
    assert.equal(preview.formation, "1-2-1");
  }

  // The XI is untouched; only the bench changes.
  assert.deepEqual(startersOf(t).map((p) => p.id), ["gk", "def", "mid1", "mid2", "att"]);
});

test("substitutions swap roles and keep the 1-2-1 shape", () => {
  const t = squad("MID");

  assert.equal(canSubstitute(t, "bench", "mid1"), true);
  const options = substitutionOptions(t, "bench");
  assert.equal(options.find((o) => o.player.id === "mid1")?.allowed, true);
  assert.equal(options.find((o) => o.player.id === "mid1")?.formationAfter, "1-2-1");

  // A bench midfielder coming on for the only defender would leave 0-3-1.
  const defOption = options.find((o) => o.player.id === "def");
  assert.equal(defOption?.allowed, false);
  assert.match(defOption?.reason ?? "", /without a defender/i);

  const lineup = applySubstitution(t, "bench", "mid1");
  assert.equal(lineup.formation, "1-2-1");
  assert.equal(lineup.slots.find((s) => s.player?.id === "bench")?.role, "STARTER");
  assert.equal(lineup.slots.find((s) => s.player?.id === "mid1")?.role, "SUB");
});

test("an illegal substitution is blocked and can't be applied", () => {
  const t = squad("GK");
  assert.equal(canSubstitute(t, "bench", "def"), false);
  assert.match(substitutionBlockReason(t, "bench", "def") ?? "", /only start one goalkeeper/i);
  assert.equal(canSubstitute(t, "bench", "gk"), true);
});

test("squad size and required lines are still enforced", () => {
  const legal = [...baseStarters(), player("bench", "MID")];
  assert.equal(isLegalSquad(legal, RULES), true);
  assert.equal(isLegalSquad([...legal, player("extra", "MID")], RULES), false);
  assert.equal(isLegalSquad(baseStarters().slice(0, 4), RULES), false, "only four starters");
  assert.equal(isLegalSquad(baseStarters(), RULES), true);
});

test("a full squad offers only the same-line starter and the bench as exits", () => {
  const t = squad("ATT");
  const plan = planSeat(t, "MID");
  assert.equal(plan.kind, "swap");
  if (plan.kind !== "swap") return;
  const ids = plan.candidates.map((slot) => slot.player.id);
  assert.ok(ids.includes("mid1"), "a midfielder can be replaced like for like");
  assert.ok(ids.includes("mid2"), "the second midfielder too");
  assert.ok(ids.includes("bench"), "the position-free sub can always make room");
  assert.ok(!ids.includes("def"), "a defender can't be swapped for a midfielder");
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
  const t = squad("GK");
  // 5.00 in the bank can't buy a 9.00 player on its own; selling the 5.00 defender can (5 + 5 >= 9).
  t.budget = { total: 55, spent: 50, remaining: 5 };

  const check = signingCheck(marketPlayer("new-def", "DEF", 9), t, "def");
  assert.equal(check.kind, "ok");
  if (check.kind !== "ok") return;
  assert.equal(check.outgoing?.id, "def");
  assert.equal(check.remainingAfter, 1);

  // Even with the sale it is short: say by how much instead of silently swapping someone else out.
  const blocked = signingCheck(marketPlayer("too-dear", "DEF", 12), t, "def");
  assert.equal(blocked.kind, "blocked");
  if (blocked.kind !== "blocked") return;
  assert.match(blocked.reason, /over budget by 2\.00m/i);
});

test("the balance is the money actually spent, not today's squad prices", () => {
  // The server debited 38.00 on purchases; salaries now total 1,030 (a review changed a price).
  // The balance is still 9,962, so a 9,965 replacement a 6.00 sale can pay for must not be blocked.
  const budget = budgetFromRemaining(10_000, 9_962);
  assert.deepEqual(budget, { total: 10_000, spent: 38, remaining: 9_962 });

  const t = squad("GK");
  t.budget = budget;
  const def = slotOf(t, "def");
  def.player = { ...def.player, price: 6 };

  const check = signingCheck(marketPlayer("star-def", "DEF", 9_965), t, "def");
  assert.equal(check.kind, "ok", check.kind === "blocked" ? check.reason : "");
  if (check.kind !== "ok") return;
  assert.equal(check.outgoing?.id, "def");
  assert.equal(check.remainingAfter, 3);
});

test("the team's total is the budget it was seeded with, not a later league rule", () => {
  // A 46.00 team whose league now seeds 55.00: 14.70 + 31.30 = 46.00, so nothing is missing.
  const budget = resolveTeamBudget({ ruleBudget: 55, remaining: 14.7, seed: 46 });
  assert.deepEqual(budget, { total: 46, spent: 31.3, remaining: 14.7 });

  // After a 9.00 sale the seed and the maths hold.
  assert.deepEqual(resolveTeamBudget({ ruleBudget: 55, remaining: 23.7, seed: 46 }), {
    total: 46,
    spent: 22.3,
    remaining: 23.7,
  });

  // Without a ledger the current rule budget is the best available seed.
  assert.deepEqual(resolveTeamBudget({ ruleBudget: 55, remaining: 31.9, seed: null }), {
    total: 55,
    spent: 23.1,
    remaining: 31.9,
  });

  // A profit that leaves more cash than the seed lifts the total instead of showing negative spend.
  assert.deepEqual(resolveTeamBudget({ ruleBudget: 55, remaining: 60, seed: 55 }), {
    total: 60,
    spent: 0,
    remaining: 60,
  });
});

test("squad value sums today's prices for starters and the bench", () => {
  assert.equal(squadValue([{ price: 6 }, { price: 6.8 }, { price: 9.5 }, { price: 9 }]), 31.3);
  assert.equal(squadValue([]), 0);
});


test("mock repository: the outgoing price is credited before the budget check", async () => {
  const leagueId = `budget-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await repo.createTeam(leagueId, { name: "Budget XI" });
  for (const [id, position] of [
    ["b-gk", "GK"],
    ["b-def", "DEF"],
    ["b-mid1", "MID"],
    ["b-mid2", "MID"],
    ["b-att", "ATT"],
    ["b-sub", "DEF"],
  ] as [string, Position][])
    await sign(leagueId, id, position, 1);

  const before = await repo.getMyTeam(leagueId);
  assert.equal(before?.budget.remaining, 49);

  // 49 + the 1.00 sale is exactly 50.00: allowed, and nothing is left.
  const exact = await sign(leagueId, "b-star", "MID", 50, "b-mid1");
  assert.equal(exact.budget.remaining, 0);

  // One more penny than the sale can fund is rejected, and the squad is untouched.
  await assert.rejects(() => sign(leagueId, "b-penny", "ATT", 1.01, "b-att"), /Over budget by 0\.01m/);
  const after = await repo.getMyTeam(leagueId);
  assert.equal(after?.budget.remaining, 0);
  assert.ok(after?.slots.some((s) => s.player?.id === "b-att"));
});

/* ------------------------------------------------------------------------------------------------
 * Selling players and repairing a squad deployed with the wrong shape.
 * ---------------------------------------------------------------------------------------------- */

test("selling a player refunds their price and opens the seat", () => {
  const t = squad("GK");
  t.budget = { total: 55, spent: 50, remaining: 5 };

  const sale = sellSquadPlayers(t, ["def"]);
  assert.equal(sale.refund, 5);
  assert.equal(sale.budget.remaining, 10);
  assert.equal(sale.budget.spent, 45);
  assert.equal(sale.lineup.formation, "1-2-1");
  assert.ok(!sale.lineup.slots.some((s) => s.player?.id === "def"));
  assert.ok(sale.lineup.slots.some((s) => s.role === "STARTER" && s.position === "DEF" && !s.player), "the defender seat is open to fill");
  assert.equal(sale.lineup.slots.filter((s) => s.player).length, 5);
});

test("selling an unknown player throws instead of half-applying", () => {
  const t = squad();
  assert.throws(() => sellSquadPlayers(t, ["def", "ghost"]), /isn't in your squad/);
  assert.equal(t.slots.filter((s) => s.player).length, 6, "nothing was removed");
});

test("repair sells players who can't be fielded and refunds them", () => {
  // Seven players for a six-seat squad: one has to go. Two defenders in the XI plus a keeper sub
  // means the spare defender is the odd one out.
  const illegal = team(
    [
      player("gk", "GK", 4),
      player("def1", "DEF", 4),
      player("def2", "DEF", 6),
      player("mid1", "MID", 3),
      player("mid2", "MID", 3),
      player("att", "ATT", 5),
    ],
    [player("sub", "GK", 2)],
  );
  assert.equal(illegal.slots.filter((s) => s.role === "SUB").length, 2);

  const plan = repairPlan(illegal);
  assert.equal(plan.needed, true);
  assert.equal(plan.sell.length, 1);
  assert.equal(plan.sell[0]?.player.id, "sub");
  assert.equal(plan.refund, 2);
  assert.equal(plan.lineup.formation, "1-2-1");
  assert.equal(plan.lineup.slots.filter((s) => s.role === "SUB").length, 1);
  assert.equal(plan.lineup.slots.find((s) => s.player?.id === "def1")?.role, "SUB");
  assert.equal(plan.lineup.slots.filter((s) => s.role === "STARTER" && s.player).length, 5);
});

test("repair fills a hole from the bench before selling anyone", () => {
  // Six players, but the XI lists two defenders and only one midfielder while a midfielder sits
  // on the bench. The legal 1-2-1 seats all six, so nobody should be sold.
  const illegal = team(
    [player("gk", "GK"), player("def1", "DEF"), player("def2", "DEF"), player("mid", "MID"), player("att", "ATT")],
    [player("bench-mid", "MID")],
  );
  assert.equal(illegal.slots.filter((s) => s.role === "SUB").length, 2);

  const plan = repairPlan(illegal);
  assert.equal(plan.needed, true);
  assert.equal(plan.sell.length, 0);
  assert.equal(plan.refund, 0);
  assert.equal(plan.lineup.formation, "1-2-1");
  assert.equal(plan.lineup.slots.filter((s) => s.role === "STARTER" && s.player).length, 5);
  assert.equal(plan.lineup.slots.find((s) => s.player?.id === "bench-mid")?.role, "STARTER");
});

test("repair promotes a bench player while selling the spare", () => {
  // Seven players: the XI lists two defenders and the bench has a midfielder plus a third
  // defender. The repair starts the bench midfielder and sells the weakest defender.
  const illegal = team(
    [player("gk", "GK"), player("def1", "DEF", 5), player("def2", "DEF", 4), player("mid1", "MID"), player("att", "ATT")],
    [player("mid2", "MID"), player("def3", "DEF", 2)],
  );

  const plan = repairPlan(illegal);
  assert.equal(plan.needed, true);
  assert.deepEqual(plan.sell.map((slot) => slot.player.id), ["def3"]);
  assert.equal(plan.refund, 2);
  assert.equal(plan.lineup.slots.find((s) => s.player?.id === "mid2")?.role, "STARTER");
  assert.equal(plan.lineup.slots.find((s) => s.player?.id === "def2")?.role, "SUB");
  assert.equal(plan.lineup.slots.filter((s) => s.role === "STARTER" && s.player).length, 5);
});

test("a legal squad needs no repair", () => {
  const plan = repairPlan(squad("DEF"));
  assert.equal(plan.needed, false);
  assert.equal(plan.sell.length, 0);
  assert.equal(plan.refund, 0);
});

test("repair re-seats an illegal sheet without selling when everyone fits", () => {
  // Hand-built sheet: an extra defender listed as a starter, in a squad small enough for one sub.
  const illegal: MyTeam = {
    ...team([], []),
    slots: [
      { id: "s1", role: "STARTER", position: "GK", player: player("gk", "GK") },
      { id: "s2", role: "STARTER", position: "DEF", player: player("def1", "DEF") },
      { id: "s3", role: "STARTER", position: "DEF", player: player("def2", "DEF") },
      { id: "s4", role: "STARTER", position: "MID", player: player("mid", "MID") },
      { id: "s5", role: "STARTER", position: "ATT", player: player("att", "ATT") },
    ],
  };

  const plan = repairPlan(illegal);
  assert.equal(plan.needed, true);
  assert.equal(plan.sell.length, 0);
  assert.equal(plan.refund, 0);
  assert.equal(plan.lineup.slots.find((s) => s.player?.id === "def2")?.role, "SUB");
  assert.equal(plan.lineup.slots.filter((s) => s.role === "SUB").length, 1);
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

  assert.equal(created.rules.formation, "1-2-1");
  assert.equal(created.budget.remaining, 55);
  assert.equal(created.slots.filter((s) => s.player).length, 0);
  assert.equal(created.slots.filter((s) => s.role === "STARTER").length, 5);
  assert.equal(created.slots.filter((s) => s.role === "SUB").length, 1);

  // Fill the fixed starting XI (GK, DEF, MID, MID, ATT), then one position-free bench seat.
  await sign(leagueId, "r-gk", "GK", 1);
  await sign(leagueId, "r-def1", "DEF", 1);
  await sign(leagueId, "r-mid1", "MID", 1);
  await sign(leagueId, "r-mid2", "MID", 1);
  await sign(leagueId, "r-att1", "ATT", 1);
  const filled = await sign(leagueId, "r-sub1", "ATT", 1);
  assert.equal(filled.budget.remaining, 49);
  assert.equal(formationOf(filled), "1-2-1");
  assert.equal(filled.slots.find((s) => s.player?.id === "r-sub1")?.role, "SUB");

  // Over budget: rejected without changing anything (the outgoing player stays).
  await assert.rejects(() => sign(leagueId, "r-expensive", "MID", 100, "r-mid1"), /Over budget/);
  const afterReject = await repo.getMyTeam(leagueId);
  assert.ok(afterReject);
  assert.equal(afterReject.budget.remaining, 49);
  assert.ok(afterReject.slots.some((s) => s.player?.id === "r-mid1"));
  assert.ok(!afterReject.slots.some((s) => s.player?.id === "r-expensive"));

  // Starter MID -> MID: the fixed shape is kept, budget is recalculated.
  const replaced = await sign(leagueId, "r-mid3", "MID", 2, "r-mid1");
  assert.equal(formationOf(replaced), "1-2-1");
  assert.equal(replaced.budget.remaining, 48);
  assert.equal(replaced.slots.find((s) => s.player?.id === "r-mid3")?.role, "STARTER");
  assert.ok(!replaced.slots.some((s) => s.player?.id === "r-mid1"));

  // A starter can't be replaced by another line.
  await assert.rejects(() => sign(leagueId, "r-def2", "DEF", 1, "r-att1"), /attacker can only be replaced by another attacker/i);
  const afterIllegal = await repo.getMyTeam(leagueId);
  assert.ok(afterIllegal?.slots.some((s) => s.player?.id === "r-att1"));

  // Bench replacement through the same transfer flow: the signing inherits the SUB role.
  const benchSwap = await sign(leagueId, "r-gk2", "GK", 2, "r-sub1");
  assert.equal(formationOf(benchSwap), "1-2-1");
  assert.equal(benchSwap.budget.remaining, 47);
  assert.equal(benchSwap.slots.find((s) => s.player?.id === "r-gk2")?.role, "SUB");

  // Captain drops to the bench: substitution persists and clears the armband.
  await repo.setCaptain(leagueId, "r-gk");
  const subbed = await repo.substitutePlayer(leagueId, { benchPlayerId: "r-gk2", starterPlayerId: "r-gk" });
  assert.equal(formationOf(subbed), "1-2-1");
  assert.equal(subbed.slots.find((s) => s.player?.id === "r-gk2")?.role, "STARTER");
  assert.equal(subbed.slots.find((s) => s.player?.id === "r-gk")?.role, "SUB");
  assert.equal(subbed.captainId, null);

  const persisted = await repo.getMyTeam(leagueId);
  assert.deepEqual(
    persisted?.slots
      .filter((s) => s.role === "STARTER")
      .flatMap((s) => (s.player ? [s.player.id] : []))
      .sort(),
    ["r-att1", "r-def1", "r-gk2", "r-mid2", "r-mid3"],
  );
  assert.deepEqual(
    persisted?.slots
      .filter((s) => s.role === "SUB")
      .flatMap((s) => (s.player ? [s.player.id] : []))
      .sort(),
    ["r-gk"],
  );

  // Illegal substitution keeps the stored lineup untouched.
  await assert.rejects(() => repo.substitutePlayer(leagueId, { benchPlayerId: "r-gk", starterPlayerId: "r-def1" }), /only start one goalkeeper|without a defender/i);
  const stillThere = await repo.getMyTeam(leagueId);
  assert.equal(stillThere?.slots.find((s) => s.player?.id === "r-def1")?.role, "STARTER");
  assert.equal(stillThere?.slots.find((s) => s.player?.id === "r-gk")?.role, "SUB");
});

test("mock repository: selling refunds the price, frees the seat and clears the captain", async () => {
  const leagueId = `sell-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  await repo.createTeam(leagueId, { name: "Sell XI" });
  for (const [id, position] of [
    ["s-gk", "GK"],
    ["s-def", "DEF"],
    ["s-mid1", "MID"],
    ["s-mid2", "MID"],
    ["s-att", "ATT"],
    ["s-sub", "MID"],
  ] as [string, Position][])
    await sign(leagueId, id, position, 1);
  await repo.setCaptain(leagueId, "s-def");

  const before = await repo.getMyTeam(leagueId);
  assert.ok(before);
  assert.equal(before.budget.remaining, 49);

  const after = await repo.sellPlayers(leagueId, ["s-def"]);
  assert.equal(after.budget.remaining, 50);
  assert.equal(after.captainId, null);
  assert.ok(!after.slots.some((s) => s.player?.id === "s-def"));
  assert.ok(after.slots.some((s) => s.role === "STARTER" && s.position === "DEF" && !s.player));

  // An unknown id rejects the sale and leaves the stored squad untouched.
  await assert.rejects(() => repo.sellPlayers(leagueId, ["ghost"]), /isn't in your squad/);
  const persisted = await repo.getMyTeam(leagueId);
  assert.equal(persisted?.budget.remaining, 50);
});

test("the shipped fixture is a legal 1-2-1 squad", () => {
  assert.equal(myTeamFixture.rules.formation, "1-2-1");
  assert.deepEqual(myTeamFixture.rules.formations, ["1-2-1"]);
  assert.equal(isLegalSquad(startersOf(myTeamFixture), myTeamFixture.rules), true);
});
