"use client";

import { Clock } from "lucide-react";
import { GameweekStatusBadge } from "@/features/leagues";
import { formatPrice, timeUntil } from "@/shared/lib/format";
import { LoadingRegion, Skeleton, Stat } from "@/shared/ui";
import { filledCount, squadSize, type MyTeam } from "../domain/types";
import { useMyTeam } from "../hooks/use-team";

export function TeamSummary({ team }: { team: MyTeam }) {
  const filled = filledCount(team);
  const freeLeft = Math.max(0, team.rules.freeTransfers - team.transfers.used);
  return (
    <dl className="panel grid grid-cols-2 gap-x-4 gap-y-5 p-4 sm:p-5 lg:grid-cols-4">
      <Stat label="Budget remaining" value={formatPrice(team.budget.remaining)} hint={`${formatPrice(team.budget.spent)} of ${formatPrice(team.budget.total)} used`} />
      <Stat
        label="Squad"
        value={
          <>
            {filled}
            <span className="text-muted">/{squadSize(team.rules)}</span>
          </>
        }
        hint={`${team.rules.starters} + ${team.rules.subs} sub · ${team.rules.formation}`}
      />
      <Stat label="Free transfers" value={freeLeft} hint={`${team.transfers.used} used this gameweek`} />
      <div className="min-w-0">
        <dt className="text-[0.75rem] font-medium tracking-[0.06em] text-muted uppercase">Gameweek {team.gameweek.number}</dt>
        <dd className="mt-1.5">
          <GameweekStatusBadge status={team.gameweek.status} />
        </dd>
        {team.gameweek.status === "OPEN" && (
          <dd className="mt-1.5 flex items-center gap-1 text-[0.8125rem] text-amber-ink">
            <Clock aria-hidden className="size-3.5" /> Locks in <span className="font-semibold tabular-nums">{timeUntil(team.gameweek.deadline)}</span>
          </dd>
        )}
      </div>
    </dl>
  );
}

/** Self-fetching strip for other pages (e.g. the market). Renders nothing without a team. */
export function TeamSummaryStrip({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError } = useMyTeam(leagueId);
  if (isPending)
    return (
      <LoadingRegion label="Loading budget" className="mb-6">
        <Skeleton className="h-24 w-full rounded-panel" />
      </LoadingRegion>
    );
  if (isError || !data) return null;
  return (
    <div className="mb-6">
      <TeamSummary team={data} />
    </div>
  );
}
