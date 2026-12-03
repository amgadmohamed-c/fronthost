"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ShellFallback } from "@/features/app-shell";
import { isApiEnabled } from "@/shared/api";
import { useSession, useSessionHydrated } from "@/shared/api/session-hooks";

/**
 * Route guard for the league screens. Mock mode (no `NEXT_PUBLIC_API_BASE_URL`) skips it
 * entirely, so the fixture build behaves exactly as before.
 *
 * Flow: wait for the localStorage hydration pass -> no session = replace("/login"),
 * including when a refresh fails mid-session (`apiFetch` clears the store on 401).
 */
export function RequireSession({ children }: { children: ReactNode }) {
  const enabled = isApiEnabled();
  const hydrated = useSessionHydrated();
  const session = useSession();
  const router = useRouter();

  useEffect(() => {
    if (enabled && hydrated && !session) router.replace("/login");
  }, [enabled, hydrated, session, router]);

  if (!enabled) return <>{children}</>;
  if (!hydrated) return <ShellFallback />;
  if (!session) return null; // redirecting
  return <>{children}</>;
}
