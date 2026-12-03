import { MockError, mockCall } from "@/shared/lib/mock";
import type {
  AdminApplication,
  AdminLinkRequest,
  AdminMember,
  AdminPlayer,
  ApproveApplicationInput,
  CreateGameweekInput,
  CreateMatchInput,
  CreateMeetupInput,
  CreatePlayerInput,
  SetLineupInput,
  PlayerStatLine,
  Gameweek,
  GameweekPointsRow,
  LeagueRole,
  MarketUpdateDetail,
  MarketUpdateSummary,
  Match,
  Meetup,
  RuleConfig,
  RuleOverrides,
  RuleVersionSummary,
  TeamOption,
  UpdatePlayerInput,
  CardType,
} from "../domain/types";
import type { AdminRepository } from "./repository";
import {
  adminGameweekFixtures,
  adminMatchFixtures,
  adminPlayerFixtures,
  adminReservationFixtures,
  applicationFixtures,
  gameweekPointsFixtures,
  linkRequestFixtures,
  marketDetailFixtures,
  marketUpdateFixtures,
  memberFixtures,
  ruleFixtures,
  ruleVersionFixtures,
  teamFixtures,
} from "./fixtures";

/**
 * Mock admin console: every write lands in an in-memory store for the session, so the tabs feel
 * live (approve a request and the roster updates) without a backend. `?mock=empty|error|slow`
 * still works through `mockCall`.
 */

const members: AdminMember[] = structuredClone(memberFixtures);
const applications: AdminApplication[] = structuredClone(applicationFixtures);
const linkRequests: AdminLinkRequest[] = structuredClone(linkRequestFixtures);
const players: AdminPlayer[] = structuredClone(adminPlayerFixtures);
const teams: TeamOption[] = structuredClone(teamFixtures);
const gameweeks: Gameweek[] = structuredClone(adminGameweekFixtures);
const matches: Match[] = structuredClone(adminMatchFixtures);
const lineups = new Map<string, SetLineupInput>();
const matchStats = new Map<string, Map<string, PlayerStatLine>>();
const reservations: Meetup[] = structuredClone(adminReservationFixtures);
const versions: RuleVersionSummary[] = structuredClone(ruleVersionFixtures);
const marketUpdates: MarketUpdateSummary[] = structuredClone(marketUpdateFixtures);
const marketDetails: Record<string, MarketUpdateDetail> = structuredClone(marketDetailFixtures);
const points: Record<string, GameweekPointsRow[]> = structuredClone(gameweekPointsFixtures);

let rules: RuleConfig = structuredClone(ruleFixtures);
let playerSeq = players.length;
let matchSeq = matches.length;
let reservationSeq = reservations.length;

const byId = <T extends { id: string }>(list: T[], id: string, label: string): T => {
  const found = list.find((item) => item.id === id);
  if (!found) throw new MockError(`We couldn't find that ${label}.`);
  return found;
};

const memberByUserId = (userId: string): AdminMember => {
  const found = members.find((item) => item.userId === userId);
  if (!found) throw new MockError("We couldn't find that member.");
  return found;
};

const mergeOverrides = (base: RuleConfig, overrides: RuleOverrides): RuleConfig => ({
  ...base,
  ...(overrides.initialBudget !== undefined && { initialBudget: overrides.initialBudget }),
  ...(overrides.freeTransfersPerGameweek !== undefined && { freeTransfersPerGameweek: overrides.freeTransfersPerGameweek }),
  ...(overrides.extraTransferPenaltyPoints !== undefined && { extraTransferPenaltyPoints: overrides.extraTransferPenaltyPoints }),
  ...(overrides.captainMultiplier !== undefined && { captainMultiplier: overrides.captainMultiplier }),
  ...(overrides.selfCaptainMultiplier !== undefined && { selfCaptainMultiplier: overrides.selfCaptainMultiplier }),
  ...(overrides.maxSubstitutes !== undefined && { maxSubstitutes: overrides.maxSubstitutes }),
});

