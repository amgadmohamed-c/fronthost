import { ApiError, apiFetch, fromApiPosition, toApiPosition, type Dto } from "@/shared/api";
import type { GameweekStatus } from "@/features/leagues";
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

type MemberDto = Dto<"LeagueMemberResponseDto">;
type ApplicationDto = Dto<"AdminApplicationItemDto">;
type LinkRequestDto = Dto<"LinkRequestAdminItemDto">;
type PlayerDto = Dto<"PlayerResponseDto">;
type TeamDto = Dto<"TeamSummaryResponseDto">;
type GameweekDto = Dto<"GameweekResponseDto">;
type MatchDto = Dto<"MatchResponseDto">;
type MatchDetailDto = Dto<"MatchDetailResponseDto">;
type ConfirmedStatDto = Dto<"ConfirmedStatLineResponseDto">;
type ReservationDto = Dto<"ReservationResponseDto">;
type RuleVersionDto = Dto<"RuleVersionResponseDto">;
type RulePreviewDto = Dto<"RulePreviewResponseDto">;
type RuleVersionSummaryDto = Dto<"RuleVersionSummaryDto">;
type RuleConfigDto = Dto<"RuleConfigResponseDto">;
type MarketSummaryDto = Dto<"MarketUpdateSummaryDto">;
type MarketDetailDto = Dto<"MarketUpdateDetailDto">;
type TeamPointsDto = Dto<"GameweekTeamPointsResponseDto">;

const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

/** Server messages are written for the UI: surface them, only fall back when they're missing. */
function friendly(err: unknown, fallback: string): Error {
  if (err instanceof ApiError) return err.status === 0 ? err : new Error(err.message || fallback);
  return new Error(fallback);
}

/** `SCORING` = locked for play, points being tallied: the app only knows `LOCKED`. */
const STATUS: Record<GameweekDto["status"], GameweekStatus> = {
  UPCOMING: "UPCOMING",
  OPEN: "OPEN",
  LOCKED: "LOCKED",
  SCORING: "LOCKED",
  FINALIZED: "FINALIZED",
};

const toMember = (dto: MemberDto): AdminMember => ({
  userId: dto.userId,
  role: dto.role,
  joinedAt: dto.joinedAt,
  displayName: dto.displayName ?? null,
});

const toApplication = (dto: ApplicationDto): AdminApplication => ({
  id: dto.id,
  userId: dto.userId,
  applicantName: dto.applicant?.displayName ?? null,
  status: dto.status,
  note: dto.note ?? null,
  decisionNote: dto.decisionNote ?? null,
  decidedAt: dto.decidedAt ?? null,
  createdAt: dto.createdAt,
});

const toLinkRequest = (dto: LinkRequestDto): AdminLinkRequest => ({
  id: dto.id,
  status: dto.status,
  createdAt: dto.createdAt,
  playerId: dto.player.id,
  playerName: dto.player.name,
  requesterId: dto.requester.userId,
  requesterName: dto.requester.displayName ?? null,
});

const toPlayer = (dto: PlayerDto): AdminPlayer => ({
  id: dto.id,
  name: dto.name,
  position: fromApiPosition(dto.primaryPosition),
  secondaryPosition: dto.secondaryPosition ? fromApiPosition(dto.secondaryPosition) : null,
  rating: round(dto.ratingCenti / 100, 1),
  price: dto.priceUnits,
  eligibility: dto.eligibility,
  archived: dto.archived,
  source: dto.source,
  linkedUserId: dto.linkedUserId ?? null,
});

const toTeam = (dto: TeamDto): TeamOption => ({ id: dto.id, name: dto.name, ownerDisplayName: dto.ownerDisplayName ?? null });

const toGameweek = (dto: GameweekDto): Gameweek => ({
  id: dto.id,
  number: dto.number,
  status: STATUS[dto.status],
  startsAt: dto.startsAt,
  endsAt: dto.endsAt,
  transferDeadline: dto.transferDeadline,
  marketLocked: dto.marketLocked,
});

const toMatch = (dto: MatchDto): Match => ({
  id: dto.id,
  gameweekId: dto.gameweekId,
  status: dto.status,
  scheduledAt: dto.scheduledAt,
  scoreA: dto.scoreA ?? null,
  scoreB: dto.scoreB ?? null,
});

const toReservation = (dto: ReservationDto): Meetup => ({
  id: dto.id,
  title: dto.title,
  location: dto.location,
  startsAt: dto.startsAt,
  timezone: dto.timezone,
  rsvpDeadline: dto.rsvpDeadline,
  instructions: dto.instructions ?? null,
  status: dto.status,
});

