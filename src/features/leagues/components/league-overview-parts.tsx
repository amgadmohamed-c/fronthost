"use client";

import { ArrowRight, CalendarClock, Clock, MapPin, Trophy } from "lucide-react";
import Link from "next/link";
import { formatKickoff, timeUntil } from "@/shared/lib/format";
import { Avatar, buttonStyles, Card, ErrorState, LoadingRegion, Skeleton, TeamCrest } from "@/shared/ui";
import type { Gameweek, League, Match } from "../domain/types";
import { useLeague } from "../hooks/use-leagues";
import { GameweekStatusBadge } from "./gameweek-status";

const roleLabel = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" } as const;

/** Page title: league name, season, members. Quiet, no badges competing with the hero row. */
export function LeagueHeader({ leagueId }: { leagueId: string }) {
  const { data: league, isPending, isError, error, refetch } = useLeague(leagueId);
  if (isPending)
    return (
      <LoadingRegion label="Loading league" className="mb-6 flex items-center gap-3">
        <Skeleton className="size-11 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-7 w-56 max-w-full" />
        </div>
      </LoadingRegion>
    );
  if (isError) return <ErrorState className="mb-6" title="League unavailable" message={error.message} onRetry={() => refetch()} />;

  return (
    <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 animate-rise items-center gap-3.5">
        <TeamCrest code={league.code} color={league.color} className="size-11" />
        <div className="min-w-0">
          <h1 className="truncate text-[1.625rem] font-bold tracking-[-0.03em] sm:text-[2rem]">{league.name}</h1>
          <p className="text-sm text-muted">
            {league.season} · {roleLabel[league.role]}
          </p>
        </div>
      </div>
      <MemberStack league={league} />
    </header>
  );
}

function MemberStack({ league }: { league: League }) {
  const shown = league.members.slice(0, 5);
  return (
    <div className="flex items-center gap-3">
      <ul className="flex -space-x-1.5" aria-label={`${league.memberCount} members`}>
        {shown.map((m) => (
          <li key={m.id} className="rounded-full ring-2 ring-bg" title={m.name}>
            <Avatar initials={m.initials} highlight={m.id === league.me.id} />
          </li>
        ))}
      </ul>
      <span className="text-sm text-muted tabular-nums">{league.memberCount} managers</span>
    </div>
  );
}

const gwCopy: Record<Gameweek["status"], { title: string; cta: string }> = {
  OPEN: { title: "Transfers are open. Lock in your five and captain.", cta: "Manage team" },
  LOCKED: { title: "Squads are frozen. Points land after full time.", cta: "View my team" },
  UPCOMING: { title: "The window opens soon. Scout the market now.", cta: "Browse market" },
  FINALIZED: { title: "Points are final. See where you landed.", cta: "See the table" },
};

/** Part 1 of the overview: current gameweek, deadline, one CTA. */
export function GameweekCard({ leagueId }: { leagueId: string }) {
  const { data: league, isPending, isError, refetch } = useLeague(leagueId);
  if (isPending)
    return (
      <Card>
        <LoadingRegion label="Loading gameweek" className="flex flex-wrap items-center gap-6">
          <Skeleton className="h-14 w-32" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="ml-auto h-11 w-40" />
        </LoadingRegion>
      </Card>
    );
  if (isError) return <ErrorState title="Gameweek unavailable" onRetry={() => refetch()} />;

  const gw = league.currentGameweek;
  const copy = gwCopy[gw.status];
  const href =
    gw.status === "FINALIZED" ? `/leagues/${leagueId}/leaderboard` : gw.status === "UPCOMING" ? `/leagues/${leagueId}/market` : `/leagues/${leagueId}/team`;
  const progress = Math.round((gw.number / league.totalGameweeks) * 100);

  return (
    <section className="panel relative p-5 sm:p-6" aria-labelledby="gw-title">
      <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-8">
        <div className="flex items-center gap-4">
          <p className="font-display text-[3.5rem] leading-[0.9] font-bold tracking-[-0.05em] tabular-nums">
            <span className="sr-only">Gameweek </span>
            <span aria-hidden className="mr-1 align-top text-[0.32em] tracking-normal text-muted">GW</span>
            {gw.number}
          </p>
          <GameweekStatusBadge status={gw.status} />
        </div>
        <div className="min-w-0 md:border-l md:border-line md:pl-8">
          {gw.status === "OPEN" ? (
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <Clock aria-hidden className="size-4 text-amber" /> Deadline in{" "}
              <strong className="font-display text-base font-semibold text-fg tabular-nums">{timeUntil(gw.deadline)}</strong>
              <span className="hidden text-subtle sm:inline">· {formatKickoff(gw.deadline)}</span>
            </p>
          ) : (
            <p className="text-sm text-muted">Gameweek {gw.number} of {league.totalGameweeks}</p>
          )}
          <h2 id="gw-title" className="mt-1 font-sans text-base font-medium tracking-normal text-fg">{copy.title}</h2>
          <div
            className="mt-3 h-1 max-w-72 overflow-hidden rounded-full bg-surface-hover"
            role="progressbar"
            aria-label={`Season progress, gameweek ${gw.number} of ${league.totalGameweeks}`}
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full origin-left animate-[grow-x_900ms_var(--ease-out-expo)_both] rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <Link href={href} className={buttonStyles({ size: "lg", className: "w-full md:w-auto" })}>
          {copy.cta} <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </section>
  );
}

