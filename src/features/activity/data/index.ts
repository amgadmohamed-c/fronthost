import { isApiEnabled } from "@/shared/api";
import type { ActivityRepository } from "./repository";
import { mockActivityRepository } from "./mock-repository";
import { apiActivityRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const activityRepository: ActivityRepository = isApiEnabled() ? apiActivityRepository : mockActivityRepository;
