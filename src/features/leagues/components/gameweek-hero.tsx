"use client";

import { ArrowRight, CalendarClock, MapPin, Trophy } from "lucide-react";
import Link from "next/link";
import { cn } from "@/shared/lib/cn";
import { formatKickoff } from "@/shared/lib/format";
import { countdownParts, useNow } from "@/shared/lib/use-now";
import { Avatar, buttonStyles, ErrorState, LoadingRegion, Skeleton, TeamCrest } from "@/shared/ui";
import type { Gameweek, League, Match } from "../domain/types";
import { useLeague } from "../hooks/use-leagues";
import { GameweekStatusBadge } from "./gameweek-status";

const copy: Record<Gameweek["status"], { title: string; cta: string; to: string }> = {
  OPEN: { title: "Transfers are open. Lock in your five and the armband.", cta: "Manage team", to: "team" },
  LOCKED: { title: "Squads are frozen. Points land after full time.", cta: "View my team", to: "team" },
  UPCOMING: { title: "The window opens soon. Scout the market now.", cta: "Browse market", to: "market" },
  FINALIZED: { title: "Points are final. See where you landed.", cta: "See the table", to: "leaderboard" },
};

/** Overview hero: the gameweek as the moment. Giant GW numeral, live countdown, season track, one CTA. */
export function GameweekHero({ leagueId }: { leagueId: string }) {
  const { data: league, isPending, isError, error, refetch } = useLeague(leagueId);
  if (isPending)
    return (
      <LoadingRegion label="Loading gameweek" className="panel grid grid-cols-1 gap-6 p-5 sm:p-8 lg:grid-cols-[auto_minmax(0,1fr)]">
        <Skeleton className="h-28 w-48" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-16 w-full max-w-md" />
          <Skeleton className="h-3 w-full max-w-lg" />
        </div>
      </LoadingRegion>
    );
  if (isError) return <ErrorState title="League unavailable" message={error.message} onRetry={() => refetch()} />;

  const gw = league.currentGameweek;
  const c = copy[gw.status];
  return (
    <section aria-labelledby="gw-hero" className="panel relative overflow-hidden p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2.5 text-sm text-muted">
          <TeamCrest code={league.code} color={league.color} className="size-7 shrink-0" />
          <span className="truncate">
            <span className="font-semibold text-fg">{league.name}</span> · {league.season}
          </span>
        </p>
        <Members league={league} />
      </div>

      <div className="mt-6 grid grid-cols-1 items-end gap-6 lg:mt-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-12">
        <h1 id="gw-hero" className="flex animate-rise items-start gap-3 leading-none">
          <span className="sr-only">Gameweek {gw.number}, </span>
          <span aria-hidden className="mt-2 font-display text-lg font-bold tracking-normal text-muted sm:text-xl">GW</span>
          <span aria-hidden className="font-display text-[6.5rem] font-bold tracking-[-0.06em] tabular-nums sm:text-[8.5rem]">{gw.number}</span>
          <span className="mt-3">
            <GameweekStatusBadge status={gw.status} />
          </span>
        </h1>
        <div className="min-w-0 lg:pb-3">
          <p className="max-w-md text-lg font-medium text-pretty">{c.title}</p>
          {gw.status === "OPEN" || gw.status === "UPCOMING" ? <Countdown deadline={gw.deadline} /> : null}
        </div>
      </div>

      <div className="mt-8 flex flex-col gap-5 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <SeasonTrack current={gw.number} total={league.totalGameweeks} />
        <Link href={`/leagues/${leagueId}/${c.to}`} className={buttonStyles({ size: "lg", className: "w-full sm:w-auto" })}>
          {c.cta} <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </section>
  );
}

function Members({ league }: { league: League }) {
  return (
    <div className="flex items-center gap-2">
      <ul className="flex -space-x-1.5" aria-label={`${league.memberCount} managers`}>
        {league.members.slice(0, 5).map((m) => (
          <li key={m.id} className="rounded-full ring-2 ring-elevated" title={m.name}>
            <Avatar initials={m.initials} highlight={m.id === league.me.id} className="size-7 text-[0.625rem]" />
          </li>
        ))}
      </ul>
      <span className="text-[0.8125rem] text-muted tabular-nums">{league.memberCount}</span>
    </div>
  );
}