const toRuleConfig = (resolved: RuleConfigDto, meta: { version: number; published: boolean; globalVersion: number }): RuleConfig => ({
  version: meta.version,
  published: meta.published,
  globalVersion: meta.globalVersion,
  initialBudget: resolved.budget.initialBudgetUnits,
  freeTransfersPerGameweek: resolved.transfers.freeTransfersPerGameweek,
  extraTransferPenaltyPoints: resolved.transfers.extraTransferPenaltyPoints,
  captainMultiplier: resolved.captain.captainMultiplierBp / 100,
  selfCaptainMultiplier: resolved.captain.selfCaptainMultiplierBp / 100,
  startersCount: resolved.formation.startersCount,
  maxSubstitutes: resolved.formation.maxSubstitutes,
});

const toVersionSummary = (dto: RuleVersionSummaryDto): RuleVersionSummary => ({
  id: dto.id,
  version: dto.version,
  globalVersion: dto.globalVersion,
  createdAt: dto.createdAt,
});

const toMarketSummary = (dto: MarketSummaryDto): MarketUpdateSummary => ({
  id: dto.id,
  status: dto.status,
  periodStart: dto.periodStart,
  periodEnd: dto.periodEnd,
  publishedAt: dto.publishedAt ?? null,
  changes: dto.changes,
});

const toMarketDetail = (dto: MarketDetailDto): MarketUpdateDetail => ({
  id: dto.id,
  status: dto.status,
  periodStart: dto.periodStart,
  periodEnd: dto.periodEnd,
  changes: dto.changes,
  proposals: dto.proposals.map((p) => ({
    playerId: p.playerId,
    name: p.name,
    oldPrice: p.oldPriceUnits,
    newPrice: p.newPriceUnits,
    direction: p.direction,
    matchesPlayed: p.matchesPlayed,
  })),
});

const toPointsRow = (dto: TeamPointsDto): GameweekPointsRow => ({
  rank: dto.rank,
  teamId: dto.teamId,
  teamName: dto.teamName,
  totalPoints: round(dto.totalCentipoints / 100, 0),
  playersPoints: round(dto.playersCentipoints / 100, 0),
  transferPenalty: round(dto.transferPenaltyCentipoints / 100, 0),
});

/** Flatten the curated overrides into the nested RuleConfig shape the API expects. */
function overridePayload(overrides: RuleOverrides): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (overrides.initialBudget !== undefined) out.budget = { initialBudgetUnits: overrides.initialBudget };
  const transfers: Record<string, unknown> = {};
  if (overrides.freeTransfersPerGameweek !== undefined) transfers.freeTransfersPerGameweek = overrides.freeTransfersPerGameweek;
  if (overrides.extraTransferPenaltyPoints !== undefined) transfers.extraTransferPenaltyPoints = overrides.extraTransferPenaltyPoints;
  if (Object.keys(transfers).length) out.transfers = transfers;
  const captain: Record<string, unknown> = {};
  if (overrides.captainMultiplier !== undefined) captain.captainMultiplierBp = Math.round(overrides.captainMultiplier * 100);
  if (overrides.selfCaptainMultiplier !== undefined) captain.selfCaptainMultiplierBp = Math.round(overrides.selfCaptainMultiplier * 100);
  if (Object.keys(captain).length) out.captain = captain;
  if (overrides.maxSubstitutes !== undefined) out.formation = { maxSubstitutes: overrides.maxSubstitutes };
  return out;
}

const toReservationBody = (input: CreateMeetupInput): Dto<"CreateReservationDto"> => ({
  title: input.title.trim(),
  location: input.location.trim(),
  startsAt: input.startsAt,
  timezone: input.timezone,
  rsvpDeadline: input.rsvpDeadline,
  instructions: input.instructions?.trim() || undefined,
});

