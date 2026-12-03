"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminRepository } from "../data";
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

export const adminKeys = {
  all: (leagueId: string) => ["admin", leagueId] as const,
  members: (leagueId: string) => ["admin", leagueId, "members"] as const,
  applications: (leagueId: string) => ["admin", leagueId, "applications"] as const,
  linkRequests: (leagueId: string) => ["admin", leagueId, "link-requests"] as const,
  players: (leagueId: string, includeArchived: boolean) => ["admin", leagueId, "players", includeArchived] as const,
  teams: (leagueId: string) => ["admin", leagueId, "teams"] as const,
  gameweeks: (leagueId: string) => ["admin", leagueId, "gameweeks"] as const,
  matches: (leagueId: string) => ["admin", leagueId, "matches"] as const,
  lineup: (leagueId: string, matchId: string) => ["admin", leagueId, "lineup", matchId] as const,
  matchStats: (leagueId: string, matchId: string) => ["admin", leagueId, "match-stats", matchId] as const,
  reservations: (leagueId: string) => ["admin", leagueId, "reservations"] as const,
  rules: (leagueId: string) => ["admin", leagueId, "rules"] as const,
  ruleVersions: (leagueId: string) => ["admin", leagueId, "rule-versions"] as const,
  marketUpdates: (leagueId: string) => ["admin", leagueId, "market-updates"] as const,
  marketDetail: (leagueId: string, updateId: string) => ["admin", leagueId, "market-updates", updateId] as const,
  points: (leagueId: string, gameweekId: string) => ["admin", leagueId, "points", gameweekId] as const,
};

/** Every console write refreshes the whole admin namespace: tabs stay consistent with one another. */
function useAdminAction<TVars, TData = void>(
  leagueId: string,
  mutationFn: (vars: TVars) => Promise<TData>,
  success: string | ((vars: TVars, data: TData) => string),
  failure: string,
  options: { silent?: boolean } = {},
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (data, vars) => {
      void qc.invalidateQueries({ queryKey: adminKeys.all(leagueId) });
      // The public match pages and standings read the same writes.
      void qc.invalidateQueries({ queryKey: ["matches", leagueId] });
      if (!options.silent) toast.success(typeof success === "function" ? success(vars, data) : success);
    },
    onError: (err) => toast.error(failure, { description: err instanceof Error ? err.message : "Try again." }),
  });
}

// Members --------------------------------------------------------------------
export const useAdminMembers = (leagueId: string) =>
  useQuery({ queryKey: adminKeys.members(leagueId), queryFn: () => adminRepository.listMembers(leagueId) });

export const useSetMemberRole = (leagueId: string) =>
  useAdminAction<{ userId: string; role: LeagueRole }>(
    leagueId,
    ({ userId, role }) => adminRepository.setMemberRole(leagueId, userId, role),
    "Role updated",
    "Role not updated",
  );

export const useRemoveMember = (leagueId: string) =>
  useAdminAction<string>(leagueId, (userId) => adminRepository.removeMember(leagueId, userId), "Member removed", "Member not removed");

// Requests -------------------------------------------------------------------
export const useAdminApplications = (leagueId: string) =>
  useQuery({ queryKey: adminKeys.applications(leagueId), queryFn: () => adminRepository.listApplications(leagueId) });

export const useApproveApplication = (leagueId: string) =>
  useAdminAction<{ applicationId: string; input: ApproveApplicationInput }>(
    leagueId,
    ({ applicationId, input }) => adminRepository.approveApplication(leagueId, applicationId, input),
    "Application approved",
    "Application not approved",
  );

export const useRejectApplication = (leagueId: string) =>
  useAdminAction<{ applicationId: string; decisionNote: string }>(
    leagueId,
    ({ applicationId, decisionNote }) => adminRepository.rejectApplication(leagueId, applicationId, decisionNote),
    "Application rejected",
    "Application not rejected",
  );

export const useAdminLinkRequests = (leagueId: string) =>
  useQuery({ queryKey: adminKeys.linkRequests(leagueId), queryFn: () => adminRepository.listLinkRequests(leagueId) });

export const useApproveLinkRequest = (leagueId: string) =>
  useAdminAction<string>(leagueId, (requestId) => adminRepository.approveLinkRequest(leagueId, requestId), "Claim approved", "Claim not approved");

export const useRejectLinkRequest = (leagueId: string) =>
  useAdminAction<string>(leagueId, (requestId) => adminRepository.rejectLinkRequest(leagueId, requestId), "Claim rejected", "Claim not rejected");

// Roster ---------------------------------------------------------------------
export const useAdminPlayers = (leagueId: string, includeArchived: boolean) =>
  useQuery({
    queryKey: adminKeys.players(leagueId, includeArchived),
    queryFn: () => adminRepository.listPlayers(leagueId, includeArchived),
  });

export const useAdminTeams = (leagueId: string) =>
  useQuery({ queryKey: adminKeys.teams(leagueId), queryFn: () => adminRepository.listTeams(leagueId) });

