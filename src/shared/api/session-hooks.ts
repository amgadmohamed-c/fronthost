"use client";

/**
 * React bindings for the session store, kept in their own module so `session.ts` (and the
 * `@/shared/api` barrel) can be imported by Server Components — `useSyncExternalStore` cannot.
 */
import { useSyncExternalStore } from "react";
import { isSessionHydrated, readSession, subscribeSession, type Session } from "./session";

const serverSnapshot = (): Session | null => null;
const serverHydrated = (): boolean => false;

/** The stored session, or null (re-renders on login, logout, and other-tab writes). */
export function useSession(): Session | null {
  return useSyncExternalStore(subscribeSession, readSession, serverSnapshot);
}

/** False during SSR and the hydration pass — wait for it before redirecting on "no session". */
export function useSessionHydrated(): boolean {
  return useSyncExternalStore(subscribeSession, isSessionHydrated, serverHydrated);
}
