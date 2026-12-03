"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { meetupsRepository } from "../data";
import { RSVP_LABEL, type RsvpStatus } from "../domain/types";

export const meetupKeys = {
  all: (leagueId: string) => ["meetups", leagueId] as const,
  list: (leagueId: string) => ["meetups", leagueId, "list"] as const,
  responses: (leagueId: string, meetupId: string) => ["meetups", leagueId, "responses", meetupId] as const,
};

export const useMeetups = (leagueId: string) =>
  useQuery({ queryKey: meetupKeys.list(leagueId), queryFn: () => meetupsRepository.listMeetups(leagueId) });

export const useMeetupResponses = (leagueId: string, meetupId: string) =>
  useQuery({ queryKey: meetupKeys.responses(leagueId, meetupId), queryFn: () => meetupsRepository.getResponses(leagueId, meetupId) });

export function useSetRsvp(leagueId: string, meetupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (status: RsvpStatus) => meetupsRepository.setRsvp(leagueId, meetupId, status),
    onSuccess: (_res, status) => {
      void qc.invalidateQueries({ queryKey: meetupKeys.responses(leagueId, meetupId) });
      toast.success(RSVP_LABEL[status], { description: "Your answer is saved. You can change it until the deadline." });
    },
    onError: (err) => toast.error("RSVP not saved", { description: err instanceof Error ? err.message : "Try again." }),
  });
}
