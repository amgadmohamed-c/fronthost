import type { ChangePasswordInput, Profile, UpdateProfileInput } from "../domain/types";

export interface SettingsRepository {
  getProfile(): Promise<Profile>;
  updateProfile(input: UpdateProfileInput): Promise<void>;
  /** changes the password; every other device is signed out */
  changePassword(input: ChangePasswordInput): Promise<void>;
  /** returns the freshly generated invite code */
  rotateInviteCode(leagueId: string): Promise<string>;
}
