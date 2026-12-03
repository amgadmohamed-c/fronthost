"use client";

import { ArrowLeft, Crown, Trophy } from "lucide-react";
import Link from "next/link";
import { cn } from "@/shared/lib/cn";
import { formatKickoff } from "@/shared/lib/format";
import { cardName } from "@/features/cards";
import { GameweekStatusBadge } from "@/features/leagues";
import { Badge, buttonStyles, Card, CardHeader, EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton, Stat, Table, Td, Th, Tr } from "@/shared/ui";
import type { BreakdownPlayer, Gameweek, GameweekAward, GameweekPoints } from "../domain/types";
import { useGameweek } from "../hooks/use-gameweeks";

export function GameweekDetailView({ leagueId, gameweekId }: { leagueId: string; gameweekId: string }) {
  const { data, isPending, isError, error, refetch } = useGameweek(leagueId, gameweekId);

  const back = (
    <Link href={`/leagues/${leagueId}/gameweeks`} className={buttonStyles({ variant: "ghost", size: "sm", className: "-ml-2" })}>
      <ArrowLeft aria-hidden className="size-4" />
      All gameweeks
    </Link>
  );

  if (isPending)
    return (
      <>
        {back}
        <LoadingRegion label="Loading gameweek" className="mt-4 space-y-6">
          <Skeleton className="h-28 w-full rounded-panel" />
          <Skeleton className="h-48 w-full rounded-panel" />
        </LoadingRegion>
      </>
    );
  if (isError)
    return (
      <>
        {back}
        <ErrorState className="mt-4" title="That gameweek didn't load" message={error.message} onRetry={() => refetch()} />
      </>
    );

  return (
    <>
      {back}
      <GameweekHead gameweek={data.gameweek} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-6">
          {data.myPoints ? <PointsBreakdown points={data.myPoints} /> : <NoPoints gameweek={data.gameweek} />}
        </div>
        {data.award && <AwardCard award={data.award} />}
      </div>
    </>
  );
}

function GameweekHead({ gameweek: gw }: { gameweek: Gameweek }) {
  const detail =
    gw.status === "FINALIZED"
      ? `${formatKickoff(gw.startsAt)} – ${formatKickoff(gw.endsAt)}`
      : gw.status === "LOCKED"
        ? `Squads frozen · kick-off ${formatKickoff(gw.startsAt)}`
        : `Deadline ${formatKickoff(gw.transferDeadline)}`;

  return (
    <PageHeader
      className="mt-3"
      eyebrow="Gameweek"
      title={
        <span className="flex flex-wrap items-center gap-3">
          <span className="font-display tabular-nums">GW{gw.number}</span>
          <GameweekStatusBadge status={gw.status} />
        </span>
      }
      description={detail}
    />
  );
}

function PointsBreakdown({ points }: { points: GameweekPoints }) {
  return (
    <>
      <Card>
        <CardHeader
          eyebrow={points.finalized ? "Final" : "Provisional"}
          title="Your gameweek"
          action={points.finalized ? undefined : <Badge tone="amber">Being scored</Badge>}
        />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          <Stat label="Total" value={points.totalPoints} />
          <Stat label="Players" value={points.playersPoints} />
          <Stat label="Transfer hit" value={points.transferPenalty > 0 ? `−${points.transferPenalty}` : "—"} />
          <Stat label="Cards" value={points.activeCards.length ? points.activeCards.map((c) => cardName(c)).join(", ") : "—"} className="col-span-2 sm:col-span-1" />
        </dl>
        {points.droppedCards.length > 0 && (
          <p className="mt-4 border-t border-line pt-3 text-[0.8125rem] text-muted">
            Dropped as meaningless: {points.droppedCards.map((c) => cardName(c)).join(", ")}.
          </p>
        )}
      </Card>

      <div className="panel overflow-hidden">
        <Table caption="Points breakdown for your squad">
          <thead>
            <tr>
              <Th>Player</Th>
              <Th className="hidden sm:table-cell">Role</Th>
              <Th className="text-right">Base</Th>
              <Th className="text-right">×</Th>
              <Th className="text-right">Points</Th>
            </tr>
          </thead>
          <tbody>
            {points.players.map((p) => (
              <BreakdownRow key={p.playerId} player={p} />
            ))}
          </tbody>
        </Table>
      </div>
    </>
  );
}

function BreakdownRow({ player: p }: { player: BreakdownPlayer }) {
  const captain = p.captainRule !== "NONE";
  return (
    <Tr className={cn(!p.counted && "text-muted")}>
      <Td>
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{p.name}</span>
          {captain && (
            <Badge tone="accent" icon={<Crown aria-hidden />}>
              {p.multiplier === 3 ? "TC" : "C"}
            </Badge>
          )}
          {!p.counted && <Badge tone="neutral">Not counted</Badge>}
        </span>
      </Td>
      <Td className="hidden text-muted sm:table-cell">{p.slot === "SUBSTITUTE" ? "Sub" : "Start"}</Td>
      <Td className="text-right tabular-nums">{p.basePoints}</Td>
      <Td className="text-right text-muted tabular-nums">{p.multiplier === 1 ? "—" : `×${p.multiplier}`}</Td>
      <Td className="text-right font-display text-base font-bold tabular-nums">{p.counted ? p.countedPoints : "—"}</Td>
    </Tr>
  );
}

function NoPoints({ gameweek: gw }: { gameweek: Gameweek }) {
  const body =
    gw.status === "UPCOMING" || gw.status === "OPEN"
      ? "Points appear here once the gameweek is locked and scored."
      : "We couldn't find a squad for you in this gameweek.";
  return <EmptyState className="py-14" icon={<Trophy />} title="No points to show" body={body} />;
}

function AwardCard({ award }: { award: GameweekAward }) {
  return (
    <Card className="overflow-hidden">
      <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">
        <Trophy aria-hidden className="size-3.5 text-amber" /> Player of GW{award.gameweekNumber}
      </p>
      <p className="mt-3 font-display text-2xl font-bold">{award.playerName}</p>
      <p className="mt-1.5 text-sm text-muted">{award.reason}</p>
    </Card>
  );
}
