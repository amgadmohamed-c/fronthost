"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { settingsRepository } from "../data";
import type { ChangePasswordInput, UpdateProfileInput } from "../domain/types";

export const settingsKeys = { profile: ["settings", "profile"] as const };

export const useProfile = () => useQuery({ queryKey: settingsKeys.profile, queryFn: () => settingsRepository.getProfile() });

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => settingsRepository.updateProfile(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: settingsKeys.profile });
      toast.success("Profile saved");
    },
    onError: (err) => toast.error("Profile not saved", { description: err instanceof Error ? err.message : "Try again." }),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => settingsRepository.changePassword(input),
    onSuccess: () => toast.success("Password changed", { description: "Every other device has been signed out." }),
    onError: (err) => toast.error("Password not changed", { description: err instanceof Error ? err.message : "Try again." }),
  });
}

export function useRotateInviteCode(leagueId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => settingsRepository.rotateInviteCode(leagueId),
    onSuccess: () => {
      // The league query carries the current code for admins.
      void qc.invalidateQueries({ queryKey: ["leagues"] });
      toast.success("New invite code generated", { description: "The old code no longer works." });
    },
    onError: (err) => toast.error("Couldn't rotate the code", { description: err instanceof Error ? err.message : "Try again." }),
  });
}
