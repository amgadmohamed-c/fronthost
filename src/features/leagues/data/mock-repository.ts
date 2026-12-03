import { mockCall, MockError } from "@/shared/lib/mock";
import { crestCode, crestColor } from "@/shared/api";
import type { CreatedLeague, League, LeagueSummary } from "../domain/types";
import type { CreateLeagueInput, LeaguesRepository } from "./repository";
import { leagueFixtures } from "./fixtures";

// In-memory leagues the fixture user creates/joins this session (nothing hits a server in mock mode).
const extra: League[] = [];

const toSummary = (l: League): LeagueSummary => ({ id: l.id, name: l.name, code: l.code, color: l.color, role: l.role, status: l.status });
const fixtureSummary = toSummary(leagueFixtures[0]!);

/** A league you just created has no gameweeks yet: show a placeholder "next season" hero. */
function newLeague(name: string): League {
  const now = new Date();
  return {
    id: `mock-league-${extra.length + 1}`,
    name,
    code: crestCode(name),
    color: crestColor(name),
    role: "OWNER",
    // Freshly created leagues are drafts until an admin activates them (matches the API).
    status: "DRAFT",
    season: `Season ${now.getFullYear()}`,
    memberCount: 1,
    members: [{ id: "u1", name: "Eyad", initials: "EY" }],
    me: { id: "u1", name: "Eyad", initials: "EY" },
    currentGameweek: { id: "gw-placeholder", number: 0, status: "UPCOMING", deadline: new Date(now.getTime() + 7 * 86_400_000).toISOString() },
    totalGameweeks: 0,
    nextMatch: null,
    lastResult: null,
    unreadNotifications: 0,
    inviteCode: `MOCK-${crestCode(name)}`,
  };
}

/** Leagues ignore `?mock=empty` (no-league onboarding is Tier B) so the shell always renders. */
export const mockLeaguesRepository: LeaguesRepository = {
  listLeagues: () =>
    mockCall(() => [...extra.map(toSummary), ...leagueFixtures.map(({ id, name, code, color, role, status }) => ({ id, name, code, color, role, status }))], {
      honorError: false,
    }),
  getLeague: (leagueId) =>
    mockCall(() => {
      const league = extra.find((l) => l.id === leagueId) ?? leagueFixtures.find((l) => l.id === leagueId);
      if (!league) throw new MockError("We couldn't find that league. It may have been archived.");
      return league;
    }),
  createLeague: (input: CreateLeagueInput) =>
    mockCall<CreatedLeague>(() => {
      const name = input.name.trim();
      if (name.length < 3) throw new MockError("League names need at least 3 characters.");
      const league = newLeague(name);
      extra.unshift(league);
      return { ...toSummary(league), inviteCode: `MOCK-${league.code}` };
    }),
  joinLeague: (inviteCode: string) =>
    mockCall<LeagueSummary>(() => {
      // Any well-formed code "works" against the fixture league; anything else teaches the error state.
      if (!/^[A-Za-z0-9-]{4,32}$/.test(inviteCode.trim())) throw new MockError("That invite code didn't match any league.");
      return fixtureSummary;
    }),
  activateLeague: (leagueId: string) =>
    mockCall<void>(() => {
      const league = extra.find((l) => l.id === leagueId) ?? leagueFixtures.find((l) => l.id === leagueId);
      if (!league) throw new MockError("We couldn't find that league. It may have been archived.");
      if (league.status === "ACTIVE") throw new MockError("That league is already active.");
      if (league.status === "ARCHIVED") throw new MockError("An archived league can't be activated.");
      league.status = "ACTIVE";
      // Activating starts the season: the placeholder hero gets a real year anchor.
      league.season = `Season ${new Date().getFullYear()}`;
    }),
};