export const apiAdminRepository: AdminRepository = {
  // Members -----------------------------------------------------------------
  async listMembers(leagueId: string): Promise<AdminMember[]> {
    const dtos = await apiFetch<MemberDto[]>(`/api/v1/leagues/${leagueId}/members`);
    return dtos.map(toMember);
  },

  async setMemberRole(leagueId: string, userId: string, role: LeagueRole): Promise<void> {
    try {
      // `SetRoleDto.role` is an untyped object in the spec (Nest quirk): send the documented enum.
      const body = { role } as unknown as Dto<"SetRoleDto">;
      await apiFetch<Dto<"SetRoleResponseDto">>(`/api/v1/leagues/${leagueId}/members/${userId}/role`, { method: "PATCH", body });
    } catch (err) {
      throw friendly(err, "That role change didn't stick. Try again.");
    }
  },

  async removeMember(leagueId: string, userId: string): Promise<void> {
    try {
      await apiFetch(`/api/v1/leagues/${leagueId}/members/${userId}`, { method: "DELETE" });
    } catch (err) {
      throw friendly(err, "We couldn't remove that member. Try again.");
    }
  },

  // Requests ----------------------------------------------------------------
  async listApplications(leagueId: string): Promise<AdminApplication[]> {
    const dtos = await apiFetch<ApplicationDto[]>(`/api/v1/leagues/${leagueId}/applications`);
    return dtos.map(toApplication);
  },

  async approveApplication(leagueId: string, applicationId: string, input: ApproveApplicationInput): Promise<void> {
    try {
      const body = {
        name: input.name?.trim() || undefined,
        primaryPosition: toApiPosition(input.position),
        ratingCenti: Math.round(input.rating * 100),
        priceUnits: input.price,
      } as unknown as Dto<"ApproveApplicationDto">;
      await apiFetch<Dto<"ApproveApplicationResponseDto">>(`/api/v1/leagues/${leagueId}/applications/${applicationId}/approve`, { method: "POST", body });
    } catch (err) {
      throw friendly(err, "That application couldn't be approved. Try again.");
    }
  },

  async rejectApplication(leagueId: string, applicationId: string, decisionNote: string): Promise<void> {
    try {
      await apiFetch<Dto<"RejectApplicationResponseDto">>(`/api/v1/leagues/${leagueId}/applications/${applicationId}/reject`, {
        method: "POST",
        body: { decisionNote: decisionNote.trim() || undefined },
      });
    } catch (err) {
      throw friendly(err, "That application couldn't be rejected. Try again.");
    }
  },

  async listLinkRequests(leagueId: string): Promise<AdminLinkRequest[]> {
    const dtos = await apiFetch<LinkRequestDto[]>(`/api/v1/leagues/${leagueId}/link-requests`);
    return dtos.map(toLinkRequest);
  },

  async approveLinkRequest(leagueId: string, requestId: string): Promise<void> {
    try {
      await apiFetch<Dto<"ApproveLinkResponseDto">>(`/api/v1/leagues/${leagueId}/link-requests/${requestId}/approve`, { method: "POST" });
    } catch (err) {
      throw friendly(err, "That claim couldn't be approved. Try again.");
    }
  },

  async rejectLinkRequest(leagueId: string, requestId: string): Promise<void> {
    try {
      await apiFetch<Dto<"RejectLinkResponseDto">>(`/api/v1/leagues/${leagueId}/link-requests/${requestId}/reject`, { method: "POST" });
    } catch (err) {
      throw friendly(err, "That claim couldn't be rejected. Try again.");
    }
  },

  // Roster ------------------------------------------------------------------
  async listPlayers(leagueId: string, includeArchived: boolean): Promise<AdminPlayer[]> {
    const dto = await apiFetch<Dto<"PlayerListResponseDto">>(`/api/v1/leagues/${leagueId}/players`, {
      query: { includeArchived, limit: 100, page: 1 },
    });
    return dto.items.map(toPlayer);
  },

  async createPlayer(leagueId: string, input: CreatePlayerInput): Promise<AdminPlayer> {
    try {
      const body = {
        name: input.name.trim(),
        primaryPosition: toApiPosition(input.position),
        secondaryPosition: input.secondaryPosition ? toApiPosition(input.secondaryPosition) : undefined,
        ratingCenti: Math.round(input.rating * 100),
        priceUnits: input.price,
      } as unknown as Dto<"CreatePlayerDto">;
      const dto = await apiFetch<PlayerDto>(`/api/v1/leagues/${leagueId}/players`, { method: "POST", body });
      return toPlayer(dto);
    } catch (err) {
      throw friendly(err, "That player couldn't be added. Try again.");
    }
  },

  async updatePlayer(leagueId: string, playerId: string, input: UpdatePlayerInput): Promise<void> {
    try {
      const body = {
        name: input.name.trim(),
        primaryPosition: toApiPosition(input.position),
        ratingCenti: Math.round(input.rating * 100),
        priceUnits: input.price,
        eligibility: input.eligibility,
        reason: input.reason?.trim() || undefined,
      } as unknown as Dto<"UpdatePlayerDto">;
      await apiFetch<PlayerDto>(`/api/v1/leagues/${leagueId}/players/${playerId}`, { method: "PATCH", body });
    } catch (err) {
      throw friendly(err, "Those player changes didn't save. Try again.");
    }
  },

  async archivePlayer(leagueId: string, playerId: string): Promise<void> {
    try {
      await apiFetch<PlayerDto>(`/api/v1/leagues/${leagueId}/players/${playerId}/archive`, { method: "POST" });
    } catch (err) {
      throw friendly(err, "That player couldn't be archived. Try again.");
    }
  },

  async listTeams(leagueId: string): Promise<TeamOption[]> {
    const dtos = await apiFetch<TeamDto[]>(`/api/v1/leagues/${leagueId}/teams`);
    return dtos.map(toTeam);
  },

  async grantCard(leagueId: string, teamId: string, type: CardType): Promise<void> {
    try {
      const body = { type } as unknown as Dto<"GrantCardDto">;
      await apiFetch<Dto<"GrantCardResponseDto">>(`/api/v1/leagues/${leagueId}/teams/${teamId}/cards`, { method: "POST", body });
    } catch (err) {
      throw friendly(err, "That card couldn't be granted. Try again.");
    }
  },

  // Competition -------------------------------------------------------------
  async listGameweeks(leagueId: string): Promise<Gameweek[]> {
    const dtos = await apiFetch<GameweekDto[]>(`/api/v1/leagues/${leagueId}/gameweeks`);
    return dtos.map(toGameweek);
  },

  async createGameweek(leagueId: string, input: CreateGameweekInput): Promise<Gameweek> {
    try {
      const dto = await apiFetch<GameweekDto>(`/api/v1/leagues/${leagueId}/gameweeks`, { method: "POST", body: input });
      return toGameweek(dto);
    } catch (err) {
      throw friendly(err, "That gameweek couldn't be created. Check the dates.");
    }
  },

  async transitionGameweek(leagueId: string, gameweekId: string, action: "open" | "lock"): Promise<void> {
    try {
      await apiFetch<GameweekDto>(`/api/v1/leagues/${leagueId}/gameweeks/${gameweekId}/${action}`, { method: "POST" });
    } catch (err) {
      throw friendly(err, action === "open" ? "That gameweek couldn't be opened. Try again." : "That gameweek couldn't be locked. Try again.");
    }
  },

  async listMatches(leagueId: string): Promise<Match[]> {
    const dtos = await apiFetch<MatchDto[]>(`/api/v1/leagues/${leagueId}/matches`);
    return dtos.map(toMatch);
  },

  async createMatch(leagueId: string, input: CreateMatchInput): Promise<Match> {
    try {
      const dto = await apiFetch<MatchDto>(`/api/v1/leagues/${leagueId}/matches`, { method: "POST", body: input });
      return toMatch(dto);
    } catch (err) {
      throw friendly(err, "That match couldn't be scheduled. Try again.");
    }
  },

  async transitionMatch(leagueId: string, matchId: string, action: "finalize-lineup" | "start" | "cancel"): Promise<void> {
    try {
      await apiFetch<MatchDto>(`/api/v1/leagues/${leagueId}/matches/${matchId}/${action}`, { method: "POST" });
    } catch (err) {
      throw friendly(err, "That match update didn't go through. Try again.");
    }
  },

  async completeMatch(leagueId: string, matchId: string, scoreA: number, scoreB: number): Promise<void> {
    try {
      await apiFetch<MatchDto>(`/api/v1/leagues/${leagueId}/matches/${matchId}/complete`, { method: "POST", body: { scoreA, scoreB } });
    } catch (err) {
      throw friendly(err, "That score couldn't be recorded. Try again.");
    }
  },

  async getLineup(leagueId: string, matchId: string): Promise<SetLineupInput | null> {
    const dto = await apiFetch<MatchDetailDto>(`/api/v1/leagues/${leagueId}/matches/${matchId}`);
    if (!dto.lineups) return null;
    const side = (players: { playerId: string; role: "STARTER" | "SUBSTITUTE" }[]) => ({
      starters: players.filter((p) => p.role === "STARTER").map((p) => p.playerId),
      substitute: players.find((p) => p.role === "SUBSTITUTE")?.playerId,
    });
    const next = { sideA: side(dto.lineups.A), sideB: side(dto.lineups.B) };
    return next.sideA.starters.length + next.sideB.starters.length === 0 ? null : next;
  },

  async setLineup(leagueId: string, matchId: string, input: SetLineupInput): Promise<void> {
    const clean = (side: SetLineupInput["sideA"]) => (side.substitute ? { starters: side.starters, substitute: side.substitute } : { starters: side.starters });
    try {
      await apiFetch(`/api/v1/leagues/${leagueId}/matches/${matchId}/lineup`, {
        method: "PUT",
        body: { sideA: clean(input.sideA), sideB: clean(input.sideB) },
      });
    } catch (err) {
      throw friendly(err, "That lineup couldn't be saved. Check both sides and try again.");
    }
  },

  async listMatchStats(leagueId: string, matchId: string): Promise<PlayerStatLine[]> {
    const dtos = await apiFetch<ConfirmedStatDto[]>(`/api/v1/leagues/${leagueId}/matches/${matchId}/statistics`);
    return dtos.map((d) => ({
      playerId: d.playerId,
      minutesPlayed: d.minutesPlayed,
      started: d.started,
      goals: d.goals,
      assists: d.assists,
      cleanSheet: d.cleanSheet,
      saves: d.saves,
      penaltiesSaved: d.penaltiesSaved,
      goalsConceded: d.goalsConceded,
      defensiveContributions: d.defensiveContributions,
      yellowCards: d.yellowCards,
      redCards: d.redCards,
      ownGoals: d.ownGoals,
    }));
  },

  async saveMatchStats(leagueId: string, matchId: string, lines: PlayerStatLine[]): Promise<{ needsRescore: boolean }> {
    const base = `/api/v1/leagues/${leagueId}/matches/${matchId}/statistics`;
    let needsRescore = false;
    let saved = 0;
    try {
      // Submissions are append-only and each needs its own confirm, so go one player at a time.
      for (const { playerId, ...stats } of lines) {
        const submission = await apiFetch<Dto<"StatsSubmissionResponseDto">>(`${base}/submissions`, { method: "POST", body: { playerId, stats } });
        const confirmed = await apiFetch<Dto<"ConfirmStatsResponseDto">>(`${base}/confirm`, { method: "POST", body: { submissionId: submission.submissionId } });
        needsRescore ||= confirmed.needsRescore;
        saved += 1;
      }
    } catch (err) {
      const reason = friendly(err, "That stat line was rejected. Check the numbers.").message;
      throw new Error(saved > 0 ? `Saved ${saved} of ${lines.length} players, then: ${reason}` : reason);
    }
    return { needsRescore };
  },

  async scoreMatch(leagueId: string, matchId: string): Promise<void> {
    try {
      await apiFetch(`/api/v1/leagues/${leagueId}/matches/${matchId}/score`, { method: "POST" });
    } catch (err) {
      throw friendly(err, "The match couldn't be scored. Confirm the stats first.");
    }
  },

  // Meetups -----------------------------------------------------------------
  async listReservations(leagueId: string): Promise<Meetup[]> {
    const dtos = await apiFetch<ReservationDto[]>(`/api/v1/leagues/${leagueId}/reservations`);
    return dtos.map(toReservation);
  },

  async createReservation(leagueId: string, input: CreateMeetupInput): Promise<Meetup> {
    try {
      const dto = await apiFetch<ReservationDto>(`/api/v1/leagues/${leagueId}/reservations`, { method: "POST", body: toReservationBody(input) });
      return toReservation(dto);
    } catch (err) {
      throw friendly(err, "That meetup couldn't be created. Check the dates.");
    }
  },

  async updateReservation(leagueId: string, id: string, input: CreateMeetupInput): Promise<void> {
    try {
      await apiFetch<ReservationDto>(`/api/v1/leagues/${leagueId}/reservations/${id}`, { method: "PATCH", body: toReservationBody(input) });
    } catch (err) {
      throw friendly(err, "Those meetup changes didn't save. Try again.");
    }
  },

  async transitionReservation(leagueId: string, id: string, action: "publish" | "cancel" | "close"): Promise<void> {
    try {
      await apiFetch<Dto<"ReservationTransitionResponseDto">>(`/api/v1/leagues/${leagueId}/reservations/${id}/${action}`, { method: "POST" });
    } catch (err) {
      throw friendly(err, "That meetup update didn't go through. Try again.");
    }
  },

  // Rules -------------------------------------------------------------------
  async getRules(leagueId: string): Promise<RuleConfig> {
    const dto = await apiFetch<RuleVersionDto>(`/api/v1/leagues/${leagueId}/rules`);
    return toRuleConfig(dto.resolved, { version: dto.version, published: dto.published, globalVersion: dto.globalVersion });
  },

  async listRuleVersions(leagueId: string): Promise<RuleVersionSummary[]> {
    const dtos = await apiFetch<RuleVersionSummaryDto[]>(`/api/v1/leagues/${leagueId}/rules/versions`);
    return dtos.map(toVersionSummary);
  },

  async previewRules(leagueId: string, overrides: RuleOverrides): Promise<RuleConfig> {
    try {
      const body = { overrides: overridePayload(overrides) } as unknown as Dto<"RuleOverridesDto">;
      const dto = await apiFetch<RulePreviewDto>(`/api/v1/leagues/${leagueId}/rules/preview`, { method: "POST", body });
      return toRuleConfig(dto.resolved, { version: 0, published: false, globalVersion: dto.globalVersion });
    } catch (err) {
      throw friendly(err, "Those overrides aren't valid. Check the values.");
    }
  },

  async publishRules(leagueId: string, overrides: RuleOverrides): Promise<void> {
    try {
      const body = { overrides: overridePayload(overrides) } as unknown as Dto<"RuleOverridesDto">;
      await apiFetch<RuleVersionDto>(`/api/v1/leagues/${leagueId}/rules/overrides`, { method: "PUT", body });
    } catch (err) {
      throw friendly(err, "Those rules couldn't be published. Try again.");
    }
  },

  // Market ------------------------------------------------------------------
  async listMarketUpdates(leagueId: string): Promise<MarketUpdateSummary[]> {
    const dtos = await apiFetch<MarketSummaryDto[]>(`/api/v1/leagues/${leagueId}/market/updates`);
    return dtos.map(toMarketSummary);
  },

  async getMarketUpdate(leagueId: string, updateId: string): Promise<MarketUpdateDetail> {
    const dto = await apiFetch<MarketDetailDto>(`/api/v1/leagues/${leagueId}/market/updates/${updateId}`);
    return toMarketDetail(dto);
  },

  async previewMarket(leagueId: string, periodStart: string, periodEnd: string): Promise<MarketUpdateDetail> {
    try {
      const dto = await apiFetch<MarketDetailDto>(`/api/v1/leagues/${leagueId}/market/updates/preview`, {
        method: "POST",
        body: { periodStart, periodEnd },
      });
      return toMarketDetail(dto);
    } catch (err) {
      throw friendly(err, "We couldn't compute a price preview for that period.");
    }
  },

  async publishMarketUpdate(leagueId: string, updateId: string): Promise<void> {
    try {
      await apiFetch<Dto<"PublishMarketResponseDto">>(`/api/v1/leagues/${leagueId}/market/updates/${updateId}/publish`, { method: "POST" });
    } catch (err) {
      throw friendly(err, "That update couldn't be published. Try again.");
    }
  },

  // Scoring -----------------------------------------------------------------
  async scoreGameweek(leagueId: string, gameweekId: string): Promise<void> {
    try {
      await apiFetch<Dto<"ScoreGameweekResponseDto">>(`/api/v1/leagues/${leagueId}/gameweeks/${gameweekId}/score`, { method: "POST" });
    } catch (err) {
      throw friendly(err, "Scoring failed. Make sure every match is scored first.");
    }
  },

  async finalizeGameweek(leagueId: string, gameweekId: string): Promise<void> {
    try {
      await apiFetch<Dto<"FinalizeGameweekResponseDto">>(`/api/v1/leagues/${leagueId}/gameweeks/${gameweekId}/finalize`, { method: "POST" });
    } catch (err) {
      throw friendly(err, "That gameweek couldn't be finalized. Try again.");
    }
  },

  async listGameweekPoints(leagueId: string, gameweekId: string): Promise<GameweekPointsRow[]> {
    const dtos = await apiFetch<TeamPointsDto[]>(`/api/v1/leagues/${leagueId}/gameweeks/${gameweekId}/points`);
    return dtos.map(toPointsRow);
  },

  async setAward(leagueId: string, gameweekId: string, playerId: string, reason: string): Promise<void> {
    try {
      await apiFetch<Dto<"SetAwardResponseDto">>(`/api/v1/leagues/${leagueId}/gameweeks/${gameweekId}/award`, {
        method: "PUT",
        body: { playerId, reason: reason.trim() },
      });
    } catch (err) {
      throw friendly(err, "That award couldn't be saved. Try again.");
    }
  },
};
