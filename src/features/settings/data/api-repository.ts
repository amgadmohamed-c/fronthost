import { ApiError, apiFetch, type Dto } from "@/shared/api";
import type { ChangePasswordInput, Profile, UpdateProfileInput } from "../domain/types";
import type { SettingsRepository } from "./repository";

/** Server messages are written for the UI: surface them, only fall back when they're missing. */
function friendly(err: unknown, fallback: string): Error {
  if (err instanceof ApiError) return err.status === 0 ? err : new Error(err.message || fallback);
  return new Error(fallback);
}

const toProfile = (dto: Dto<"MeResponseDto">): Profile => ({
  id: dto.id,
  email: dto.email,
  emailVerified: dto.emailVerified,
  displayName: dto.profile?.displayName ?? dto.email.split("@")[0]!,
  username: dto.profile?.username ?? null,
  bio: dto.profile?.bio ?? null,
});

export const apiSettingsRepository: SettingsRepository = {
  async getProfile(): Promise<Profile> {
    return toProfile(await apiFetch<Dto<"MeResponseDto">>("/api/v1/users/me"));
  },

  async updateProfile(input: UpdateProfileInput): Promise<void> {
    try {
      // `UpdateProfileDto` has no declared fields (Nest quirk): send the documented profile shape.
      const body = { displayName: input.displayName, username: input.username || undefined, bio: input.bio || undefined } as unknown as Dto<"UpdateProfileDto">;
      await apiFetch<Dto<"UserProfileResponseDto">>("/api/v1/users/me", { method: "PATCH", body });
    } catch (err) {
      throw friendly(err, "Your profile didn't save. Try again.");
    }
  },

  async changePassword(input: ChangePasswordInput): Promise<void> {
    try {
      await apiFetch("/api/v1/auth/change-password", { method: "POST", body: input });
    } catch (err) {
      throw friendly(err, "That password couldn't be changed. Check your current one.");
    }
  },

  async rotateInviteCode(leagueId: string): Promise<string> {
    try {
      const dto = await apiFetch<Dto<"InviteCodeResponseDto">>(`/api/v1/leagues/${leagueId}/invite-code/rotate`, { method: "POST" });
      return dto.inviteCode;
    } catch (err) {
      throw friendly(err, "We couldn't generate a new invite code. Try again.");
    }
  },
};
