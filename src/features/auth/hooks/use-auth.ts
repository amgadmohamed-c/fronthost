"use client";

import { useMutation } from "@tanstack/react-query";
import { authRepository } from "../data";
import type { LoginInput, RegisterInput } from "../data/repository";

export const authKeys = { session: ["auth", "session"] as const };

/** Login / register / logout as mutations so the forms keep their designed pending + keeper states. */
export function useLogin() {
  return useMutation({ mutationFn: (input: LoginInput) => authRepository.login(input) });
}

export function useRegister() {
  return useMutation({ mutationFn: (input: RegisterInput) => authRepository.register(input) });
}

export function useLogout() {
  return useMutation({ mutationFn: () => authRepository.logout() });
}

export function useForgotPassword() {
  return useMutation({ mutationFn: (email: string) => authRepository.forgotPassword(email) });
}

export function useResetPassword() {
  return useMutation({ mutationFn: (input: { token: string; newPassword: string }) => authRepository.resetPassword(input.token, input.newPassword) });
}

export function useVerifyEmail() {
  return useMutation({ mutationFn: (token: string) => authRepository.verifyEmail(token) });
}

export function useResendVerification() {
  return useMutation({ mutationFn: () => authRepository.resendVerification() });
}
