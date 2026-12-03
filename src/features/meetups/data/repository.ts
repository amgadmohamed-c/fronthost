import type { Meetup, MeetupResponses, RsvpStatus } from "../domain/types";

export interface MeetupsRepository {
  /** league meetups, newest first */
  listMeetups(leagueId: string): Promise<Meetup[]>;
  /** RSVP counts, the caller's own answer and (for admins) the per-player list */
  getResponses(leagueId: string, meetupId: string): Promise<MeetupResponses>;
  /** record or change the caller's RSVP */
  setRsvp(leagueId: string, meetupId: string, status: RsvpStatus): Promise<void>;
}
