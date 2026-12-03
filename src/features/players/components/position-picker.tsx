"use client";

import { Check, Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMyTeam } from "@/features/team";
import { cn } from "@/shared/lib/cn";
import { formatPrice } from "@/shared/lib/format";
import { stagger } from "@/shared/motion";
import { EmptyState, ErrorState } from "@/shared/ui";
import { POSITION_META, summarizePositions, type PositionSummary } from "../domain/positions";
import type { PlayerSort } from "../domain/types";
import { usePlayers } from "../hooks/use-players";
import { BudgetMeter } from "./budget-meter";
import { PosterSkeletons } from "./market-skeleton";
import { PositionArt } from "./position-art";

/** Per poster: outer panels sit lower and shorter, inner ones taller and raised (lg); zig-zag on sm. */
const HEIGHTS = [
  "h-28 sm:mt-6 sm:h-[300px] lg:mt-11 lg:h-[330px]",
  "h-28 sm:h-[300px] lg:h-[352px]",
  "h-28 sm:mt-6 sm:h-[300px] lg:mt-0 lg:h-[352px]",
  "h-28 sm:h-[300px] lg:mt-11 lg:h-[330px]",
];

/** Lifts art whose subject sits low so it clears the caption plate (sm+). */
const LIFT: Partial<Record<string, string>> = { tackle: "sm:-translate-y-[9%]", strike: "sm:-translate-y-[4%]" };

/**
 * Step 1 of the market: "Choose your line…". Four slanted cut-paper posters, one per position,
 * each a real link to `?position=XX` (keeps `sort` so deep links like ?sort=trend survive).
 */
