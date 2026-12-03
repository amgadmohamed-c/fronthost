"use client";

import { ArrowUpRight, Crown, Shirt } from "lucide-react";
import Link from "next/link";
import { formatPrice, ordinal } from "@/shared/lib/format";
import { layoutFormation, Pitch, PITCH } from "@/shared/pitch";
import { buttonStyles, Card, EmptyState, ErrorState, LoadingRegion, Skeleton } from "@/shared/ui";
import { bench, filledCount, squadSize, starters } from "../domain/types";
import { useMyTeam } from "../hooks/use-team";

/** Overview module: team identity, rank, mini formation. */
export function TeamSnapshot({ leagueId }: { leagueId: string }) {
  const { data: team, isPending, isError, refetch } = useMyTeam(leagueId);

  if (isPending)
    return (
      <Card className="min-h-64">
        <LoadingRegion label="Loading team" className="flex gap-5">
          <div className="flex-1 space-y-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-12 w-28" />
          </div>
          <Skeleton className="h-40 w-26 rounded-xl" />
        </LoadingRegion>
      </Card>
    );
  if (isError) return <ErrorState title="Team unavailable" onRetry={() => refetch()} />;
  if (!team)
    return (
      <EmptyState
        icon={<Shirt />}
        title="No squad yet"
        body="Pick your five and a sub to join the race."
        action={
          <Link href={`/leagues/${leagueId}/market`} className={buttonStyles()}>
            Build squad
          </Link>
        }
      />
    );

  const captain = team.slots.find((s) => s.player?.id === team.captainId)?.player;
  const dots = layoutFormation(starters(team).map((s) => ({ ...s, line: s.position! })));
  const sub = bench(team)[0]?.player;

  return (
    <Card aria-labelledby="snap-title" className="flex gap-5 overflow-hidden">
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">Your team</p>
        <h2 id="snap-title" className="mt-1 truncate text-xl font-semibold">{team.name}</h2>
        <div className="mt-4 flex items-end gap-5">
          <div>
            <p className="font-display text-5xl leading-none font-bold tracking-[-0.04em] tabular-nums">{ordinal(team.rank)}</p>
            <p className="mt-1 text-[0.8125rem] text-muted">of {team.managers} managers</p>
          </div>
          <div>
            <p className="font-display text-2xl leading-none font-semibold tabular-nums">{team.totalPoints}</p>
            <p className="mt-1 text-[0.8125rem] text-muted">points</p>
          </div>
        </div>
        <dl className="mt-auto space-y-1 pt-5 text-sm">
          {captain && (
            <div className="flex items-center gap-2">
              <dt className="flex items-center gap-1.5 text-muted">
                <Crown aria-hidden className="size-3.5 text-primary" /> Captain
              </dt>
              <dd className="truncate font-medium">{captain.name}</dd>
            </div>
          )}
          {sub && (
            <div className="flex items-center gap-2">
              <dt className="text-muted">Bench</dt>
              <dd className="truncate font-medium">{sub.name}</dd>
            </div>
          )}
          <div className="flex items-center gap-2">
            <dt className="text-muted">Budget left</dt>
            <dd className="font-medium tabular-nums">{formatPrice(team.budget.remaining)}</dd>
          </div>
        </dl>
        <Link href={`/leagues/${leagueId}/team`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
          Open team <ArrowUpRight aria-hidden className="size-4" />
        </Link>
      </div>
      <div
        className="relative w-28 shrink-0 self-center overflow-hidden rounded-xl border border-pitch-line sm:w-32"
        style={{ aspectRatio: `${PITCH.w} / ${PITCH.h}` }}
        role="img"
        aria-label={`${team.rules.formation} formation, ${filledCount(team)} of ${squadSize(team.rules)} players picked`}
      >
        <Pitch drawDelayMs={150} lineWidth={0.5} />
        {dots.map((d, i) => (
          <span
            key={d.id}
            aria-hidden
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 animate-pop rounded-full"
            style={{
              left: `${d.x}%`,
              top: `${d.y}%`,
              animationDelay: `${500 + i * 40}ms`,
              background: d.player ? (d.player.id === team.captainId ? "var(--color-primary)" : "var(--color-fg)") : "transparent",
              border: d.player ? "none" : "1.5px dashed var(--color-muted)",
            }}
          />
        ))}
      </div>
    </Card>
  );
}
