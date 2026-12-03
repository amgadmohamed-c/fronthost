import { isApiEnabled } from "@/shared/api";
import type { SettingsRepository } from "./repository";
import { mockSettingsRepository } from "./mock-repository";
import { apiSettingsRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const settingsRepository: SettingsRepository = isApiEnabled() ? apiSettingsRepository : mockSettingsRepository;
