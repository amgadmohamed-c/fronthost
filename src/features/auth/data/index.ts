import { isApiEnabled } from "@/shared/api";
import { apiAuthRepository } from "./api-repository";
import { mockAuthRepository } from "./mock-repository";
import type { AuthRepository } from "./repository";

/** Swap point: one line decides fixtures vs. the real API (no UI changes). */
export const authRepository: AuthRepository = isApiEnabled() ? apiAuthRepository : mockAuthRepository;
