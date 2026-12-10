"use client";

import { ArrowLeftRight, Armchair, Crown, Plus, Store } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMyTeam, type MyTeam, type Slot } from "@/features/team";
import { cn } from "@/shared/lib/cn";
import { formatPrice } from "@/shared/lib/format";
import { stagger } from "@/shared/motion";
import { lineLabel } from "@/shared/pitch";
import { EmptyState, ErrorState } from "@/shared/ui";
import { POSITION_META, POSITION_ORDER, summarizePositions, type PositionSummary } from "../domain/positions";
import type { PlayerSort, Position } from "../domain/types";
import { usePlayers } from "../hooks/use-players";
import { BudgetMeter } from "./budget-meter";
import { BoardSkeleton } from "./market-skeleton";

/** Angled corner, the same cut the dossier name bar uses. */
const CUT = "[clip-path:polygon(0_0,calc(100%-14px)_0,100%_14px,100%_100%,0_100%)]";

/**
 * Step 1 of the market, now a squad board: your team laid out line by line, each player a card that says
 * "Replace". Tap a player to find their replacement (any line, as long as the squad keeps a keeper and one
 * in every line), tap an empty seat to fill it, or browse a whole line / everyone from the strip below.
 * The formation in the header is the shape your squad resolves to, so it changes by itself as you swap.
 */
