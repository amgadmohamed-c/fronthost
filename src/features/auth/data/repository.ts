import type { SessionUser } from "@/shared/api";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
  /** optional invite code from the register form; joined after the account exists */
  inviteCode?: string;
}

/**
 * Auth is the one feature without a mock-only contract: both implementations start a session
 * (real tokens vs. the fixture session) so the forms share a single code path.
 */
export interface AuthRepository {
  login(input: LoginInput): Promise<SessionUser>;
  register(input: RegisterInput): Promise<SessionUser>;
  logout(): Promise<void>;
  forgotPassword(email: string): Promise<void>;
  resetPassword(token: string, newPassword: string): Promise<void>;
  verifyEmail(token: string): Promise<void>;
  resendVerification(): Promise<void>;
}
