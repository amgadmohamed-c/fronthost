import { isApiEnabled } from "@/shared/api";
import type { PlayersDirectoryRepository } from "./repository";
import { mockPlayersDirectoryRepository } from "./mock-repository";
import { apiPlayersDirectoryRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const playersDirectoryRepository: PlayersDirectoryRepository = isApiEnabled()
  ? apiPlayersDirectoryRepository
  : mockPlayersDirectoryRepository;
