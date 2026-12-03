import { isApiEnabled } from "@/shared/api";
import type { LeaderboardRepository } from "./repository";
import { mockLeaderboardRepository } from "./mock-repository";
import { apiLeaderboardRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const leaderboardRepository: LeaderboardRepository = isApiEnabled() ? apiLeaderboardRepository : mockLeaderboardRepository;