export const useCreatePlayer = (leagueId: string) =>
  useAdminAction<CreatePlayerInput, AdminPlayer>(
    leagueId,
    (input) => adminRepository.createPlayer(leagueId, input),
    (_vars, player) => `${player.name} added to the roster`,
    "Player not added",
  );

export const useUpdatePlayer = (leagueId: string) =>
  useAdminAction<{ playerId: string; input: UpdatePlayerInput }>(
    leagueId,
    ({ playerId, input }) => adminRepository.updatePlayer(leagueId, playerId, input),
    "Player updated",
    "Player not updated",
  );

export const useArchivePlayer = (leagueId: string) =>
  useAdminAction<string>(leagueId, (playerId) => adminRepository.archivePlayer(leagueId, playerId), "Player archived", "Player not archived");

export const useGrantCard = (leagueId: string) =>
  useAdminAction<{ teamId: string; type: CardType }>(
    leagueId,
    ({ teamId, type }) => adminRepository.grantCard(leagueId, teamId, type),
    "Card granted",
    "Card not granted",
  );

// Competition ----------------------------------------------------------------
export const useAdminGameweeks = (leagueId: string) =>
  useQuery({ queryKey: adminKeys.gameweeks(leagueId), queryFn: () => adminRepository.listGameweeks(leagueId) });

export const useCreateGameweek = (leagueId: string) =>
  useAdminAction<CreateGameweekInput, Gameweek>(
    leagueId,
    (input) => adminRepository.createGameweek(leagueId, input),
    (_vars, gw) => `Gameweek ${gw.number} created`,
    "Gameweek not created",
  );

export const useTransitionGameweek = (leagueId: string) =>
  useAdminAction<{ gameweekId: string; action: "open" | "lock" }>(
    leagueId,
    ({ gameweekId, action }) => adminRepository.transitionGameweek(leagueId, gameweekId, action),
    (vars) => (vars.action === "open" ? "Gameweek opened" : "Gameweek locked"),
    "Gameweek not updated",
  );

export const useAdminMatches = (leagueId: string) =>
  useQuery({ queryKey: adminKeys.matches(leagueId), queryFn: () => adminRepository.listMatches(leagueId) });

export const useCreateMatch = (leagueId: string) =>
  useAdminAction<CreateMatchInput, Match>(
    leagueId,
    (input) => adminRepository.createMatch(leagueId, input),
    "Match scheduled",
    "Match not scheduled",
  );

export const useTransitionMatch = (leagueId: string) =>
  useAdminAction<{ matchId: string; action: "finalize-lineup" | "start" | "cancel" }>(
    leagueId,
    ({ matchId, action }) => adminRepository.transitionMatch(leagueId, matchId, action),
    (vars) =>
      vars.action === "finalize-lineup" ? "Lineups finalized" : vars.action === "start" ? "Match kicked off" : "Match cancelled",
    "Match not updated",
  );

export const useMatchLineup = (leagueId: string, matchId: string) =>
  useQuery({
    queryKey: adminKeys.lineup(leagueId, matchId),
    queryFn: () => adminRepository.getLineup(leagueId, matchId),
    // The sheet seeds its form from this once; refetching under the admin's hands would overwrite edits.
    staleTime: Infinity,
    gcTime: 0,
  });

/** Save the draft lineups; with `finalize` the same click freezes them (PUT lineup, then POST finalize-lineup). */
export const useSaveLineup = (leagueId: string) =>
  useAdminAction<{ matchId: string; input: SetLineupInput; finalize: boolean }>(
    leagueId,
    async ({ matchId, input, finalize }) => {
      await adminRepository.setLineup(leagueId, matchId, input);
      if (finalize) await adminRepository.transitionMatch(leagueId, matchId, "finalize-lineup");
    },
    (vars) => (vars.finalize ? "Lineups finalized" : "Lineup saved"),
    "Lineup not saved",
  );

export const useMatchStats = (leagueId: string, matchId: string) =>
  useQuery({
    queryKey: adminKeys.matchStats(leagueId, matchId),
    queryFn: () => adminRepository.listMatchStats(leagueId, matchId),
    // The sheet seeds its form from this once; don't refetch under the admin's hands.
    staleTime: Infinity,
    gcTime: 0,
  });

export const useSaveMatchStats = (leagueId: string) =>
  useAdminAction<{ matchId: string; lines: PlayerStatLine[] }, { needsRescore: boolean }>(
    leagueId,
    ({ matchId, lines }) => adminRepository.saveMatchStats(leagueId, matchId, lines),
    (_vars, result) => (result.needsRescore ? "Stats saved — score the match again" : "Stats saved"),
    "Stats not saved",
  );

export const useScoreMatch = (leagueId: string) =>
  useAdminAction<string>(leagueId, (matchId) => adminRepository.scoreMatch(leagueId, matchId), "Match scored", "Match not scored");

