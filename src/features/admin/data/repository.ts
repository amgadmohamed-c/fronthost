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
  GameweekPointsRow,
  Gameweek,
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

/**
 * Admin console: the write side of a league. Members, join/link requests, the roster, competition
 * (gameweeks + matches), meetups, rules, the transfer market and scoring. Every method needs an
 * ADMIN/OWNER role server-side; the view only guards for a nicer message.
 */
export interface AdminRepository {
  // Members
  listMembers(leagueId: string): Promise<AdminMember[]>;
  setMemberRole(leagueId: string, userId: string, role: LeagueRole): Promise<void>;
  removeMember(leagueId: string, userId: string): Promise<void>;

  // Requests: applications to join + claims on an existing player record
  listApplications(leagueId: string): Promise<AdminApplication[]>;
  approveApplication(leagueId: string, applicationId: string, input: ApproveApplicationInput): Promise<void>;
  rejectApplication(leagueId: string, applicationId: string, decisionNote: string): Promise<void>;
  listLinkRequests(leagueId: string): Promise<AdminLinkRequest[]>;
  approveLinkRequest(leagueId: string, requestId: string): Promise<void>;
  rejectLinkRequest(leagueId: string, requestId: string): Promise<void>;

  // Roster: players and their teams (for granting a card)
  listPlayers(leagueId: string, includeArchived: boolean): Promise<AdminPlayer[]>;
  createPlayer(leagueId: string, input: CreatePlayerInput): Promise<AdminPlayer>;
  updatePlayer(leagueId: string, playerId: string, input: UpdatePlayerInput): Promise<void>;
  archivePlayer(leagueId: string, playerId: string): Promise<void>;
  listTeams(leagueId: string): Promise<TeamOption[]>;
  grantCard(leagueId: string, teamId: string, type: CardType): Promise<void>;

  // Competition: gameweeks and matches
  listGameweeks(leagueId: string): Promise<Gameweek[]>;
  createGameweek(leagueId: string, input: CreateGameweekInput): Promise<Gameweek>;
  transitionGameweek(leagueId: string, gameweekId: string, action: "open" | "lock"): Promise<void>;
  listMatches(leagueId: string): Promise<Match[]>;
  createMatch(leagueId: string, input: CreateMatchInput): Promise<Match>;
  transitionMatch(leagueId: string, matchId: string, action: "finalize-lineup" | "start" | "cancel"): Promise<void>;
  completeMatch(leagueId: string, matchId: string, scoreA: number, scoreB: number): Promise<void>;
  /** The saved draft lineups (null when none were set yet). */
  getLineup(leagueId: string, matchId: string): Promise<SetLineupInput | null>;
  /** Replaces the draft lineups of both sides. Needs exactly 5 starters per side to finalize later. */
  setLineup(leagueId: string, matchId: string, input: SetLineupInput): Promise<void>;

  /** Confirmed stat lines of a match (empty until stats were entered). */
  listMatchStats(leagueId: string, matchId: string): Promise<PlayerStatLine[]>;
  /** Submits + confirms each line (append-only server side). `needsRescore` = a scored match was reopened. */
  saveMatchStats(leagueId: string, matchId: string, lines: PlayerStatLine[]): Promise<{ needsRescore: boolean }>;
  /** Turns the confirmed stats into per-player base points (match must be COMPLETED). */
  scoreMatch(leagueId: string, matchId: string): Promise<void>;

  // Meetups (reservations)
  listReservations(leagueId: string): Promise<Meetup[]>;
  createReservation(leagueId: string, input: CreateMeetupInput): Promise<Meetup>;
  updateReservation(leagueId: string, id: string, input: CreateMeetupInput): Promise<void>;
  transitionReservation(leagueId: string, id: string, action: "publish" | "cancel" | "close"): Promise<void>;

  // Rules
  getRules(leagueId: string): Promise<RuleConfig>;
  listRuleVersions(leagueId: string): Promise<RuleVersionSummary[]>;
  previewRules(leagueId: string, overrides: RuleOverrides): Promise<RuleConfig>;
  publishRules(leagueId: string, overrides: RuleOverrides): Promise<void>;

  // Market (price updates)
  listMarketUpdates(leagueId: string): Promise<MarketUpdateSummary[]>;
  getMarketUpdate(leagueId: string, updateId: string): Promise<MarketUpdateDetail>;
  previewMarket(leagueId: string, periodStart: string, periodEnd: string): Promise<MarketUpdateDetail>;
  publishMarketUpdate(leagueId: string, updateId: string): Promise<void>;

  // Scoring
  scoreGameweek(leagueId: string, gameweekId: string): Promise<void>;
  finalizeGameweek(leagueId: string, gameweekId: string): Promise<void>;
  listGameweekPoints(leagueId: string, gameweekId: string): Promise<GameweekPointsRow[]>;
  setAward(leagueId: string, gameweekId: string, playerId: string, reason: string): Promise<void>;
}