function matchLine(m: Match) {
  const score = m.status === "FINISHED" && m.score ? `${m.score[0]}–${m.score[1]}` : "vs";
  return { score, label: `${m.home.name} ${score} ${m.away.name}` };
}

/** Part 3 of the overview: one small list of what is coming (and what just happened). */
export function MatchCard({ leagueId }: { leagueId: string }) {
  const { data: league, isPending, isError, refetch } = useLeague(leagueId);
  if (isPending)
    return (
      <Card>
        <LoadingRegion label="Loading fixtures" className="space-y-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </LoadingRegion>
      </Card>
    );
  if (isError) return <ErrorState title="Fixtures unavailable" onRetry={() => refetch()} />;

  const gw = league.currentGameweek;
  const items: { key: string; icon: React.ReactNode; title: React.ReactNode; meta: string; tag: string }[] = [];
  if (league.nextMatch) {
    const m = league.nextMatch;
    items.push({
      key: m.id,
      icon: <Crests match={m} />,
      title: matchLine(m).label,
      meta: `${formatKickoff(m.kickoff)} · ${m.venue}`,
      tag: "Match",
    });
  }
  if (gw.status === "OPEN" || gw.status === "UPCOMING") {
    items.push({
      key: gw.id,
      icon: <Dot><CalendarClock aria-hidden className="size-4" /></Dot>,
      title: `GW${gw.number} deadline`,
      meta: formatKickoff(gw.deadline),
      tag: "Deadline",
    });
  }
  if (league.lastResult) {
    const m = league.lastResult;
    items.push({ key: m.id, icon: <Crests match={m} />, title: matchLine(m).label, meta: m.venue, tag: "Result" });
  }

  return (
    <Card aria-labelledby="next-title">
      <h2 id="next-title" className="mb-2 text-lg font-semibold">Next up</h2>
      {items.length === 0 ? (
        <p className="py-4 text-sm text-muted">Fixtures appear here once your admin schedules them.</p>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((it) => (
            <li key={it.key} className="flex items-center gap-3 py-3">
              {it.icon}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold tabular-nums">{it.title}</p>
                <p className="flex items-center gap-1 truncate text-[0.8125rem] text-muted">
                  {it.tag === "Match" ? <MapPin aria-hidden className="size-3.5 shrink-0" /> : it.tag === "Result" ? <Trophy aria-hidden className="size-3.5 shrink-0" /> : null}
                  <span className="truncate">{it.meta}</span>
                </p>
              </div>
              <span className="hidden shrink-0 text-[0.75rem] font-medium text-subtle sm:block">{it.tag}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Crests({ match }: { match: Match }) {
  return (
    <span aria-hidden className="flex shrink-0 -space-x-2">
      <TeamCrest code={match.home.code} color={match.home.color} className="size-8" />
      <TeamCrest code={match.away.code} color={match.away.color} className="size-8" />
    </span>
  );
}

function Dot({ children }: { children: React.ReactNode }) {
  return <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-hover text-muted">{children}</span>;
}
