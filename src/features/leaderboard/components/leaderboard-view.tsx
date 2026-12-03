"use client";

import { Flame, Target, Trophy } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { stagger } from "@/shared/motion";
import { Avatar, Badge, Card, EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton, Table, Td, Th, Tr } from "@/shared/ui";
import type { Leaderboard, Standing } from "../domain/types";
import { useLeaderboard } from "../hooks/use-leaderboard";
import { RankMark, RankMovement } from "./standing-bits";

export function LeaderboardView({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, refetch } = useLeaderboard(leagueId);

  const header = (gw?: number) => (
    <PageHeader
      eyebrow={gw ? `Leaderboard · after gameweek ${gw}` : "Leaderboard"}
      title="The table never lies."
      description="Total points across every finalized gameweek. Bragging rights refresh after each full time."
    />
  );

  if (isPending)
    return (
      <>
        {header()}
        <LoadingRegion label="Loading leaderboard" className="space-y-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-[16px]" />
          ))}
        </LoadingRegion>
      </>
    );
  if (isError)
    return (
      <>
        {header()}
        <ErrorState title="The table didn't load" message="Points are safe; we just couldn't fetch the standings." onRetry={() => refetch()} />
      </>
    );
  if (data.standings.length === 0)
    return (
      <>
        {header()}
        <EmptyState className="py-16" icon={<Trophy />} title="No results yet" body="The table fills in once the first gameweek is finalized. Get your five ready." />
      </>
    );

  return (
    <>
      {header(data.gameweek)}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0">
          <DesktopTable board={data} />
          <MobileCards board={data} />
        </div>
        <Highlights board={data} />
      </div>
    </>
  );
}

const youRow = "bg-accent-soft";

function Identity({ s }: { s: Standing }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar initials={s.initials} highlight={s.isYou} />
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{s.teamName}</span>
          {s.isYou && <Badge tone="accent">You</Badge>}
        </span>
        <span className="block truncate text-[0.8125rem] text-muted">{s.managerName}</span>
      </span>
    </span>
  );
}

function DesktopTable({ board }: { board: Leaderboard }) {
  return (
    <div className="panel hidden overflow-hidden md:block">
      <Table caption={`League standings after gameweek ${board.gameweek}`}>
        <thead>
          <tr>
            <Th className="w-20">Rank</Th>
            <Th className="w-16">Move</Th>
            <Th>Team</Th>
            <Th className="text-right">GW{board.gameweek}</Th>
            <Th className="text-right">Total</Th>
          </tr>
        </thead>
        <tbody>
          {board.standings.map((s, i) => (
            <Tr key={s.teamId} className={cn("animate-fade stagger", s.isYou && youRow)} style={stagger(i)} aria-current={s.isYou ? "true" : undefined}>
              <Td><RankMark rank={s.rank} /></Td>
              <Td><RankMovement standing={s} /></Td>
              <Td><Identity s={s} /></Td>
              <Td className="text-right text-muted tabular-nums">{s.gameweekPoints}</Td>
              <Td className="text-right font-display text-lg font-bold tabular-nums">{s.totalPoints}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

function MobileCards({ board }: { board: Leaderboard }) {
  return (
    <ol className="panel divide-y divide-line overflow-hidden md:hidden" aria-label={`League standings after gameweek ${board.gameweek}`}>
      {board.standings.map((s, i) => (
        <li
          key={s.teamId}
          className={cn("flex animate-fade items-center gap-3 px-4 py-3 stagger", s.isYou && youRow)}
          style={stagger(i)}
          aria-current={s.isYou ? "true" : undefined}
        >
          <div className="flex flex-col items-center gap-0.5">
            <RankMark rank={s.rank} />
            <RankMovement standing={s} />
          </div>
          <div className="min-w-0 flex-1">
            <Identity s={s} />
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-xl font-bold tabular-nums">{s.totalPoints}</p>
            <p className="text-[0.75rem] text-muted tabular-nums">
              <span className="sr-only">Gameweek {board.gameweek}: </span>
              {s.gameweekPoints} GW
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Highlights({ board }: { board: Leaderboard }) {
  const leader = board.standings[0]!;
  const you = board.standings.find((s) => s.isYou);
  const motw = [...board.standings].sort((a, b) => b.gameweekPoints - a.gameweekPoints)[0]!;
  const gap = you ? leader.totalPoints - you.totalPoints : 0;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
      <Card className="overflow-hidden">
        <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">
          <Flame aria-hidden className="size-3.5 text-amber" /> Manager of the week
        </p>
        <p className="mt-3 font-display text-5xl font-bold tracking-[-0.04em] tabular-nums">{motw.gameweekPoints}</p>
        <p className="text-[0.8125rem] text-muted">points in gameweek {board.gameweek}</p>
        <div className="mt-4 border-t border-line pt-4">
          <Identity s={motw} />
        </div>
      </Card>
      {you && (
        <Card>
          <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">
            <Target aria-hidden className="size-3.5" /> Your chase
          </p>
          {you.rank === 1 ? (
            <p className="mt-3 text-lg font-semibold">You&apos;re top of the table. Defend it.</p>
          ) : (
            <>
              <p className="mt-3 font-display text-3xl font-bold tabular-nums">{gap} pts</p>
              <p className="text-sm text-muted">
                behind <strong className="text-fg">{leader.teamName}</strong> in 1st
              </p>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
