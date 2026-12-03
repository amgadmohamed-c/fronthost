"use client";

import Link from "next/link";
import { useState } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/shared/lib/cn";
import { useReducedMotion } from "@/shared/motion";
import { Badge, ErrorState, LoadingRegion, Skeleton } from "@/shared/ui";
import type { Standing } from "../domain/types";
import { useLeaderboard } from "../hooks/use-leaderboard";
import { RankMovement } from "./standing-bits";

type Mode = "total" | "gw";
type VTDocument = Document & { startViewTransition?: (cb: () => void) => unknown };

/** Overview: the league as a race. Bars by points; switch Total / last gameweek and the rows re-run (View Transitions). */
export function TableRace({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, refetch } = useLeaderboard(leagueId);
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<Mode>("total");

  const switchTo = (m: Mode) => {
    if (m === mode) return;
    const doc = document as VTDocument;
    if (reduced || !doc.startViewTransition) return setMode(m);
    doc.startViewTransition(() => flushSync(() => setMode(m)));
  };

  const value = (s: Standing) => (mode === "total" ? s.totalPoints : s.gameweekPoints);
  const rows = data ? [...data.standings].sort((a, b) => value(b) - value(a) || a.rank - b.rank) : [];
  const max = Math.max(1, ...rows.map(value));

  return (
    <section aria-labelledby="race-title" className="panel p-5 sm:p-6">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[0.75rem] font-medium tracking-[0.08em] text-muted uppercase">{data?.gameweek ? `After GW${data.gameweek}` : "Standings"}</p>
          <h2 id="race-title" className="mt-1 text-xl font-semibold">
            Table race
          </h2>
        </div>
        <div role="group" aria-label="Rank by" className="flex gap-1 rounded-control bg-surface-hover p-1">
          {(["total", "gw"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => switchTo(m)}
              className={cn(
                "h-8 rounded-[9px] px-3 text-[0.8125rem] font-semibold transition-[background-color,color,box-shadow] duration-(--dur-quick)",
                mode === m ? "bg-elevated text-fg shadow-[0_1px_2px_rgb(17_22_19/0.08)]" : "text-muted hover:text-fg",
              )}
            >
              {m === "total" ? "Season" : data?.gameweek ? `GW${data.gameweek}` : "Gameweek"}
            </button>
          ))}
        </div>
      </header>

      {isPending ? (
        <LoadingRegion label="Loading standings" className="space-y-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </LoadingRegion>
      ) : isError ? (
        <ErrorState title="Standings unavailable" onRetry={() => refetch()} />
      ) : rows.length === 0 ? (
        <p className="py-6 text-sm text-muted">No results yet. The race starts after the first finalized gameweek.</p>
      ) : (
        <ol className="-mx-2" aria-label={mode === "total" ? "Managers by season points" : `Managers by GW${data.gameweek} points`}>
          {rows.map((s, i) => (
            <li
              key={s.teamId}
              className={cn("rounded-[12px] px-2 py-1.5", s.isYou && "bg-accent-soft")}
              style={{ viewTransitionName: `race-${s.teamId}` }}
            >
              <div className="flex items-center gap-2.5">
                <span className="w-5 shrink-0 text-center font-display text-sm font-bold text-muted tabular-nums">
                  <span className="sr-only">Position </span>
                  {i + 1}
                </span>
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="truncate text-sm font-semibold">{s.teamName}</span>
                  {s.isYou && <Badge tone="accent">You</Badge>}
                </span>
                {mode === "total" && <RankMovement standing={s} />}
                <span className="w-10 text-right font-display font-bold tabular-nums">{value(s)}</span>
              </div>
              <div aria-hidden className="mt-1 ml-7.5 h-1.5 overflow-hidden rounded-full bg-surface-hover">
                <div
                  className={cn(
                    "h-full origin-left animate-[grow-x_900ms_var(--ease-out-expo)_backwards] rounded-full transition-transform duration-(--dur-reveal) ease-out-expo",
                    s.isYou ? "bg-primary" : "bg-line-strong",
                  )}
                  style={{ transform: `scaleX(${value(s) / max})`, animationDelay: `${i * 50}ms` }}
                />
              </div>
            </li>
          ))}
        </ol>
      )}
      <Link href={`/leagues/${leagueId}/leaderboard`} className="mt-3 inline-flex text-sm font-semibold text-primary hover:underline">
        Full table
      </Link>
    </section>
  );
}
