"use client";

import Link from "next/link";
import { cn } from "@/shared/lib/cn";
import { Badge, Card, CardHeader, ErrorState, LoadingRegion, Skeleton } from "@/shared/ui";
import { useLeaderboard } from "../hooks/use-leaderboard";
import { RankMark, RankMovement } from "./standing-bits";

export function LeaderboardPreview({ leagueId, limit = 4 }: { leagueId: string; limit?: number }) {
  const { data, isPending, isError, refetch } = useLeaderboard(leagueId);
  const rows = data ? data.standings.slice(0, limit) : [];
  const you = data?.standings.find((s) => s.isYou);
  if (you && !rows.includes(you)) rows.push(you);

  return (
    <Card aria-labelledby="lb-title">
      <CardHeader
        eyebrow={data?.gameweek ? `After GW${data.gameweek}` : "Standings"}
        title={<span id="lb-title">League table</span>}
        action={
          <Link href={`/leagues/${leagueId}/leaderboard`} className="text-sm font-semibold text-primary hover:underline">
            Full table
          </Link>
        }
      />
      {isPending ? (
        <LoadingRegion label="Loading standings" className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </LoadingRegion>
      ) : isError ? (
        <ErrorState title="Standings unavailable" onRetry={() => refetch()} />
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted">No results yet. The table fills in after the first finalized gameweek.</p>
      ) : (
        <ol className="-mx-2 space-y-0.5">
          {rows.map((s) => (
            <li
              key={s.teamId}
              className={cn("flex items-center gap-3 rounded-[12px] px-2 py-1.5", s.isYou && "bg-accent-soft")}
            >
              <RankMark rank={s.rank} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-sm font-semibold">{s.teamName}</span>
                  {s.isYou && <Badge tone="accent">You</Badge>}
                </span>
              </span>
              <RankMovement standing={s} />
              <span className="w-12 text-right font-display font-bold tabular-nums">{s.totalPoints}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