/** Live d/h/m/s tiles. Seconds pop on change (CSS; off under reduced motion). */
function Countdown({ deadline }: { deadline: string }) {
  const now = useNow();
  const parts = now === null ? null : countdownParts(new Date(deadline).getTime() - now);
  const tiles: [string, number | undefined][] = [
    ["days", parts?.d],
    ["hrs", parts?.h],
    ["min", parts?.m],
    ["sec", parts?.s],
  ];
  return (
    <div className="mt-4">
      <p className="flex items-center gap-1.5 text-[0.8125rem] text-muted">
        <CalendarClock aria-hidden className="size-4 text-amber" /> Deadline · {formatKickoff(deadline)}
      </p>
      <ol className="mt-2 flex gap-2" aria-label={parts ? `Deadline in ${parts.d} days ${parts.h} hours ${parts.m} minutes` : "Deadline countdown"}>
        {tiles.map(([label, v]) => (
          <li key={label} aria-hidden className="flex w-16 flex-col items-center rounded-control bg-surface-hover py-2 sm:w-[4.5rem]">
            <span key={label === "sec" ? v : undefined} className={cn("font-display text-2xl leading-none font-bold tabular-nums sm:text-3xl", label === "sec" && v !== undefined && "animate-pop")}>
              {v === undefined ? "--" : String(v).padStart(2, "0")}
            </span>
            <span className="mt-1 text-[0.6875rem] font-medium tracking-[0.06em] text-muted uppercase">{label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** One pip per gameweek: played (filled), current (wide, labelled), to come (hairline). */
function SeasonTrack({ current, total }: { current: number; total: number }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="text-[0.75rem] font-medium tracking-[0.06em] text-muted uppercase">
        Season · {current} of {total}
      </p>
      <ol className="mt-2 flex max-w-md items-center gap-1" role="img" aria-label={`Gameweek ${current} of ${total}`}>
        {Array.from({ length: total }, (_, i) => {
          const n = i + 1;
          return (
            <li
              key={n}
              className={cn(
                "h-2 flex-1 origin-left animate-[grow-x_600ms_var(--ease-out-expo)_both] rounded-full",
                n < current ? "bg-primary" : n === current ? "h-3 flex-[2.2] bg-primary ring-4 ring-accent-soft" : "bg-line",
              )}
              style={{ animationDelay: `${i * 35}ms` }}
            />
          );
        })}
      </ol>
    </div>
  );
}

function matchTitle(m: Match) {
  return m.status === "FINISHED" && m.score ? `${m.home.name} ${m.score[0]}–${m.score[1]} ${m.away.name}` : `${m.home.name} vs ${m.away.name}`;
}

/** Overview footer: what is next as three compact tickets (scrolls sideways on phones). */
export function NextUpStrip({ leagueId }: { leagueId: string }) {
  const { data: league, isPending, isError, refetch } = useLeague(leagueId);
  if (isPending)
    return (
      <LoadingRegion label="Loading fixtures" className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-24 rounded-panel" />
        ))}
      </LoadingRegion>
    );
  if (isError) return <ErrorState className="mt-4" title="Fixtures unavailable" onRetry={() => refetch()} />;

  const gw = league.currentGameweek;
  const tickets: { key: string; tag: string; icon: React.ReactNode; title: string; meta: string; MetaIcon?: typeof MapPin }[] = [];
  if (league.nextMatch)
    tickets.push({ key: "m", tag: "Next match", icon: <Crests match={league.nextMatch} />, title: matchTitle(league.nextMatch), meta: `${formatKickoff(league.nextMatch.kickoff)} · ${league.nextMatch.venue}`, MetaIcon: MapPin });
  if (gw.status === "OPEN" || gw.status === "UPCOMING")
    tickets.push({
      key: "d",
      tag: "Deadline",
      icon: (
        <span className="flex size-9 items-center justify-center rounded-full bg-surface-hover text-muted">
          <CalendarClock aria-hidden className="size-4" />
        </span>
      ),
      title: `GW${gw.number} squads lock`,
      meta: formatKickoff(gw.deadline),
    });
  if (league.lastResult) tickets.push({ key: "r", tag: "Last result", icon: <Crests match={league.lastResult} />, title: matchTitle(league.lastResult), meta: league.lastResult.venue, MetaIcon: Trophy });

  return (
    <section aria-labelledby="next-up" className="mt-6">
      <h2 id="next-up" className="mb-3 text-lg font-semibold">
        Next up
      </h2>
      {tickets.length === 0 ? (
        <p className="panel p-5 text-sm text-muted">Fixtures appear here once your admin schedules them.</p>
      ) : (
        <ul className="scrollbar-none -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
          {tickets.map((t, i) => (
            <li key={t.key} className="panel w-[78%] shrink-0 animate-rise snap-start p-4 stagger sm:w-auto" style={{ ["--i" as string]: i }}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.6875rem] font-semibold tracking-[0.08em] text-muted uppercase">{t.tag}</span>
                {t.icon}
              </div>
              <p className="mt-3 truncate text-sm font-semibold tabular-nums">{t.title}</p>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[0.8125rem] text-muted">
                {t.MetaIcon && <t.MetaIcon aria-hidden className="size-3.5 shrink-0" />}
                <span className="truncate">{t.meta}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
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
