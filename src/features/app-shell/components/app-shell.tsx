"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { GameweekStatusBadge, LeagueSwitcher, useLeague } from "@/features/leagues";
import { Avatar, buttonStyles, HoomiesCrest } from "@/shared/ui";
import { dialItems, hrefFor } from "../domain/nav";
import { RotaryNav } from "./rotary-nav";

const DESKTOP = "(min-width: 1024px)";
const subscribe = (cb: () => void) => {
  const mql = window.matchMedia(DESKTOP);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
};
/** null on the server / first paint: neither dial runs physics until we know which one is visible. */
const useIsDesktop = () => useSyncExternalStore<boolean | null>(subscribe, () => window.matchMedia(DESKTOP).matches, () => null);

function useActiveSegment(leagueId: string) {
  const pathname = usePathname();
  const rest = pathname.replace(`/leagues/${leagueId}`, "").replace(/^\//, "");
  return rest.split("/")[0] ?? "";
}

/**
 * League shell: a rotary dial instead of a sidebar. Desktop: half-wheel on the left edge.
 * Mobile: a thumb dome at the bottom. Header keeps league switcher, team CTA, notifications, account.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { leagueId } = useParams<{ leagueId: string }>();
  const active = useActiveSegment(leagueId);
  const { data: league } = useLeague(leagueId);
  const isDesktop = useIsDesktop();
  const isAdmin = league?.role === "ADMIN" || league?.role === "OWNER";
  const items = dialItems(isAdmin);
  const activeIndex = items.findIndex((i) => i.segment === active);
  const dial = { leagueId, items, activeIndex };

  return (
    <div className="min-h-dvh lg:pl-[288px]">
      <a href="#main" className={buttonStyles({ className: "fixed top-3 left-3 z-[60] -translate-y-24 focus:translate-y-0" })}>
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[288px] overflow-hidden border-r border-line bg-bg lg:block">
        <Link href="/" className="relative z-10 m-5 inline-flex items-center gap-2.5 rounded-full">
          <HoomiesCrest className="size-8" />
          <span className="font-display text-lg font-bold tracking-[-0.02em]">Hoomies</span>
        </Link>
        <RotaryNav key={`side-${items.length}`} orientation="side" live={isDesktop === true} className="absolute inset-0" {...dial} />
        <p className="absolute bottom-5 left-5 z-10 text-[0.75rem] text-subtle">Drag, scroll or use the arrow keys</p>
      </aside>
      <div className="flex min-w-0 flex-col">
        <TopBar leagueId={leagueId} active={active} />
        <main id="main" className="w-full max-w-[1200px] flex-1 px-4 pt-6 pb-40 sm:px-6 lg:px-10 lg:pt-8 lg:pb-16">
          {children}
        </main>
      </div>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-[calc(104px+env(safe-area-inset-bottom))] overflow-hidden lg:hidden">
        <RotaryNav
          key={`bottom-${items.length}`}
          orientation="bottom"
          live={isDesktop === false}
          className="pointer-events-none absolute inset-0 [&>div]:pointer-events-auto"
          {...dial}
        />
      </div>
    </div>
  );
}

function TopBar({ leagueId, active }: { leagueId: string; active: string }) {
  const { data: league } = useLeague(leagueId);
  const unread = league?.unreadNotifications ?? 0;
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-line bg-bg/90 px-3 backdrop-blur-md sm:px-6 lg:h-16 lg:px-10">
      <div className="min-w-0 flex-1 lg:hidden">
        <LeagueSwitcher leagueId={leagueId} compact />
      </div>
      <div className="hidden min-w-0 flex-1 items-center gap-3 lg:flex">
        <div className="w-64">
          <LeagueSwitcher leagueId={leagueId} />
        </div>
        {league && <GameweekStatusBadge status={league.currentGameweek.status} number={league.currentGameweek.number} />}
      </div>
      {active !== "team" && (
        <span className="hidden sm:block">
          <Link href={hrefFor(leagueId, "team")} className={buttonStyles({ size: "sm" })}>
            Manage team
          </Link>
        </span>
      )}
      <Link
        href={hrefFor(leagueId, "activity")}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className="relative flex size-11 items-center justify-center rounded-full text-muted hover:bg-surface-hover hover:text-fg"
      >
        <Bell aria-hidden className="size-5" />
        {unread > 0 && (
          <span aria-hidden className="absolute top-1.5 right-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] leading-[18px] font-bold text-primary-ink tabular-nums ring-2 ring-bg">
            {unread}
          </span>
        )}
      </Link>
      <Link href={hrefFor(leagueId, "settings")} aria-label={`Account: ${league?.me.name ?? "you"}`} className="rounded-full">
        <Avatar initials={league?.me.initials ?? "··"} className="size-8" />
      </Link>
    </header>
  );
}
