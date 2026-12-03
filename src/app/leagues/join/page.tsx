import type { Metadata } from "next";
import Link from "next/link";
import { RequireSession } from "@/features/auth";
import { LeagueOnboarding } from "@/features/leagues";
import { buttonStyles } from "@/shared/ui";

export const metadata: Metadata = { title: "Create or join a league" };

/** Standalone onboarding screen (no league id exists yet, so no AppShell): create or join. */
export default function JoinLeaguePage() {
  return (
    <RequireSession>
      <main className="mx-auto w-full max-w-3xl px-6 py-12 sm:py-16">
        <p className="text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">Leagues</p>
        <h1 className="mt-2 text-[1.75rem] font-bold tracking-[-0.03em] sm:text-[2.25rem]">Create or join a league</h1>
        <p className="mt-2 max-w-[60ch] text-muted">Every league is its own season: separate squad, table and invite code.</p>
        <LeagueOnboarding className="mt-8" />
        <div className="mt-8">
          <Link href="/leagues" className={buttonStyles({ variant: "secondary", size: "sm" })}>
            Back to my leagues
          </Link>
        </div>
      </main>
    </RequireSession>
  );
}
