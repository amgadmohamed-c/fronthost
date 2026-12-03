import type { Page, Position } from "@/features/players";

/**
 * Players directory: the league's real players — who's claimed by a fantasy account, and your own
 * applications to be added as a player. Read-only for members; approving lives in the Admin slice.
 */

export type Eligibility = "ELIGIBLE" | "INELIGIBLE" | "ARCHIVED";
export type ApplicationStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface DirectoryPlayer {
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
  /** fantasy account linked to this real player; null while unclaimed */
  linkedUserId: string | null;
}

export interface DirectoryQuery {
  q?: string;
  position?: Position | "ALL";
  /** archived players are hidden unless this is set */
  includeArchived?: boolean;
  page: number;
  limit: number;
}

export type DirectoryPage = Page<DirectoryPlayer>;

export interface Application {
  id: string;
  status: ApplicationStatus;
  /** the note you sent when you applied */
  note: string | null;
  /** the admin's note, only on a rejection */
  decisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  PENDING: "In review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

/** A player can be claimed while nobody has linked to them and they're not archived. */
export const isClaimable = (p: DirectoryPlayer) =>
  !p.archived && p.eligibility !== "ARCHIVED" && p.linkedUserId === null;

/** Only one application can be in review at a time. */
export const hasPendingApplication = (apps: Application[]) => apps.some((a) => a.status === "PENDING");
