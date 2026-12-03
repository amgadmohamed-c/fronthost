"use client";

import { CalendarDays, ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/shared/lib/cn";
import { formatKickoff, timeUntil } from "@/shared/lib/format";
import { stagger } from "@/shared/motion";
import { EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton } from "@/shared/ui";
import { GameweekStatusBadge } from "@/features/leagues";
import type { Gameweek } from "../domain/types";
import { useGameweeks } from "../hooks/use-gameweeks";

export function GameweeksView({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useGameweeks(leagueId);

  const header = (
    <PageHeader
      eyebrow="Gameweeks"
      title="The season, one week at a time."
      description="Every gameweek from first whistle to final points. Open one to see how your five scored."
    />
  );

  if (isPending)
    return (
      <>
        {header}
        <LoadingRegion label="Loading gameweeks" className="space-y-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-panel" />
          ))}
        </LoadingRegion>
      </>
    );
  if (isError)
    return (
      <>
        {header}
        <ErrorState title="Gameweeks didn't load" message={error.message} onRetry={() => refetch()} />
      </>
    );
  if (data.length === 0)
    return (
      <>
        {header}
        <EmptyState className="py-16" icon={<CalendarDays />} title="No gameweeks yet" body="Your admin schedules the season. Check back once the first gameweek is created." />
      </>
    );

  return (
    <>
      {header}
      <ol className="relative space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[1.375rem] before:w-px before:bg-line">
        {data.map((gw, i) => (
          <li key={gw.id} className="animate-rise stagger" style={stagger(i)}>
            <GameweekRow leagueId={leagueId} gameweek={gw} />
          </li>
        ))}
      </ol>
    </>
  );
}

function GameweekRow({ leagueId, gameweek: gw }: { leagueId: string; gameweek: Gameweek }) {
  const live = gw.status === "OPEN";
  const scored = gw.status === "FINALIZED";

  return (
    <Link
      href={`/leagues/${leagueId}/gameweeks/${gw.id}`}
      className={cn(
        "panel group flex items-center gap-4 p-4 transition-colors duration-(--dur-quick) hover:border-line-strong sm:gap-5 sm:p-5",
        live && "border-primary bg-accent-soft/40",
      )}
    >
      <span
        className={cn(
          "relative z-10 flex size-11 shrink-0 items-center justify-center rounded-full border font-display text-sm font-bold tabular-nums",
          live ? "border-primary bg-primary text-primary-ink" : scored ? "border-line bg-elevated text-fg" : "border-line bg-surface text-muted",
        )}
        aria-hidden
      >
        {gw.number}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-base font-semibold">
            <span className="sr-only">Gameweek </span>GW{gw.number}
          </span>
          <GameweekStatusBadge status={gw.status} />
        </div>
        <p className="mt-1 truncate text-[0.8125rem] text-muted">{timingCopy(gw)}</p>
      </div>

      <ChevronRight aria-hidden className="size-5 shrink-0 text-subtle transition-transform duration-(--dur-quick) group-hover:translate-x-0.5 group-hover:text-muted" />
    </Link>
  );
}

function timingCopy(gw: Gameweek): string {
  if (gw.status === "FINALIZED") return `Ended ${formatKickoff(gw.endsAt)}`;
  if (gw.status === "LOCKED") return `Squads frozen · ${formatKickoff(gw.startsAt)}`;
  return `Deadline ${formatKickoff(gw.transferDeadline)} · ${timeUntil(gw.transferDeadline)} left`;
}
