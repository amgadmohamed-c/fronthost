/** Meetups: league reservations with an RSVP window. */

export type ReservationStatus = "DRAFT" | "PUBLISHED" | "CANCELLED" | "CLOSED";
export type RsvpStatus = "IN" | "NOT_SURE" | "OUT";

export interface Meetup {
  id: string;
  title: string;
  location: string;
  startsAt: string;
  /** IANA time zone for display; instants are stored in UTC */
  timezone: string;
  /** after this moment RSVPs are rejected */
  rsvpDeadline: string;
  instructions: string | null;
  status: ReservationStatus;
}

export interface RsvpCounts {
  IN: number;
  NOT_SURE: number;
  OUT: number;
}

export interface RsvpResponseItem {
  playerId: string;
  /** null if the player row no longer resolves */
  name: string | null;
  status: RsvpStatus;
  updatedAt: string;
}

export interface MeetupResponses {
  counts: RsvpCounts;
  /** the caller's own answer; null if they have no linked player */
  mine: RsvpStatus | null;
  /** per-player responses; only populated for admins */
  responses: RsvpResponseItem[];
}

export const RSVP_LABEL: Record<RsvpStatus, string> = {
  IN: "I'm in",
  NOT_SURE: "Not sure",
  OUT: "Can't make it",
};

/** RSVPs are open only while the meetup is PUBLISHED and the deadline hasn't passed. */
export function rsvpOpen(meetup: Meetup, now = Date.now()): boolean {
  return meetup.status === "PUBLISHED" && new Date(meetup.rsvpDeadline).getTime() > now;
}
