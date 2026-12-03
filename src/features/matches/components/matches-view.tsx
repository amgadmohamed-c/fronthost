"use client";

import { CalendarClock, CircleCheck, CircleSlash, ClipboardCheck, Flag, Radio, Swords, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { cn } from "@/shared/lib/cn";
import { formatKickoff } from "@/shared/lib/format";
import { stagger } from "@/shared/motion";
import { Badge, type Tone, EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton } from "@/shared/ui";
import type { Match, MatchStatus } from "../domain/types";
import { useMatches } from "../hooks/use-matches";

const STATUS: Record<MatchStatus, { tone: Tone; label: string; Icon: LucideIcon }> = {
  SCHEDULED: { tone: "neutral", label: "Scheduled", Icon: CalendarClock },
  LINEUP_FINALIZED: { tone: "accent", label: "Lineups in", Icon: ClipboardCheck },
  IN_PROGRESS: { tone: "amber", label: "Live", Icon: Radio },
  COMPLETED: { tone: "accent", label: "Full time", Icon: Flag },
  SCORED: { tone: "success", label: "Scored", Icon: CircleCheck },
  CANCELLED: { tone: "danger", label: "Cancelled", Icon: CircleSlash },
};

export function MatchStatusBadge({ status }: { status: MatchStatus }) {
  const { tone, label, Icon } = STATUS[status];
  return (
    <Badge tone={tone} icon={<Icon aria-hidden />}>
      {label}
    </Badge>
  );
}

export function MatchesView({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useMatches(leagueId);

  const header = (
    <PageHeader
      eyebrow="Matches"
      title="Matchday, every week."
      description="The league's fixtures, from team-sheet to full time. Open one to see the lineups and how the points landed."
    />
  );

  if (isPending)
    return (
      <>
        {header}
        <LoadingRegion label="Loading matches" className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-panel" />
          ))}
        </LoadingRegion>
      </>
    );
  if (isError)
    return (
      <>
        {header}
        <ErrorState title="Matches didn't load" message={error.message} onRetry={() => refetch()} />
      </>
    );
  if (data.length === 0)
    return (
      <>
        {header}
        <EmptyState className="py-16" icon={<Swords />} title="No matches scheduled" body="Fixtures appear here once your admin adds them to a gameweek." />
      </>
    );

  return (
    <>
      {header}
      <ol className="space-y-3">
        {data.map((match, i) => (
          <li key={match.id} className="animate-rise stagger" style={stagger(i)}>
            <MatchRow leagueId={leagueId} match={match} />
          </li>
        ))}
      </ol>
    </>
  );
}

function MatchRow({ leagueId, match }: { leagueId: string; match: Match }) {
  const live = match.status === "IN_PROGRESS";
  return (
    <Link
      href={`/leagues/${leagueId}/matches/${match.id}`}
      className={cn(
        "panel group flex items-center gap-4 p-4 transition-colors duration-(--dur-quick) hover:border-line-strong sm:p-5",
        live && "border-amber/50 bg-amber/[0.04]",
      )}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface-hover text-muted">
        <Swords aria-hidden className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-base font-semibold tabular-nums">{scoreLine(match)}</span>
          <MatchStatusBadge status={match.status} />
        </div>
        <p className="mt-1 truncate text-[0.8125rem] text-muted">{formatKickoff(match.scheduledAt)}</p>
      </div>
      <span aria-hidden className="shrink-0 text-subtle transition-transform duration-(--dur-quick) group-hover:translate-x-0.5 group-hover:text-muted">
        →
      </span>
    </Link>
  );
}

/** "3 – 2" once played, else "Side A vs Side B". */
export function scoreLine(match: Match): string {
  return match.scoreA != null && match.scoreB != null ? `${match.scoreA} – ${match.scoreB}` : "Side A vs Side B";
}