export function PositionPicker({ leagueId, sort }: { leagueId: string; sort: PlayerSort | null }) {
  const pathname = usePathname();
  const { data, isPending, isError, refetch } = usePlayers(leagueId, { position: "ALL", page: 1, limit: 50 });
  const { data: team, isPending: teamPending } = useMyTeam(leagueId);
  const summaries = summarizePositions(data?.items ?? [], team);
  const href = (position: string, out?: string) => {
    const q = new URLSearchParams({ position });
    if (sort && sort !== "ppg") q.set("sort", sort);
    if (out) q.set("out", out);
    return `${pathname}?${q}`;
  };

  return (
    <section aria-labelledby="picker-title" className="night-stage night-theme relative flex flex-col overflow-hidden px-4 pt-5 pb-7 sm:px-6 lg:px-8 lg:pt-7 lg:pb-9">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[0.75rem] font-semibold tracking-[0.14em] text-night-accent uppercase">Player market</p>
          <h1 id="picker-title" className="mt-1 font-display text-[clamp(1.75rem,5vw,2.75rem)] leading-none font-bold tracking-[-0.03em] italic">
            Who are we changing<span className="text-night-accent">…</span>
          </h1>
          <p className="mt-2 max-w-prose text-sm text-muted">
            Tap a starter to replace them with another player in the same line, or the sub with anyone. Your {team?.rules.formation ?? "1-2-1"} shape stays fixed.
          </p>
        </div>
        <BudgetMeter team={team} pending={teamPending} />
      </header>

      <div className="mt-7 sm:mt-9">
        {isPending || teamPending ? (
          <BoardSkeleton />
        ) : isError ? (
          <ErrorState title="The market didn't load" message="Prices are safe; we just couldn't fetch them." onRetry={() => refetch()} />
        ) : !data.total ? (
          <EmptyState icon={<Store />} title="The market opens soon" body="Your admin hasn't published player salaries for this season yet." />
        ) : (
          <>
            {team ? <SquadBoard team={team} href={href} /> : <NoTeam leagueId={leagueId} />}

            <h2 className="mt-9 flex items-center gap-4 text-[0.75rem] font-semibold tracking-[0.14em] text-chalk-muted uppercase">
              <span>Browse the market</span>
              <span aria-hidden className="h-px flex-1 bg-night-line" />
            </h2>
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <li className="animate-rise stagger" style={stagger(0)}>
                <BrowseTile href={href("ALL")} title="Everyone" meta={`${data.total} players`} code="ALL" primary />
              </li>
              {summaries.map((s, i) => (
                <li key={s.position} className="animate-rise stagger" style={stagger(i + 1)}>
                  <BrowseTile href={href(s.position)} title={POSITION_META[s.position].plural} meta={tileMeta(s)} code={s.position} note={team ? `${s.starting}/${s.need} start${s.onBench ? " · sub" : ""}` : undefined} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

const tileMeta = (s: PositionSummary) => `${s.count} · ${s.cheapest !== null ? `from ${formatPrice(s.cheapest)}` : "none listed"}`;

function NoTeam({ leagueId }: { leagueId: string }) {
  return (
    <div className="flex flex-col items-start gap-3 border border-dashed border-night-line p-5 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted">You don&apos;t have a squad in this league yet. Create your team, then sign from here.</p>
      <Link href={`/leagues/${leagueId}/team`} className="inline-flex h-10 items-center bg-night-accent px-5 font-display text-sm font-bold tracking-[0.06em] text-night uppercase hover:bg-chalk">
        Create your team
      </Link>
    </div>
  );
}

/** Starters per line in pitch order, then the bench; every seat is a link. */
function SquadBoard({ team, href }: { team: MyTeam; href: (position: string, out?: string) => string }) {
  const starters = team.slots.filter((s) => s.role === "STARTER");
  const bench = team.slots.filter((s) => s.role === "SUB");
  let n = 0;
  return (
    <div className="space-y-5">
      {POSITION_ORDER.map((line) => {
        const seats = starters.filter((s) => s.position === line);
        return (
          <section key={line} aria-label={lineLabel[line]} className="grid gap-3 sm:grid-cols-[4.5rem_minmax(0,1fr)]">
            <h3 className="flex items-baseline gap-2 sm:block">
              <span className="font-display text-3xl leading-none font-bold tracking-[-0.04em] text-night-line italic sm:text-4xl">{line}</span>
              <span className="text-[0.6875rem] font-semibold tracking-[0.1em] text-chalk-muted uppercase sm:mt-1 sm:block">{lineLabel[line]}</span>
            </h3>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-2">
              {seats.map((slot) => (
                <li key={slot.id} className="animate-rise stagger" style={stagger(n++)}>
                  <SeatCard slot={slot} captain={slot.player?.id === team.captainId} href={slot.player ? href(slot.player.position, slot.player.id) : href(line)} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {bench.length > 0 && (
        <section aria-label="Bench" className="grid gap-3 sm:grid-cols-[4.5rem_minmax(0,1fr)]">
          <h3 className="flex items-baseline gap-2 sm:block">
            <Armchair aria-hidden className="size-6 text-night-line sm:size-7" />
            <span className="text-[0.6875rem] font-semibold tracking-[0.1em] text-chalk-muted uppercase sm:mt-1 sm:block">Bench</span>
          </h3>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] gap-2">
            {bench.map((slot) => (
              <li key={slot.id} className="animate-rise stagger" style={stagger(n++)}>
                <SeatCard slot={slot} captain={false} href={slot.player ? href("ALL", slot.player.id) : href("ALL")} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function SeatCard({ slot, captain, href }: { slot: Slot; captain: boolean; href: string }) {
  const p = slot.player;
  if (!p) {
    const line = slot.position;
    return (
      <Link
        href={href}
        aria-label={line ? `Empty ${lineLabel[line].toLowerCase()} seat, sign one` : "Empty bench seat, sign anyone"}
        className="group flex min-h-24 flex-col items-center justify-center gap-1 border border-dashed border-night-line p-3 text-chalk-muted transition-colors duration-(--dur-instant) hover:border-night-accent hover:text-night-accent focus-visible:border-night-accent focus-visible:outline-none"
      >
        <Plus aria-hidden className="size-5" />
        <span className="text-[0.75rem] font-semibold tracking-[0.08em] uppercase">{line ? `Sign ${line}` : "Sign a sub"}</span>
      </Link>
    );
  }
  return (
    <Link
      href={href}
      aria-label={`Replace ${p.name}, ${lineLabel[p.position]}, ${formatPrice(p.price)}${captain ? ", captain" : ""}`}
      className={cn("group flex min-h-24 flex-col justify-between border border-night-line bg-night-raised p-3 transition-colors duration-(--dur-instant) hover:border-night-accent focus-visible:border-night-accent focus-visible:outline-none", CUT)}
    >
      <span className="flex items-center justify-between text-[0.6875rem] font-semibold tracking-[0.1em] text-chalk-muted uppercase">
        <span>
          {p.position}
          {slot.role === "SUB" && " · sub"}
        </span>
        {captain && <Crown aria-hidden className="size-3.5 text-night-accent" />}
      </span>
      <span className="mt-1 truncate font-display text-lg leading-tight font-bold tracking-[0.01em] text-chalk uppercase">{p.name}</span>
      <span className="mt-1 flex items-center justify-between text-[0.8125rem] tabular-nums">
        <span className="text-chalk-muted">{formatPrice(p.price)}</span>
        <span className="inline-flex items-center gap-1 font-semibold text-night-accent group-hover:underline">
          <ArrowLeftRight aria-hidden className="size-3.5" /> Replace
        </span>
      </span>
    </Link>
  );
}

function BrowseTile({ href, title, meta, code, note, primary }: { href: string; title: string; meta: string; code: Position | "ALL"; note?: string; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative flex h-full min-h-24 flex-col justify-end overflow-hidden border p-3 transition-colors duration-(--dur-instant) focus-visible:outline-none",
        primary ? "border-night-accent bg-night-accent text-night" : "border-night-line bg-night-raised text-chalk hover:border-chalk-muted focus-visible:border-night-accent",
      )}
    >
      <span aria-hidden className={cn("absolute top-1 right-2 font-display text-5xl leading-none font-bold tracking-[-0.05em] italic", primary ? "text-night/20" : "text-night-line")}>
        {code}
      </span>
      <span className="font-display text-lg leading-none font-bold tracking-[-0.01em]">{title}</span>
      <span className={cn("mt-1 text-[0.75rem] tabular-nums", primary ? "text-night/80" : "text-chalk-muted")}>{meta}</span>
      {note && <span className="mt-0.5 text-[0.75rem] font-semibold text-night-accent tabular-nums">{note}</span>}
    </Link>
  );
}