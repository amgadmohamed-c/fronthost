"use client";

import { Inbox } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { EmptyState, ErrorState, LoadingRegion, Skeleton } from "@/shared/ui";
import { useLeagues } from "../hooks/use-leagues";
import { LeagueOnboarding } from "./league-onboarding";

/**
 * `/leagues` has no id once the fixtures are gone: land on the manager's first league.
 * Nobody in the list yet = the create-or-join panel (no more one-way link to /register).
 * Mock mode never renders this (the route server-redirects to `DEFAULT_LEAGUE_ID`).
 */
export function FirstLeague() {
  const router = useRouter();
  const { data, isPending, isError, error, refetch } = useLeagues();
  const first = data?.[0];

  useEffect(() => {
    if (first) router.replace(`/leagues/${first.id}`);
  }, [first, router]);

  if (isPending)
    return (
      <main className="mx-auto w-full max-w-xl px-6 py-16">
        <LoadingRegion label="Finding your leagues" className="space-y-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-40 w-full rounded-panel" />
        </LoadingRegion>
      </main>
    );

  if (isError)
    return (
      <main className="mx-auto w-full max-w-xl px-6 py-16">
        <ErrorState
          title="We couldn't load your leagues"
          message={error instanceof Error && error.message ? error.message : undefined}
          onRetry={() => refetch()}
        />
      </main>
    );

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <EmptyState
        icon={<Inbox />}
        title="You're not in a league yet"
        body="Paste an invite code to join a friend's league, or start your own — you'll get a code to bring your crew in."
      />
      <LeagueOnboarding className="mt-6" />
    </main>
  );
}
