import { ApiError, apiFetch, clearSession, readSession, startSession, type Dto, type SessionUser } from "@/shared/api";
import type { AuthRepository, LoginInput, RegisterInput } from "./repository";

/** Login/register failures come back as 401/400 with a spec message — surface it verbatim. */
function friendly(err: unknown, fallback: string): Error {
  if (err instanceof ApiError) {
    if (err.status === 0) return err;
    if (err.status === 401) return new Error("That email and password don't match.");
    return new Error(err.message || fallback);
  }
  return new Error(fallback);
}

export const apiAuthRepository: AuthRepository = {
  async login(input: LoginInput): Promise<SessionUser> {
    try {
      const session = await apiFetch<Dto<"AuthSessionResponseDto">>("/api/v1/auth/login", {
        method: "POST",
        body: input,
        auth: false,
      });
      return startSession(session).user;
    } catch (err) {
      throw friendly(err, "We couldn't log you in. Try again.");
    }
  },

  async register(input: RegisterInput): Promise<SessionUser> {
    try {
      const session = await apiFetch<Dto<"AuthSessionResponseDto">>("/api/v1/auth/register", {
        method: "POST",
        body: { email: input.email, password: input.password, displayName: input.displayName },
        auth: false,
      });
      const user = startSession(session).user;
      // The spec has no invite code on register: join afterwards, best-effort.
      if (input.inviteCode) {
        await apiFetch(`/api/v1/leagues/join`, { method: "POST", body: { inviteCode: input.inviteCode } }).catch(() => undefined);
      }
      return user;
    } catch (err) {
      throw friendly(err, "We couldn't create that account. Try another email.");
    }
  },

  async logout(): Promise<void> {
    const session = readSession();
    try {
      if (session?.refreshToken) {
        await apiFetch("/api/v1/auth/logout", { method: "POST", body: { refreshToken: session.refreshToken } });
      }
    } catch {
      /* the local session is cleared either way */
    } finally {
      clearSession();
    }
  },

  async forgotPassword(email: string): Promise<void> {
    try {
      await apiFetch("/api/v1/auth/forgot-password", { method: "POST", body: { email }, auth: false });
    } catch (err) {
      throw friendly(err, "We couldn't send that reset email. Try again.");
    }
  },

  async resetPassword(token: string, newPassword: string): Promise<void> {
    try {
      await apiFetch("/api/v1/auth/reset-password", { method: "POST", body: { token, newPassword }, auth: false });
    } catch (err) {
      throw friendly(err, "That reset link is invalid or has expired. Request a new one.");
    }
  },

  async verifyEmail(token: string): Promise<void> {
    try {
      await apiFetch("/api/v1/auth/verify-email", { method: "POST", body: { token }, auth: false });
    } catch (err) {
      throw friendly(err, "That verification link is invalid or has expired.");
    }
  },

  async resendVerification(): Promise<void> {
    try {
      await apiFetch("/api/v1/auth/resend-verification", { method: "POST" });
    } catch (err) {
      throw friendly(err, "We couldn't resend the email. Try again.");
    }
  },
};
