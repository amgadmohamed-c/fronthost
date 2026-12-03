import { isApiEnabled } from "@/shared/api";
import type { MeetupsRepository } from "./repository";
import { mockMeetupsRepository } from "./mock-repository";
import { apiMeetupsRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const meetupsRepository: MeetupsRepository = isApiEnabled() ? apiMeetupsRepository : mockMeetupsRepository;
