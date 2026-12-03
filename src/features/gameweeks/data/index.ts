import { isApiEnabled } from "@/shared/api";
import type { GameweeksRepository } from "./repository";
import { mockGameweeksRepository } from "./mock-repository";
import { apiGameweeksRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const gameweeksRepository: GameweeksRepository = isApiEnabled() ? apiGameweeksRepository : mockGameweeksRepository;
