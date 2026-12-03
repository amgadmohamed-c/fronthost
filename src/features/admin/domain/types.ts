import type { CardType } from "@/features/cards";
import type { Gameweek } from "@/features/gameweeks";
import type { LeagueRole } from "@/features/leagues";
import type { Match } from "@/features/matches";
import type { Meetup } from "@/features/meetups";
import type { Position } from "@/features/players";
import type { Eligibility } from "@/features/players-directory";

/** Admin console: the write side of a league — members, requests, roster, competition, rules, market, scoring. */

export interface AdminMember {
  userId: string;
  role: LeagueRole;
  joinedAt: string;
  displayName: string | null;
}

export type RequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface AdminApplication {
  id: string;
  userId: string;
  applicantName: string | null;
  status: RequestStatus;
  note: string | null;
  decisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface AdminLinkRequest {
  id: string;
  status: RequestStatus;
  createdAt: string;
  playerId: string;
  playerName: string;
  requesterId: string;
  requesterName: string | null;
}

export interface AdminPlayer {
  id: string;
  name: string;
  position: Position;
  secondaryPosition: Position | null;
  /** 0–10, one decimal */
  rating: number;
  /** budget units */
  price: number;
  eligibility: Eligibility;
  archived: boolean;
  source: "APPLICATION" | "ADMIN_CREATED";
  linkedUserId: string | null;
}

export interface CreatePlayerInput {
  name: string;
  position: Position;
  secondaryPosition: Position | null;
  rating: number;
  price: number;
}

export interface UpdatePlayerInput {
  name: string;
  position: Position;
  rating: number;
  price: number;
  eligibility: Eligibility;
  reason?: string;
}

export interface ApproveApplicationInput {
  name?: string;
  position: Position;
  rating: number;
  price: number;
}

export interface TeamOption {
  id: string;
  name: string;
  ownerDisplayName: string | null;
}

export interface GameweekPointsRow {
  rank: number;
  teamId: string;
  teamName: string;
  totalPoints: number;
  playersPoints: number;
  transferPenalty: number;
}

/** Flattened view of the resolved rule config for the editor. */
export interface RuleConfig {
  version: number;
  published: boolean;
  globalVersion: number;
  initialBudget: number;
  freeTransfersPerGameweek: number;
  extraTransferPenaltyPoints: number;
  captainMultiplier: number;
  selfCaptainMultiplier: number;
  startersCount: number;
  maxSubstitutes: number;
}

/** The subset of rules an admin can override from the console. */
export interface RuleOverrides {
  initialBudget?: number;
  freeTransfersPerGameweek?: number;
  extraTransferPenaltyPoints?: number;
  captainMultiplier?: number;
  selfCaptainMultiplier?: number;
  maxSubstitutes?: number;
}

export interface RuleVersionSummary {
  id: string;
  version: number;
  globalVersion: number;
  createdAt: string;
}

export type MarketUpdateStatus = "PREVIEW" | "PUBLISHED" | "SUPERSEDED";

export interface MarketUpdateSummary {
  id: string;
  status: MarketUpdateStatus;
  periodStart: string;
  periodEnd: string;
  publishedAt: string | null;
  changes: number;
}

export interface MarketProposal {
  playerId: string;
  name: string;
  oldPrice: number;
  newPrice: number;
  direction: "RISE" | "FALL";
  matchesPlayed: number;
}

export interface MarketUpdateDetail {
  id: string;
  status: MarketUpdateStatus;
  periodStart: string;
  periodEnd: string;
  changes: number;
  proposals: MarketProposal[];
}

export interface CreateGameweekInput {
  startsAt: string;
  endsAt: string;
  transferDeadline: string;
}

export interface CreateMatchInput {
  gameweekId: string;
  scheduledAt: string;
  reservationId?: string;
}

/** One player's stat line for a match (the API requires every field; zero/false = nothing happened). */
export interface PlayerStatLine {
  playerId: string;
  minutesPlayed: number;
  started: boolean;
  goals: number;
  assists: number;
  cleanSheet: boolean;
  saves: number;
  penaltiesSaved: number;
  goalsConceded: number;
  defensiveContributions: number;
  yellowCards: number;
  redCards: number;
  ownGoals: number;
}

/** One side of a match: exactly 5 starters (player ids) and an optional substitute. */
export interface LineupSideInput {
  starters: string[];
  substitute?: string;
}

export interface SetLineupInput {
  sideA: LineupSideInput;
  sideB: LineupSideInput;
}

export interface CreateMeetupInput {
  title: string;
  location: string;
  startsAt: string;
  timezone: string;
  rsvpDeadline: string;
  instructions?: string;
}

export type { CardType, Eligibility, Gameweek, LeagueRole, Match, Meetup, Position };

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const MARKET_STATUS_LABEL: Record<MarketUpdateStatus, string> = {
  PREVIEW: "Preview",
  PUBLISHED: "Published",
  SUPERSEDED: "Superseded",
};

export const pendingOnly = <T extends { status: RequestStatus }>(items: T[]) => items.filter((i) => i.status === "PENDING");
