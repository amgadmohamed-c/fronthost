import { ApiError, apiFetch, type Dto } from "@/shared/api";
import type { Meetup, MeetupResponses, RsvpStatus } from "../domain/types";
import type { MeetupsRepository } from "./repository";

type ReservationDto = Dto<"ReservationResponseDto">;
type ResponsesDto = Dto<"ReservationResponsesResponseDto">;

/** Server messages are written for the UI: surface them, only fall back when they're missing. */
function friendly(err: unknown, fallback: string): Error {
  if (err instanceof ApiError) return err.status === 0 ? err : new Error(err.message || fallback);
  return new Error(fallback);
}

const toMeetup = (dto: ReservationDto): Meetup => ({
  id: dto.id,
  title: dto.title,
  location: dto.location,
  startsAt: dto.startsAt,
  timezone: dto.timezone,
  rsvpDeadline: dto.rsvpDeadline,
  instructions: dto.instructions ?? null,
  status: dto.status,
});

export const apiMeetupsRepository: MeetupsRepository = {
  async listMeetups(leagueId: string): Promise<Meetup[]> {
    const dtos = await apiFetch<ReservationDto[]>(`/api/v1/leagues/${leagueId}/reservations`);
    return dtos.map(toMeetup);
  },

  async getResponses(leagueId: string, meetupId: string): Promise<MeetupResponses> {
    const dto = await apiFetch<ResponsesDto>(`/api/v1/leagues/${leagueId}/reservations/${meetupId}/responses`);
    return {
      counts: dto.counts,
      mine: dto.mine ?? null,
      responses: (dto.responses ?? []).map((r) => ({ playerId: r.playerId, name: r.name ?? null, status: r.status, updatedAt: r.updatedAt })),
    };
  },

  async setRsvp(leagueId: string, meetupId: string, status: RsvpStatus): Promise<void> {
    try {
      // `status` is an untyped object in the spec (Nest DTO quirk): send the documented enum value.
      const body = { status } as unknown as Dto<"RsvpDto">;
      await apiFetch<Dto<"RsvpResponseDto">>(`/api/v1/leagues/${leagueId}/reservations/${meetupId}/rsvp`, { method: "PUT", body });
    } catch (err) {
      throw friendly(err, "Your RSVP didn't save. Try again.");
    }
  },
};