export const mockAdminRepository: AdminRepository = {
  // Members -----------------------------------------------------------------
  listMembers: () => mockCall<AdminMember[]>(() => members, { empty: () => [] }),

  setMemberRole: (leagueId, userId, role: LeagueRole) =>
    mockCall<void>(() => {
      void leagueId;
      const member = memberByUserId(userId);
      if (member.role === "OWNER") throw new MockError("The owner's role can't be changed here.");
      member.role = role;
    }),

  removeMember: (leagueId, userId) =>
    mockCall<void>(() => {
      void leagueId;
      const member = memberByUserId(userId);
      if (member.role === "OWNER") throw new MockError("You can't remove the league owner.");
      members.splice(members.indexOf(member), 1);
    }),

  // Requests ----------------------------------------------------------------
  listApplications: () => mockCall<AdminApplication[]>(() => applications, { empty: () => [] }),

  approveApplication: (leagueId, applicationId, input: ApproveApplicationInput) =>
    mockCall<void>(() => {
      void leagueId;
      const application = byId(applications, applicationId, "application");
      if (application.status !== "PENDING") throw new MockError("That application has already been decided.");
      application.status = "APPROVED";
      application.decidedAt = new Date().toISOString();
      const handle = (input.name?.trim() || application.applicantName || `player${++playerSeq}`).toLowerCase();
      players.push({
        id: `p-${++playerSeq}`,
        name: handle.charAt(0).toUpperCase() + handle.slice(1),
        position: input.position,
        secondaryPosition: null,
        rating: input.rating,
        price: input.price,
        eligibility: "ELIGIBLE",
        archived: false,
        source: "APPLICATION",
        linkedUserId: application.userId,
      });
    }),

  rejectApplication: (leagueId, applicationId, decisionNote: string) =>
    mockCall<void>(() => {
      void leagueId;
      const application = byId(applications, applicationId, "application");
      if (application.status !== "PENDING") throw new MockError("That application has already been decided.");
      application.status = "REJECTED";
      application.decisionNote = decisionNote.trim() || null;
      application.decidedAt = new Date().toISOString();
    }),

  listLinkRequests: () => mockCall<AdminLinkRequest[]>(() => linkRequests, { empty: () => [] }),

  approveLinkRequest: (leagueId, requestId) =>
    mockCall<void>(() => {
      void leagueId;
      const request = byId(linkRequests, requestId, "link request");
      if (request.status !== "PENDING") throw new MockError("That request has already been decided.");
      request.status = "APPROVED";
      const player = players.find((p) => p.id === request.playerId);
      if (player) player.linkedUserId = request.requesterId;
      // Competing claims on the same player are rejected automatically.
      for (const other of linkRequests) {
        if (other.id !== request.id && other.playerId === request.playerId && other.status === "PENDING") other.status = "REJECTED";
      }
    }),

  rejectLinkRequest: (leagueId, requestId) =>
    mockCall<void>(() => {
      void leagueId;
      const request = byId(linkRequests, requestId, "link request");
      if (request.status !== "PENDING") throw new MockError("That request has already been decided.");
      request.status = "REJECTED";
    }),

  // Roster ------------------------------------------------------------------
  listPlayers: (leagueId, includeArchived: boolean) =>
    mockCall<AdminPlayer[]>(
      () => {
        void leagueId;
        return players.filter((p) => includeArchived || !p.archived);
      },
      { empty: () => [] },
    ),

  createPlayer: (leagueId, input: CreatePlayerInput) =>
    mockCall<AdminPlayer>(() => {
      void leagueId;
      const name = input.name.trim();
      if (name.length < 2) throw new MockError("Player names need at least 2 characters.");
      if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) throw new MockError(`${name} is already on the roster.`);
      const player: AdminPlayer = {
        id: `p-${++playerSeq}`,
        name,
        position: input.position,
        secondaryPosition: input.secondaryPosition,
        rating: input.rating,
        price: input.price,
        eligibility: "ELIGIBLE",
        archived: false,
        source: "ADMIN_CREATED",
        linkedUserId: null,
      };
      players.push(player);
      return player;
    }),

  updatePlayer: (leagueId, playerId, input: UpdatePlayerInput) =>
    mockCall<void>(() => {
      void leagueId;
      const player = byId(players, playerId, "player");
      player.name = input.name.trim();
      player.position = input.position;
      player.rating = input.rating;
      player.price = input.price;
      player.eligibility = input.eligibility;
      player.archived = input.eligibility === "ARCHIVED";
    }),

  archivePlayer: (leagueId, playerId) =>
    mockCall<void>(() => {
      void leagueId;
      const player = byId(players, playerId, "player");
      player.archived = true;
      player.eligibility = "ARCHIVED";
    }),

  listTeams: () => mockCall<TeamOption[]>(() => teams, { empty: () => [] }),

  grantCard: (leagueId, teamId, type: CardType) =>
    mockCall<void>(() => {
      void leagueId;
      byId(teams, teamId, "team");
      void type;
    }),

  // Competition -------------------------------------------------------------
  listGameweeks: () => mockCall<Gameweek[]>(() => [...gameweeks].sort((a, b) => a.number - b.number), { empty: () => [] }),

  createGameweek: (leagueId, input: CreateGameweekInput) =>
    mockCall<Gameweek>(() => {
      void leagueId;
      if (new Date(input.endsAt) <= new Date(input.startsAt)) throw new MockError("A gameweek has to end after it starts.");
      if (new Date(input.transferDeadline) >= new Date(input.startsAt)) throw new MockError("The transfer deadline has to fall before kick-off.");
      const number = gameweeks.reduce((max, g) => Math.max(max, g.number), 0) + 1;
      const gameweek: Gameweek = {
        id: `gw-${number}`,
        number,
        status: "UPCOMING",
        startsAt: input.startsAt,
        endsAt: input.endsAt,
        transferDeadline: input.transferDeadline,
        marketLocked: false,
      };
      gameweeks.push(gameweek);
      return gameweek;
    }),

  transitionGameweek: (leagueId, gameweekId, action) =>
    mockCall<void>(() => {
      void leagueId;
      const gameweek = byId(gameweeks, gameweekId, "gameweek");
      if (action === "open") {
        if (gameweek.status !== "UPCOMING") throw new MockError("Only an upcoming gameweek can be opened.");
        for (const other of gameweeks) if (other.status === "OPEN") throw new MockError("Another gameweek is already open — lock it first.");
        gameweek.status = "OPEN";
      } else {
        if (gameweek.status !== "OPEN") throw new MockError("Only an open gameweek can be locked.");
        gameweek.status = "LOCKED";
        gameweek.marketLocked = true;
      }
    }),

  listMatches: () => mockCall<Match[]>(() => [...matches].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)), { empty: () => [] }),

  createMatch: (leagueId, input: CreateMatchInput) =>
    mockCall<Match>(() => {
      void leagueId;
      byId(gameweeks, input.gameweekId, "gameweek");
      const match: Match = {
        id: `m-${++matchSeq}`,
        gameweekId: input.gameweekId,
        status: "SCHEDULED",
        scheduledAt: input.scheduledAt,
        scoreA: null,
        scoreB: null,
      };
      matches.push(match);
      return match;
    }),

  transitionMatch: (leagueId, matchId, action) =>
    mockCall<void>(() => {
      void leagueId;
      const match = byId(matches, matchId, "match");
      if (action === "finalize-lineup") {
        if (match.status !== "SCHEDULED") throw new MockError("Lineups can only be finalized while the match is scheduled.");
        const draft = lineups.get(matchId);
        const problems = (["sideA", "sideB"] as const)
          .filter((side) => (draft?.[side].starters.length ?? 0) !== 5)
          .map((side) => `${side === "sideA" ? "side A" : "side B"} needs exactly 5 starters (got ${draft?.[side].starters.length ?? 0})`);
        if (problems.length) throw new MockError(problems.join("; "));
        match.status = "LINEUP_FINALIZED";
      } else if (action === "start") {
        if (match.status !== "LINEUP_FINALIZED") throw new MockError("Finalize the lineups before kicking off.");
        match.status = "IN_PROGRESS";
      } else {
        if (match.status === "COMPLETED" || match.status === "SCORED") throw new MockError("A completed match can't be cancelled.");
        match.status = "CANCELLED";
      }
    }),

  completeMatch: (leagueId, matchId, scoreA: number, scoreB: number) =>
    mockCall<void>(() => {
      void leagueId;
      const match = byId(matches, matchId, "match");
      if (match.status !== "IN_PROGRESS") throw new MockError("Start the match before recording a score.");
      match.scoreA = scoreA;
      match.scoreB = scoreB;
      match.status = "COMPLETED";
    }),

  getLineup: (_leagueId, matchId) => mockCall<SetLineupInput | null>(() => structuredClone(lineups.get(matchId) ?? null)),

  setLineup: (leagueId, matchId, input: SetLineupInput) =>
    mockCall<void>(() => {
      void leagueId;
      const match = byId(matches, matchId, "match");
      if (match.status !== "SCHEDULED") throw new MockError("Lineups can only be changed while the match is scheduled.");
      const ids = [...input.sideA.starters, ...input.sideB.starters, input.sideA.substitute, input.sideB.substitute].filter(Boolean) as string[];
      if (new Set(ids).size !== ids.length) throw new MockError("A player can only appear once in a match.");
      for (const id of ids) byId(players, id, "player");
      lineups.set(matchId, structuredClone(input));
    }),

  listMatchStats: (_leagueId, matchId) => mockCall<PlayerStatLine[]>(() => structuredClone([...(matchStats.get(matchId)?.values() ?? [])]), { empty: () => [] }),

  saveMatchStats: (leagueId, matchId, lines: PlayerStatLine[]) =>
    mockCall<{ needsRescore: boolean }>(() => {
      void leagueId;
      const match = byId(matches, matchId, "match");
      if (match.status !== "COMPLETED" && match.status !== "SCORED") throw new MockError("Record the final score before entering stats.");
      const store = matchStats.get(matchId) ?? new Map<string, PlayerStatLine>();
      for (const line of lines) {
        byId(players, line.playerId, "player");
        store.set(line.playerId, structuredClone(line));
      }
      matchStats.set(matchId, store);
      const needsRescore = match.status === "SCORED";
      if (needsRescore) match.status = "COMPLETED";
      return { needsRescore };
    }),

  scoreMatch: (leagueId, matchId) =>
    mockCall<void>(() => {
      void leagueId;
      const match = byId(matches, matchId, "match");
      if (match.status !== "COMPLETED") throw new MockError("Only a completed match can be scored.");
      if (!matchStats.get(matchId)?.size) throw new MockError("Enter and confirm the stats first.");
      match.status = "SCORED";
    }),

  // Meetups -----------------------------------------------------------------
  listReservations: () => mockCall<Meetup[]>(() => [...reservations].sort((a, b) => b.startsAt.localeCompare(a.startsAt)), { empty: () => [] }),

  createReservation: (leagueId, input: CreateMeetupInput) =>
    mockCall<Meetup>(() => {
      void leagueId;
      if (new Date(input.rsvpDeadline) >= new Date(input.startsAt)) throw new MockError("The RSVP deadline has to fall before the meetup.");
      const meetup: Meetup = {
        id: `res-${++reservationSeq}`,
        title: input.title.trim(),
        location: input.location.trim(),
        startsAt: input.startsAt,
        timezone: input.timezone,
        rsvpDeadline: input.rsvpDeadline,
        instructions: input.instructions?.trim() || null,
        status: "DRAFT",
      };
      reservations.push(meetup);
      return meetup;
    }),

  updateReservation: (leagueId, id, input: CreateMeetupInput) =>
    mockCall<void>(() => {
      void leagueId;
      const meetup = byId(reservations, id, "meetup");
      if (meetup.status === "CANCELLED" || meetup.status === "CLOSED") throw new MockError("A cancelled or closed meetup can't be edited.");
      meetup.title = input.title.trim();
      meetup.location = input.location.trim();
      meetup.startsAt = input.startsAt;
      meetup.timezone = input.timezone;
      meetup.rsvpDeadline = input.rsvpDeadline;
      meetup.instructions = input.instructions?.trim() || null;
    }),

  transitionReservation: (leagueId, id, action) =>
    mockCall<void>(() => {
      void leagueId;
      const meetup = byId(reservations, id, "meetup");
      if (action === "publish") {
        if (meetup.status !== "DRAFT") throw new MockError("Only a draft can be published.");
        meetup.status = "PUBLISHED";
      } else if (action === "close") {
        if (meetup.status !== "PUBLISHED") throw new MockError("Only a published meetup can be closed.");
        meetup.status = "CLOSED";
      } else {
        if (meetup.status === "CLOSED" || meetup.status === "CANCELLED") throw new MockError("That meetup is already finished.");
        meetup.status = "CANCELLED";
      }
    }),

  // Rules -------------------------------------------------------------------
  getRules: () => mockCall<RuleConfig>(() => rules),

  listRuleVersions: () => mockCall<RuleVersionSummary[]>(() => versions, { empty: () => [] }),

  previewRules: (leagueId, overrides: RuleOverrides) =>
    mockCall<RuleConfig>(() => {
      void leagueId;
      return { ...mergeOverrides(rules, overrides), published: false };
    }),

  publishRules: (leagueId, overrides: RuleOverrides) =>
    mockCall<void>(() => {
      void leagueId;
      const next: RuleConfig = { ...mergeOverrides(rules, overrides), version: rules.version + 1, published: true };
      rules = next;
      versions.unshift({ id: `rv-${next.version}`, version: next.version, globalVersion: next.globalVersion, createdAt: new Date().toISOString() });
    }),

  // Market ------------------------------------------------------------------
  listMarketUpdates: () => mockCall<MarketUpdateSummary[]>(() => marketUpdates, { empty: () => [] }),

  getMarketUpdate: (leagueId, updateId) =>
    mockCall<MarketUpdateDetail>(() => {
      void leagueId;
      const detail = marketDetails[updateId];
      if (!detail) throw new MockError("We couldn't find that market update.");
      return detail;
    }),

  previewMarket: (leagueId, periodStart, periodEnd) =>
    mockCall<MarketUpdateDetail>(() => {
      void leagueId;
      // A new preview supersedes older previews for other periods.
      for (const update of marketUpdates) if (update.status === "PREVIEW") update.status = "SUPERSEDED";
      const id = `mu-${marketUpdates.length + 1}`;
      const detail: MarketUpdateDetail = { id, status: "PREVIEW", periodStart, periodEnd, changes: 2, proposals: structuredClone(marketDetails.mu2!.proposals) };
      marketDetails[id] = detail;
      marketUpdates.unshift({ id, status: "PREVIEW", periodStart, periodEnd, publishedAt: null, changes: detail.changes });
      return detail;
    }),

  publishMarketUpdate: (leagueId, updateId) =>
    mockCall<void>(() => {
      void leagueId;
      const detail = marketDetails[updateId];
      if (!detail) throw new MockError("We couldn't find that market update.");
      if (detail.status !== "PREVIEW") throw new MockError("Only a preview can be published.");
      if (gameweeks.some((g) => g.status === "OPEN")) throw new MockError("Prices can't move while a gameweek is open.");
      detail.status = "PUBLISHED";
      const summary = marketUpdates.find((u) => u.id === updateId);
      if (summary) {
        summary.status = "PUBLISHED";
        summary.publishedAt = new Date().toISOString();
      }
      for (const proposal of detail.proposals) {
        const player = players.find((p) => p.id === proposal.playerId);
        if (player) player.price = proposal.newPrice;
      }
    }),

  // Scoring -----------------------------------------------------------------
  scoreGameweek: (leagueId, gameweekId) =>
    mockCall<void>(() => {
      void leagueId;
      const gameweek = byId(gameweeks, gameweekId, "gameweek");
      if (gameweek.status === "UPCOMING" || gameweek.status === "OPEN") throw new MockError("Lock the gameweek before scoring it.");
      if (gameweek.status === "FINALIZED") throw new MockError("That gameweek is already finalized.");
      // SCORING maps onto the app's LOCKED; recomputation leaves the status unchanged.
    }),

  finalizeGameweek: (leagueId, gameweekId) =>
    mockCall<void>(() => {
      void leagueId;
      const gameweek = byId(gameweeks, gameweekId, "gameweek");
      if (gameweek.status === "FINALIZED") throw new MockError("That gameweek is already finalized.");
      if (gameweek.status === "UPCOMING" || gameweek.status === "OPEN") throw new MockError("Lock and score the gameweek before finalizing.");
      gameweek.status = "FINALIZED";
      gameweek.marketLocked = true;
    }),

  listGameweekPoints: (leagueId, gameweekId) =>
    mockCall<GameweekPointsRow[]>(
      () => {
        void leagueId;
        return points[gameweekId] ?? [];
      },
      { empty: () => [] },
    ),

  setAward: (leagueId, gameweekId, playerId, reason) =>
    mockCall<void>(() => {
      void leagueId;
      const gameweek = byId(gameweeks, gameweekId, "gameweek");
      if (gameweek.status !== "FINALIZED") throw new MockError("Awards can only be set for a finalized gameweek.");
      if (!players.some((p) => p.id === playerId)) throw new MockError("Pick a player from the roster.");
      if (reason.trim().length < 2) throw new MockError("Add a short reason for the award.");
    }),
};
