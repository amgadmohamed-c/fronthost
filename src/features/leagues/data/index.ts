import { isApiEnabled } from "@/shared/api";
import type { LeaguesRepository } from "./repository";
import { mockLeaguesRepository } from "./mock-repository";
import { apiLeaguesRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const leaguesRepository: LeaguesRepository = isApiEnabled() ? apiLeaguesRepository : mockLeaguesRepository;
