"use client";

import { ArrowUpRight, Crown, Shirt } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import { formatPrice, ordinal } from "@/shared/lib/format";
import { layoutFormation, lineLabel, Pitch, PITCH } from "@/shared/pitch";
import { buttonStyles, EmptyState, ErrorState, LoadingRegion, PlayerCard, Skeleton } from "@/shared/ui";
import { bench, starters, type SquadPlayer } from "../domain/types";
import { useMyTeam } from "../hooks/use-team";

const ppg = (p: SquadPlayer) => (p.pointsPerGame === null ? "—" : p.pointsPerGame.toFixed(2));
const short = (name: string) => name.slice(0, 2).toUpperCase();

/** Overview: your five on a tappable pitch (+ sub). Tap a player to see their card and numbers. */
export function LivePitch({ leagueId }: { leagueId: string }) {
  const { data: team, isPending, isError, refetch } = useMyTeam(leagueId);
  const [picked, setPicked] = useState<string | null>(null);

  if (isPending)
    return (
      <LoadingRegion label="Loading your five" className="panel grid grid-cols-1 gap-6 p-5 sm:grid-cols-[220px_minmax(0,1fr)] sm:p-6">
        <Skeleton className="aspect-[5/7] w-full rounded-xl" />
        <div className="space-y-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-40 w-32 rounded-xl" />
        </div>
      </LoadingRegion>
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
            Sign your first player
          </Link>
        }
      />
    );

  const five = layoutFormation(starters(team).map((s) => ({ ...s, line: s.position! })));
  const sub = bench(team)[0]?.player ?? null;
  const all = [...five.map((s) => s.player), sub].filter((p): p is SquadPlayer => !!p);
  const selected = all.find((p) => p.id === (picked ?? team.captainId)) ?? all[0];
  const isCaptain = (p: SquadPlayer) => p.id === team.captainId;

  const token = (p: SquadPlayer, i: number) => {
    const on = selected?.id === p.id;
    return (
      <button
        type="button"
        onClick={() => setPicked(p.id)}
        aria-pressed={on}
        aria-label={`${p.name}, ${lineLabel[p.position]}${isCaptain(p) ? ", captain" : ""}`}
        className="group flex animate-pop flex-col items-center gap-1 rounded-full outline-offset-4"
        style={{ animationDelay: `${300 + i * 50}ms` }}
      >
        <span
          className={cn(
            "relative flex size-11 items-center justify-center rounded-full border font-display text-sm font-bold transition-[transform,background-color,color,box-shadow] duration-(--dur-quick) ease-out-expo",
            on ? "scale-110 border-primary bg-primary text-primary-ink ring-4 ring-accent-soft" : "border-line bg-elevated text-fg group-hover:scale-105 group-hover:border-line-strong",
          )}
        >
          {short(p.name)}
          {isCaptain(p) && (
            <span aria-hidden className="absolute -top-1 -right-1 flex size-4.5 items-center justify-center rounded-full bg-fg text-[0.5625rem] font-bold text-elevated ring-2 ring-elevated">
              C
            </span>
          )}
        </span>
        <span className={cn("rounded-md px-1.5 py-px text-[0.6875rem] leading-tight font-semibold whitespace-nowrap", on ? "bg-fg text-elevated" : "bg-elevated/90 text-fg")}>
          {p.name}
        </span>
      </button>
    );
  };

  return (
    <section aria-labelledby="five-title" className="panel p-5 sm:p-6">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[0.75rem] font-medium tracking-[0.08em] text-muted uppercase">Your five · {team.rules.formation}</p>
          <h2 id="five-title" className="mt-1 truncate text-xl font-semibold">
            {team.name}
          </h2>
        </div>
        <p className="shrink-0 text-right leading-none">
          <span className="font-display text-3xl font-bold tracking-[-0.04em] tabular-nums">{ordinal(team.rank)}</span>
          <span className="mt-1 block text-[0.75rem] text-muted tabular-nums">
            {team.totalPoints} pts · of {team.managers}
          </span>
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,220px)_minmax(0,1fr)] sm:items-start">
        <div className="mx-auto w-full max-w-[260px] sm:max-w-none">
          <div className="relative overflow-hidden rounded-xl border border-pitch-line" style={{ aspectRatio: `${PITCH.w} / ${PITCH.h}` }}>
            <Pitch drawDelayMs={120} lineWidth={0.4} />
            <ul aria-label="Starting five">
              {five.map((s, i) =>
                s.player ? (
                  <li key={s.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
                    {token(s.player, i)}
                  </li>
                ) : (
                  <li key={s.id} className="absolute size-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-dashed border-muted" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
                    <span className="sr-only">Empty {s.position} slot</span>
                  </li>
                ),
              )}
            </ul>
          </div>
          {sub && (
            <div className="mt-3 flex items-center justify-between rounded-xl bg-surface-hover px-3 py-2">
              <span className="text-[0.75rem] font-semibold tracking-[0.08em] text-muted uppercase">Bench</span>
              <div className="flex items-center gap-2 [&_button]:flex-row [&_button]:gap-2">{token(sub, 5)}</div>
            </div>
          )}
        </div>

        {selected && (
          <div aria-live="polite" className="min-w-0">
            <div className="flex items-start gap-4">
              <div key={selected.id} className="w-24 shrink-0 animate-rise sm:w-28">
                <PlayerCard name={selected.name} position={selected.position} rating={selected.rating} price={selected.price} pointsPerGame={selected.pointsPerGame} captain={isCaptain(selected)} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-2xl leading-tight font-bold tracking-[-0.02em]">{selected.name}</p>
                <p className="text-sm text-muted">
                  {lineLabel[selected.position]}
                  {sub?.id === selected.id && " · bench"}
                </p>
                {isCaptain(selected) && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[0.75rem] font-semibold whitespace-nowrap text-primary">
                    <Crown aria-hidden className="size-3.5" /> Captain · 2x points
                  </p>
                )}
              </div>
            </div>
            <div>
              <dl className="mt-4 grid grid-cols-4 gap-x-3 gap-y-3 sm:grid-cols-2 2xl:grid-cols-4">
                {[
                  ["Pts / game", ppg(selected)],
                  ["Salary", formatPrice(selected.price)],
                  ["Rating", selected.rating.toFixed(1)],
                  ["Games", String(selected.games)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[0.75rem] whitespace-nowrap text-muted">{k}</dt>
                    <dd className="font-display text-lg font-semibold tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
              <Link href={`/leagues/${leagueId}/team`} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                Open team <ArrowUpRight aria-hidden className="size-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
      <p className="mt-4 text-[0.8125rem] text-muted tabular-nums">{formatPrice(team.budget.remaining)} left in the budget</p>
    </section>
  );
}
