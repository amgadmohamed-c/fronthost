import { Suspense } from "react";
import { RequireSession } from "@/features/auth";
import { AppShell, ShellFallback } from "@/features/app-shell";

// Params are runtime data (no generateStaticParams in mock mode), so the shell streams behind Suspense.
// RequireSession is a no-op without a configured API, so the fixture build behaves exactly as before.
export default function LeagueLayout({ children }: LayoutProps<"/leagues/[leagueId]">) {
  return (
    <RequireSession>
      <Suspense fallback={<ShellFallback />}>
        <AppShell>{children}</AppShell>
      </Suspense>
    </RequireSession>
  );
}
