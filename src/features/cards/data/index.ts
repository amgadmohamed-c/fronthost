import { isApiEnabled } from "@/shared/api";
import type { CardsRepository } from "./repository";
import { mockCardsRepository } from "./mock-repository";
import { apiCardsRepository } from "./api-repository";

/** Binding: the base URL flips this to the real backend. Nothing else changes. */
export const cardsRepository: CardsRepository = isApiEnabled() ? apiCardsRepository : mockCardsRepository;
