/** Settings: the caller's profile, password and league invite code. */

export interface Profile {
  id: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  /** unique handle; null until the user claims one */
  username: string | null;
  bio: string | null;
}

export interface UpdateProfileInput {
  displayName: string;
  username?: string | null;
  bio?: string | null;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}
