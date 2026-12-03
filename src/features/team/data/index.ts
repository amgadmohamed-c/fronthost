import { isApiEnabled } from "@/shared/api";
import type { TeamRepository } from "./repository";
import { mockTeamRepository } from "./mock-repository";
import { apiTeamRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const teamRepository: TeamRepository = isApiEnabled() ? apiTeamRepository : mockTeamRepository;