export const useCompleteMatch = (leagueId: string) =>
  useAdminAction<{ matchId: string; scoreA: number; scoreB: number }>(
    leagueId,
    ({ matchId, scoreA, scoreB }) => adminRepository.completeMatch(leagueId, matchId, scoreA, scoreB),
    "Score recorded",
    "Score not recorded",
  );

// Meetups --------------------------------------------------------------------
export const useAdminReservations = (leagueId: string) =>
  useQuery({ queryKey: adminKeys.reservations(leagueId), queryFn: () => adminRepository.listReservations(leagueId) });

export const useCreateReservation = (leagueId: string) =>
  useAdminAction<CreateMeetupInput, Meetup>(
    leagueId,
    (input) => adminRepository.createReservation(leagueId, input),
    "Meetup drafted",
    "Meetup not created",
  );

export const useUpdateReservation = (leagueId: string) =>
  useAdminAction<{ id: string; input: CreateMeetupInput }>(
    leagueId,
    ({ id, input }) => adminRepository.updateReservation(leagueId, id, input),
    "Meetup updated",
    "Meetup not updated",
  );

export const useTransitionReservation = (leagueId: string) =>
  useAdminAction<{ id: string; action: "publish" | "cancel" | "close" }>(
    leagueId,
    ({ id, action }) => adminRepository.transitionReservation(leagueId, id, action),
    (vars) => (vars.action === "publish" ? "Meetup published" : vars.action === "close" ? "Meetup closed" : "Meetup cancelled"),
    "Meetup not updated",
  );

// Rules ----------------------------------------------------------------------
export const useRules = (leagueId: string) =>
  useQuery({ queryKey: adminKeys.rules(leagueId), queryFn: () => adminRepository.getRules(leagueId) });

export const useRuleVersions = (leagueId: string) =>
  useQuery({ queryKey: adminKeys.ruleVersions(leagueId), queryFn: () => adminRepository.listRuleVersions(leagueId) });

export const usePreviewRules = (leagueId: string) =>
  useAdminAction<RuleOverrides, RuleConfig>(
    leagueId,
    (overrides) => adminRepository.previewRules(leagueId, overrides),
    "Preview ready",
    "Preview failed",
  );

export const usePublishRules = (leagueId: string) =>
  useAdminAction<RuleOverrides>(leagueId, (overrides) => adminRepository.publishRules(leagueId, overrides), "Rules published", "Rules not published");

// Market ---------------------------------------------------------------------
export const useAdminMarketUpdates = (leagueId: string) =>
  useQuery({ queryKey: adminKeys.marketUpdates(leagueId), queryFn: () => adminRepository.listMarketUpdates(leagueId) });

export const useMarketUpdate = (leagueId: string, updateId: string | null) =>
  useQuery({
    queryKey: adminKeys.marketDetail(leagueId, updateId ?? "none"),
    queryFn: () => adminRepository.getMarketUpdate(leagueId, updateId!),
    enabled: Boolean(updateId),
  });

export const usePreviewMarket = (leagueId: string) =>
  useAdminAction<{ periodStart: string; periodEnd: string }, MarketUpdateDetail>(
    leagueId,
    ({ periodStart, periodEnd }) => adminRepository.previewMarket(leagueId, periodStart, periodEnd),
    "Price preview ready",
    "Preview failed",
  );

export const usePublishMarketUpdate = (leagueId: string) =>
  useAdminAction<string>(leagueId, (updateId) => adminRepository.publishMarketUpdate(leagueId, updateId), "Prices published", "Update not published");

// Scoring --------------------------------------------------------------------
export const useScoreGameweek = (leagueId: string) =>
  useAdminAction<string>(leagueId, (gameweekId) => adminRepository.scoreGameweek(leagueId, gameweekId), "Gameweek scored", "Scoring failed");

export const useFinalizeGameweek = (leagueId: string) =>
  useAdminAction<string>(leagueId, (gameweekId) => adminRepository.finalizeGameweek(leagueId, gameweekId), "Gameweek finalized", "Finalize failed");

export const useSetAward = (leagueId: string) =>
  useAdminAction<{ gameweekId: string; playerId: string; reason: string }>(
    leagueId,
    ({ gameweekId, playerId, reason }) => adminRepository.setAward(leagueId, gameweekId, playerId, reason),
    "Award saved",
    "Award not saved",
  );

export const useGameweekPoints = (leagueId: string, gameweekId: string | null) =>
  useQuery({
    queryKey: adminKeys.points(leagueId, gameweekId ?? "none"),
    queryFn: () => adminRepository.listGameweekPoints(leagueId, gameweekId!),
    enabled: Boolean(gameweekId),
  });

export type {
  AdminApplication,
  AdminLinkRequest,
  AdminMember,
  AdminPlayer,
  Gameweek,
  GameweekPointsRow,
  MarketUpdateDetail,
  MarketUpdateSummary,
  Match,
  Meetup,
  RuleConfig,
  RuleVersionSummary,
  TeamOption,
};
