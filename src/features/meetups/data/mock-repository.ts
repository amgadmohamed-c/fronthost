import { MockError, mockCall } from "@/shared/lib/mock";
import { rsvpOpen, type Meetup, type MeetupResponses, type RsvpStatus } from "../domain/types";
import type { MeetupsRepository } from "./repository";
import { meetupFixtures, responsesFixtures } from "./fixtures";

/** The mock keeps RSVPs in memory for the session so the controls feel live. */
const store: Record<string, MeetupResponses> = structuredClone(responsesFixtures);

export const mockMeetupsRepository: MeetupsRepository = {
  listMeetups: (leagueId) =>
    mockCall<Meetup[]>(() => {
      void leagueId;
      return [...meetupFixtures].sort((a, b) => b.startsAt.localeCompare(a.startsAt));
    }, { empty: () => [] }),

  getResponses: (leagueId, meetupId) =>
    mockCall<MeetupResponses>(() => {
      void leagueId;
      const responses = store[meetupId];
      if (!responses) throw new MockError("We couldn't find that meetup.");
      return responses;
    }),

  setRsvp: (leagueId, meetupId, status: RsvpStatus) =>
    mockCall<void>(() => {
      void leagueId;
      const meetup = meetupFixtures.find((m) => m.id === meetupId);
      if (!meetup) throw new MockError("We couldn't find that meetup.");
      if (!rsvpOpen(meetup)) throw new MockError("RSVPs are closed for this meetup.");

      const responses = store[meetupId]!;
      const previous = responses.mine;
      if (previous !== status) {
        if (previous) responses.counts[previous] = Math.max(0, responses.counts[previous] - 1);
        responses.counts[status] += 1;
        responses.mine = status;
      }
      const item = responses.responses.find((r) => r.playerId === "omar");
      if (item) {
        item.status = status;
        item.updatedAt = new Date().toISOString();
      }
    }),
};
