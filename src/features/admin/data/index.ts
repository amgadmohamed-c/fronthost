import { isApiEnabled } from "@/shared/api";
import type { AdminRepository } from "./repository";
import { mockAdminRepository } from "./mock-repository";
import { apiAdminRepository } from "./api-repository";

/** Binding: the base URL flips the whole console to the real backend. Nothing else changes. */
export const adminRepository: AdminRepository = isApiEnabled() ? apiAdminRepository : mockAdminRepository;
