import { clearSession, type SessionUser } from "@/shared/api";
import type { AuthRepository, LoginInput, RegisterInput } from "./repository";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * UI-only auth: the keeper catches a good login and lets one in when the email contains "fail"
 * (that drives the mascot's fail state on /login). No tokens are stored — mock mode has no
 * route guard (`isApiEnabled()` is false), so the league screens stay reachable as before.
 */
function fakeUser(email: string): SessionUser {
  return { id: "mock-user", email, emailVerified: true };
}

export const mockAuthRepository: AuthRepository = {
  async login(input: LoginInput) {
    await wait(550);
    if (input.email.toLowerCase().includes("fail")) throw new Error("That one went wide. Check your email and password.");
    return fakeUser(input.email);
  },
  async register(input: RegisterInput) {
    await wait(550);
    if (input.email.toLowerCase().includes("fail")) throw new Error("We couldn't create that account. Try another email.");
    return fakeUser(input.email);
  },
  async logout() {
    await wait(200);
    clearSession();
  },
  async forgotPassword(input: string) {
    await wait(450);
    if (!input.includes("@")) throw new Error("Enter a valid email address.");
  },
  async resetPassword(_token: string, newPassword: string) {
    await wait(450);
    if (newPassword.length < 8) throw new Error("Your password doesn't meet the rules yet.");
  },
  async verifyEmail(token: string) {
    await wait(350);
    if (token === "expired") throw new Error("That verification link is invalid or has expired.");
  },
  async resendVerification() {
    await wait(350);
  },
};