export function PositionPicker({ leagueId, sort }: { leagueId: string; sort: PlayerSort | null }) {
  const pathname = usePathname();
  const { data, isPending, isError, refetch } = usePlayers(leagueId, { position: "ALL", page: 1, limit: 50 });
  const { data: team, isPending: teamPending } = useMyTeam(leagueId);
  const summaries = summarizePositions(data?.items ?? [], team);
  const href = (position: string) => `${pathname}?${new URLSearchParams({ position, ...(sort && sort !== "ppg" ? { sort } : {}) })}`;

  return (
    <section aria-labelledby="picker-title" className="night-stage night-theme relative flex flex-col overflow-hidden px-4 pt-5 pb-7 sm:px-6 lg:px-8 lg:pt-7 lg:pb-9">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[0.75rem] font-semibold tracking-[0.14em] text-night-accent uppercase">Player market</p>
          <p className="mt-1 text-sm text-muted">Pick a line, then pick your signing.</p>
        </div>
        <BudgetMeter team={team} pending={teamPending} />
      </header>

      <h1
        id="picker-title"
        className="order-last mt-8 flex items-center justify-center gap-4 text-center font-display text-[clamp(1.75rem,6vw,3rem)] font-bold tracking-[-0.03em] italic sm:mt-10"
      >
        <span aria-hidden className="hidden h-px flex-1 bg-night-line sm:block" />
        <span>
          Choose your line<span className="text-night-accent">…</span>
        </span>
        <span aria-hidden className="hidden h-px flex-1 bg-night-line sm:block" />
      </h1>

      <div className="mt-8 sm:mt-14 lg:mt-16">
        {isPending ? (
          <PosterSkeletons />
        ) : isError ? (
          <ErrorState title="The market didn't load" message="Prices are safe; we just couldn't fetch them." onRetry={() => refetch()} />
        ) : !data.total ? (
          <EmptyState icon={<Store />} title="The market opens soon" body="Your admin hasn't published player salaries for this season yet." />
        ) : (
          <ul className="poster-row">
            {summaries.map((s, i) => (
              <li key={s.position} className={cn("poster animate-rise stagger", HEIGHTS[i])} style={stagger(i)}>
                <Poster summary={s} href={href(s.position)} hasTeam={!!team} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Poster({ summary: s, href, hasTeam }: { summary: PositionSummary; href: string; hasTeam: boolean }) {
  const meta = POSITION_META[s.position];
  const players = `${s.count} ${s.count === 1 ? "player" : "players"}`;
  const squad = hasTeam ? `${s.starting}/${s.need} in squad${s.onBench ? " + sub" : ""}` : null;
  const label = [meta.plural, players, s.cheapest !== null ? `from ${formatPrice(s.cheapest)}` : null, squad?.replace("in squad", "in your squad").replace("+ sub", "plus your sub")].filter(Boolean).join(", ");
  const lift = "transition-transform duration-(--dur-standard) ease-out-expo group-hover/poster:-translate-y-1.5 group-focus-visible/poster:-translate-y-1.5";

  return (
    <Link href={href} aria-label={label} className="group/poster pointer-events-none absolute inset-0 block outline-none focus-visible:outline-none">
      {/* hit area stays put while the visuals lift, so hovering the bottom edge doesn't flicker */}
      <span aria-hidden className="poster-shape pointer-events-auto absolute inset-0" />
      <span aria-hidden className={cn("absolute inset-0", lift)}>
        <span className="poster-shape absolute inset-0 bg-night-line transition-colors duration-(--dur-quick) group-hover/poster:bg-chalk-muted group-focus-visible/poster:bg-night-accent" />
        <span className="poster-shape absolute inset-px overflow-hidden bg-night-raised transition-[inset] duration-(--dur-quick) group-focus-visible/poster:inset-[3px]">
          <span className="absolute right-[calc(var(--sl)*0.5+8px)] bottom-1 font-display text-[4.5rem] leading-none font-bold tracking-[-0.05em] text-night-line italic sm:right-[calc(var(--sl)+6px)] sm:text-[7rem] lg:top-3 lg:right-auto lg:bottom-auto lg:left-[calc(var(--sl)+10px)] lg:text-[5.5rem]">
            {s.position}
          </span>
        </span>
        {/* the art lives outside the clip so it breaks the frame (mobile keeps a short break-out) */}
        <span className="absolute inset-0 max-sm:[clip-path:polygon(var(--sl)_-18px,100%_-18px,calc(100%-var(--sl))_100%,0_100%)]">
          <PositionArt
            art={meta.art}
            className={cn("absolute right-[calc(var(--sl)*0.5+3%)] -bottom-[6%] w-[31%] sm:right-auto sm:bottom-[30%] sm:left-1/2 sm:w-[58%] sm:-translate-x-1/2 lg:w-[78%]", LIFT[meta.art])}
          />
        </span>
        {/* caption plate: the art tucks behind it (sm+) */}
        <span className="poster-shape absolute inset-px hidden sm:block">
          <span className="absolute inset-x-0 bottom-0 h-[37%] border-t border-night-line bg-night" />
        </span>
        <span className="absolute inset-y-0 left-0 flex w-[62%] max-w-[calc(69%-var(--sl))] flex-col sm:max-w-none justify-center pl-[calc(var(--sl)*0.5+14px)] sm:inset-x-0 sm:top-auto sm:bottom-0 sm:w-auto sm:justify-end sm:pr-[calc(var(--sl)+10px)] sm:pb-5 sm:pl-[calc(var(--sl)*0.3+18px)]">
          <span className="text-[0.6875rem] font-semibold tracking-[0.14em] text-night-accent uppercase">{meta.tagline}</span>
          <span className="mt-0.5 font-display text-[clamp(1.125rem,5.6vw,1.375rem)] leading-none font-bold tracking-[-0.02em] text-chalk sm:text-[1.625rem]">{meta.plural}</span>
          <span className="mt-1.5 flex flex-wrap gap-x-2.5 text-[0.75rem] text-chalk-muted tabular-nums sm:text-[0.8125rem]">
            <span>{players}</span>
            {s.cheapest !== null && <span>from {formatPrice(s.cheapest)}</span>}
          </span>
          {squad && (
            <span className={cn("mt-1 inline-flex items-center gap-1 text-[0.75rem] font-semibold tabular-nums", s.starting >= s.need && s.need > 0 ? "text-night-accent" : "text-chalk")}>
              {s.starting >= s.need && s.need > 0 && <Check className="size-3.5" />}
              {squad}
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
