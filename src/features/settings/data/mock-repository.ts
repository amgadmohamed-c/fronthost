import { MockError, mockCall } from "@/shared/lib/mock";
import type { ChangePasswordInput, Profile, UpdateProfileInput } from "../domain/types";
import type { SettingsRepository } from "./repository";
import { profileFixture } from "./fixtures";

const store: Profile = structuredClone(profileFixture);

export const mockSettingsRepository: SettingsRepository = {
  getProfile: () => mockCall<Profile>(() => store),

  updateProfile: (input: UpdateProfileInput) =>
    mockCall<void>(() => {
      if (input.displayName.trim().length < 2) throw new MockError("Display names need at least 2 characters.");
      store.displayName = input.displayName.trim();
      store.username = input.username?.trim() || null;
      store.bio = input.bio?.trim() || null;
    }),

  changePassword: (input: ChangePasswordInput) =>
    mockCall<void>(() => {
      if (input.currentPassword.toLowerCase().includes("wrong")) throw new MockError("That current password doesn't match.");
      if (input.newPassword.length < 8) throw new MockError("New passwords need at least 8 characters.");
    }),

  rotateInviteCode: (leagueId: string) =>
    mockCall<string>(() => {
      void leagueId;
      const code = Math.random().toString(36).slice(2, 8).toUpperCase();
      return `HSL-${code}`;
    }),
};
