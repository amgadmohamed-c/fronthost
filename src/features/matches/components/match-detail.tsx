"use client";

import { ArrowLeft, CircleCheck, Minus, Shirt, Swords } from "lucide-react";
import Link from "next/link";
import { formatKickoff } from "@/shared/lib/format";
import { Badge, buttonStyles, Card, CardHeader, EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton, Table, Td, Th, Tr } from "@/shared/ui";
import { componentLabel, type MatchDetail as MatchDetailModel, type MatchLineups, type MatchPlayerPoints, type MatchStatLine } from "../domain/types";
import { useMatch } from "../hooks/use-matches";
import { MatchStatusBadge, scoreLine } from "./matches-view";

export function MatchDetailView({ leagueId, matchId }: { leagueId: string; matchId: string }) {
  const { data, isPending, isError, error, refetch } = useMatch(leagueId, matchId);

  const back = (
    <Link href={`/leagues/${leagueId}/matches`} className={buttonStyles({ variant: "ghost", size: "sm", className: "-ml-2" })}>
      <ArrowLeft aria-hidden className="size-4" />
      All matches
    </Link>
  );

  if (isPending)
    return (
      <>
        {back}
        <LoadingRegion label="Loading match" className="mt-4 space-y-6">
          <Skeleton className="h-36 w-full rounded-panel" />
          <Skeleton className="h-56 w-full rounded-panel" />
        </LoadingRegion>
      </>
    );
  if (isError)
    return (
      <>
        {back}
        <ErrorState className="mt-4" title="That match didn't load" message={error.message} onRetry={() => refetch()} />
      </>
    );

  return (
    <>
      {back}
      <MatchHead data={data} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-6">
          {data.lineups ? <Lineups lineups={data.lineups} /> : <LineupsHidden />}
          {data.stats.length > 0 && <StatsTable stats={data.stats} />}
        </div>
        {data.points.length > 0 && <Points points={data.points} />}
      </div>
    </>
  );
}

function MatchHead({ data }: { data: MatchDetailModel }) {
  const { match } = data;
  return (
    <>
      <PageHeader className="mt-3" eyebrow="Match" title={scoreLine(match)} description={`${formatKickoff(match.scheduledAt)}`} actions={<MatchStatusBadge status={match.status} />} />
      <Card className="mb-6">
        <div className="flex items-center justify-center gap-6 sm:gap-10">
          <SideName label="Side A" />
          <p className="font-display text-4xl font-bold tabular-nums sm:text-5xl">
            {match.scoreA != null && match.scoreB != null ? (
              <>
                {match.scoreA}
                <span className="px-2 text-subtle">–</span>
                {match.scoreB}
              </>
            ) : (
              <span className="text-subtle">vs</span>
            )}
          </p>
          <SideName label="Side B" />
        </div>
      </Card>
    </>
  );
}

function SideName({ label }: { label: string }) {
  return (
    <span className="flex flex-col items-center gap-2 text-center">
      <span className="flex size-12 items-center justify-center rounded-full border border-line bg-surface-hover text-muted">
        <Shirt aria-hidden className="size-5" />
      </span>
      <span className="text-sm font-semibold">{label}</span>
    </span>
  );
}

function Lineups({ lineups }: { lineups: MatchLineups }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <LineupPanel label="Side A" players={lineups.A} />
      <LineupPanel label="Side B" players={lineups.B} />
    </div>
  );
}

function LineupPanel({ label, players }: { label: string; players: MatchLineups["A"] }) {
  const starters = players.filter((p) => p.role === "STARTER");
  const subs = players.filter((p) => p.role === "SUBSTITUTE");
  return (
    <Card>
      <CardHeader title={label} eyebrow={`${starters.length} starters`} />
      <ul className="divide-y divide-line">
        {starters.map((p) => (
          <li key={p.playerId} className="flex items-center gap-2 py-2 text-sm">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden />
            <span className="truncate">{p.name}</span>
          </li>
        ))}
        {subs.map((p) => (
          <li key={p.playerId} className="flex items-center gap-2 py-2 text-sm text-muted">
            <Minus aria-hidden className="size-3.5" />
            <span className="truncate">{p.name}</span>
            <Badge tone="neutral" className="ml-auto">
              Sub
            </Badge>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function LineupsHidden() {
  return (
    <EmptyState
      className="py-12"
      icon={<Swords />}
      title="Lineups are still secret"
      body="Both managers' team sheets are revealed once the lineups are finalized. Check back closer to kick-off."
    />
  );
}

function StatsTable({ stats }: { stats: MatchStatLine[] }) {
  return (
    <div className="panel overflow-hidden">
      <Table caption="Confirmed statistics">
        <thead>
          <tr>
            <Th>Player</Th>
            <Th className="text-right">Min</Th>
            <Th className="text-right">G</Th>
            <Th className="text-right">A</Th>
            <Th className="text-right">CS</Th>
            <Th className="text-right">SV</Th>
            <Th className="text-right">YC</Th>
            <Th className="text-right">RC</Th>
          </tr>
        </thead>
        <tbody>
          {stats.map((s) => (
            <Tr key={s.playerId}>
              <Td>
                <span className="flex items-center gap-2">
                  <span className="truncate font-semibold">{s.name}</span>
                  {!s.started && <Badge tone="neutral">Sub</Badge>}
                </span>
              </Td>
              <Td className="text-right text-muted tabular-nums">{s.minutesPlayed}</Td>
              <Td className="text-right font-semibold tabular-nums">{s.goals || "—"}</Td>
              <Td className="text-right font-semibold tabular-nums">{s.assists || "—"}</Td>
              <Td className="text-right tabular-nums">{s.cleanSheet ? "✓" : "—"}</Td>
              <Td className="text-right tabular-nums">{s.saves || "—"}</Td>
              <Td className="text-right tabular-nums">{s.yellowCards || "—"}</Td>
              <Td className="text-right tabular-nums">{s.redCards || "—"}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

function Points({ points }: { points: MatchPlayerPoints[] }) {
  return (
    <Card>
      <CardHeader eyebrow="Scored" title="Player points" action={<CircleCheck aria-hidden className="size-4 text-primary" />} />
      <ol className="divide-y divide-line">
        {points.map((p) => (
          <li key={p.playerId} className="py-3">
            <div className="flex items-center justify-between gap-3">
              <span className="truncate font-semibold">{p.name}</span>
              <span className="font-display text-lg font-bold tabular-nums">{p.basePoints}</span>
            </div>
            {p.components.length > 0 && (
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {p.components.map((c) => (
                  <li key={c.key}>
                    <Badge tone="neutral">
                      {componentLabel(c.key)} {c.quantity > 1 ? `×${c.quantity}` : ""} · {c.totalPoints}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </Card>
  );
}
