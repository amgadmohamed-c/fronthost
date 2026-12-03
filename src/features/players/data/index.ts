import { isApiEnabled } from "@/shared/api";
import type { PlayersRepository } from "./repository";
import { mockPlayersRepository } from "./mock-repository";
import { apiPlayersRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const playersRepository: PlayersRepository = isApiEnabled() ? apiPlayersRepository : mockPlayersRepository;
