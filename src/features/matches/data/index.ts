import { isApiEnabled } from "@/shared/api";
import type { MatchesRepository } from "./repository";
import { mockMatchesRepository } from "./mock-repository";
import { apiMatchesRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const matchesRepository: MatchesRepository = isApiEnabled() ? apiMatchesRepository : mockMatchesRepository;
