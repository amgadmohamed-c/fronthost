import type { Meetup, MeetupResponses } from "../domain/types";

const hours = (n: number) => new Date(Date.now() + n * 3_600_000).toISOString();

export const meetupFixtures: Meetup[] = [
  {
    id: "res1",
    title: "Sunday kickabout",
    location: "El Regala pitch",
    startsAt: hours(24 * 2),
    timezone: "Africa/Cairo",
    rsvpDeadline: hours(24),
    instructions: "Bring both shirts — bibs are on me. Meet at the gate 15 minutes early.",
    status: "PUBLISHED",
  },
  {
    id: "res2",
    title: "Midweek five-a-side",
    location: "Maadi sports hall",
    startsAt: hours(24 * 4),
    timezone: "Africa/Cairo",
    rsvpDeadline: hours(24 * 3),
    instructions: null,
    status: "PUBLISHED",
  },
  {
    id: "res3",
    title: "Season opener BBQ",
    location: "Nile garden",
    startsAt: hours(-24 * 3),
    timezone: "Africa/Cairo",
    rsvpDeadline: hours(-24 * 4),
    instructions: "Family welcome. Bring a chair.",
    status: "CLOSED",
  },
  {
    id: "res4",
    title: "Cup night",
    location: "El Regala pitch",
    startsAt: hours(24 * 6),
    timezone: "Africa/Cairo",
    rsvpDeadline: hours(24 * 5),
    instructions: null,
    status: "CANCELLED",
  },
];

export const responsesFixtures: Record<string, MeetupResponses> = {
  res1: {
    counts: { IN: 4, NOT_SURE: 1, OUT: 1 },
    mine: "IN",
    responses: [
      { playerId: "omar", name: "Omar", status: "IN", updatedAt: hours(-6) },
      { playerId: "amgad", name: "Amgad", status: "IN", updatedAt: hours(-5) },
      { playerId: "belal", name: "Belal", status: "IN", updatedAt: hours(-4) },
      { playerId: "bahr", name: "Bahr", status: "IN", updatedAt: hours(-3) },
      { playerId: "mando", name: "Mando", status: "NOT_SURE", updatedAt: hours(-2) },
      { playerId: "3bassy", name: "3bassy", status: "OUT", updatedAt: hours(-1) },
    ],
  },
  res2: {
    counts: { IN: 2, NOT_SURE: 2, OUT: 0 },
    mine: null,
    responses: [],
  },
  res3: {
    counts: { IN: 5, NOT_SURE: 0, OUT: 1 },
    mine: "IN",
    responses: [],
  },
  res4: {
    counts: { IN: 0, NOT_SURE: 0, OUT: 0 },
    mine: null,
    responses: [],
  },
};
