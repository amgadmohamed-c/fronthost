"use client";

import { ChevronLeft, Search, SearchX, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useMyTeam } from "@/features/team";
import { cn } from "@/shared/lib/cn";
import { Button, EmptyState, ErrorState, TextField, buttonStyles } from "@/shared/ui";
import { parsePosition, POSITION_META } from "../domain/positions";
import type { Player, PlayerSort, Position } from "../domain/types";
import { useDebouncedValue, usePlayers } from "../hooks/use-players";
import { DiamondRoster } from "./diamond-roster";
import { Dossier } from "./dossier";
import { RosterSkeleton } from "./market-skeleton";
import { PlayerDrawer } from "./player-drawer";
import { PositionPicker } from "./position-picker";
import { SelectStage } from "./select-stage";

const SORTS: { value: PlayerSort; label: string }[] = [
  { value: "ppg", label: "Pts/g" },
  { value: "price", label: "Salary" },
  { value: "rating", label: "Rating" },
  { value: "trend", label: "Rising" },
];
const LIMIT = 50;
const parseSort = (v: string | null): PlayerSort | null => (SORTS.some((s) => s.value === v) ? (v as PlayerSort) : null);

/**
 * The market as a game menu. No `?position` = step 1, the "Choose your line…" picker.
 * `?position=GK` = step 2, that line's players on the arena + dossier. URL keeps position, q, sort, p.
 */
export function PlayerSelect({ leagueId }: { leagueId: string }) {
  const params = useSearchParams();
  const position = parsePosition(params.get("position"));
  const sort = parseSort(params.get("sort"));
  return position ? (
    <PositionRoster key={position} leagueId={leagueId} position={position} initial={{ q: params.get("q") ?? "", sort: sort ?? "ppg", p: params.get("p") }} />
  ) : (
    <PositionPicker leagueId={leagueId} sort={sort} />
  );
}

/** Huge name: as big as fits the arena width (container units), capped for short names. */
const nameSize = (name: string) => `${Math.min(21, 92 / (Math.max(3, name.length) * 0.66)).toFixed(2)}cqw`;

function PositionRoster({ leagueId, position, initial }: { leagueId: string; position: Position; initial: { q: string; sort: PlayerSort; p: string | null } }) {
  const router = useRouter();
  const pathname = usePathname();
  const meta = POSITION_META[position];

  const [search, setSearch] = useState(initial.q);
  const [searchOpen, setSearchOpen] = useState(!!initial.q);
  const [sort, setSort] = useState<PlayerSort>(initial.sort);
  const [selectedId, setSelectedId] = useState<string | null>(initial.p);
  const [dir, setDir] = useState<1 | -1>(1);
  const [swaps, setSwaps] = useState(0);
  const [signs, setSigns] = useState(0);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const q = useDebouncedValue(search, 250);

  const { data, isPending, isError, isFetching, refetch } = usePlayers(leagueId, { q, position, sort, page: 1, limit: LIMIT });
  const { data: team } = useMyTeam(leagueId);
  const items = data?.items ?? [];
  const index = Math.max(0, items.findIndex((p) => p.id === selectedId));
  const player = items[index];

  // filters + featured player live in the URL so the screen survives navigation and can be shared
  useEffect(() => {
    const next = new URLSearchParams({ position });
    if (q) next.set("q", q);
    if (sort !== "ppg") next.set("sort", sort);
    if (selectedId) next.set("p", selectedId);
    router.replace(`${pathname}?${next}`, { scroll: false });
  }, [position, q, sort, selectedId, pathname, router]);

  const select = (i: number) => {
    const target = items[i];
    if (!target || i === index) return;
    setDir(i > index ? 1 : -1);
    setSwaps((n) => n + 1);
    setSelectedId(target.id);
  };
  const back = `${pathname}${sort !== "ppg" ? `?sort=${sort}` : ""}`;

  return (
    <section aria-labelledby="roster-title">
      <div className="night-stage relative overflow-hidden">
        {/* top bar: back, title, sort + search */}
        <div className="night-theme flex flex-wrap items-center gap-x-3 gap-y-3 px-4 pt-4 sm:px-6 lg:min-h-16 lg:pr-44">
          <Link
            href={back}
            className={cn(
              "inline-flex h-9 items-center gap-1 rounded-full border border-night-line pr-3.5 pl-2 font-display text-sm font-bold tracking-[0.06em] text-chalk uppercase transition-colors duration-(--dur-instant) hover:border-chalk-muted",
              "lg:absolute lg:top-5 lg:right-0 lg:z-20 lg:h-11 lg:rounded-none lg:border-0 lg:bg-night-accent lg:pr-6 lg:pl-8 lg:text-night lg:[clip-path:polygon(0_0,100%_0,100%_100%,0_100%,16px_50%)] lg:hover:bg-chalk",
            )}
          >
            <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1 hidden h-px bg-night/30 lg:block" />
            <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-1 hidden h-px bg-night/30 lg:block" />
            <ChevronLeft aria-hidden className="size-4" />
            Back<span className="sr-only"> to positions</span>
          </Link>
          <h1 id="roster-title" className="font-display text-[0.75rem] font-semibold tracking-[0.14em] text-night-accent uppercase">
            {meta.plural}
            {data && <span className="text-muted"> · {data.total}</span>}
          </h1>
          <div className="flex basis-full flex-wrap items-center gap-2 sm:ml-auto sm:basis-auto sm:flex-nowrap">
            {searchOpen && (
              <TextField
                label={`Search ${meta.plural.toLowerCase()}`}
                hideLabel
                type="search"
                placeholder="Search by name"
                leadingIcon={<Search />}
                value={search}
                autoFocus
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setSearch("");
                    setSearchOpen(false);
                  }
                }}
                className="order-first basis-full animate-fade sm:order-none sm:basis-auto sm:w-56 [&_input]:h-10"
              />
            )}
            <button
              type="button"
              aria-label={searchOpen ? "Close search" : `Search ${meta.plural.toLowerCase()}`}
              aria-expanded={searchOpen}
              onClick={() => {
                if (searchOpen) setSearch("");
                setSearchOpen((o) => !o);
              }}
              className={buttonStyles({ variant: "secondary", size: "icon", className: "size-10" })}
            >
              {searchOpen ? <X aria-hidden className="size-4" /> : <Search aria-hidden className="size-4" />}
            </button>
            <div className="min-w-0 flex-1 sm:flex-none">
              <Segmented label="Sort by" value={sort} options={SORTS} onChange={setSort} />
            </div>
          </div>
        </div>

        {isPending ? (
          <RosterSkeleton />
        ) : isError ? (
          <div className="night-theme p-4 sm:p-6">
            <ErrorState title={`${meta.plural} didn't load`} message="Prices are safe; we just couldn't fetch them." onRetry={() => refetch()} />
          </div>
        ) : !player ? (
          <div className="night-theme p-4 sm:p-6">
            {q ? (
              <EmptyState
                icon={<SearchX />}
                title={`No ${meta.plural.toLowerCase()} match “${q}”`}
                body="Try a different name, or clear the search."
                action={
                  <Button variant="secondary" onClick={() => setSearch("")}>
                    Clear search
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<Users />}
                title={`No ${meta.plural.toLowerCase()} on the market yet`}
                body="Your admin hasn't listed any for this season. Try another line."
                action={
                  <Link href={back} className={buttonStyles({ variant: "secondary" })}>
                    Choose another line
                  </Link>
                }
              />
            )}
          </div>
        ) : (
          <div className={cn("transition-opacity duration-(--dur-quick) lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]", isFetching && "opacity-70")} aria-busy={isFetching}>
            <p className="sr-only" aria-live="polite">
              {data.total} {meta.plural.toLowerCase()}. Showing {player.name}.
            </p>
            <Arena
              player={player}
              items={items}
              index={index}
              dir={dir}
              swaps={swaps}
              signs={signs}
              team={team}
              label={meta.plural}
              onSelect={select}
              onOpen={setDrawerId}
            />
            <div className="night-theme px-4 pt-2 pb-6 sm:px-6 lg:border-l lg:border-night-line lg:py-6 lg:pr-8 lg:pl-7">
              <Dossier key={player.id} leagueId={leagueId} player={player} team={team} onDetails={() => setDrawerId(player.id)} onSigned={() => setSigns((n) => n + 1)} />
            </div>
          </div>
        )}
      </div>

      <PlayerDrawer leagueId={leagueId} playerId={drawerId} onClose={() => setDrawerId(null)} />
    </section>
  );
}

/** Left half: huge name, the night-raised disc with the walk-out stage, diamond slots on its rim. */
function Arena({
  player,
  items,
  index,
  dir,
  swaps,
  signs,
  team,
  label,
  onSelect,
  onOpen,
}: {
  player: Player;
  items: Player[];
  index: number;
  dir: 1 | -1;
  swaps: number;
  signs: number;
  team: ReturnType<typeof useMyTeam>["data"];
  label: string;
  onSelect: (i: number) => void;
  onOpen: (id: string) => void;
}) {
  return (
    <div className="@container relative overflow-hidden lg:aspect-[10/11]">
      <div aria-hidden className="pointer-events-none relative z-10 px-4 pt-4 sm:px-6 lg:absolute lg:inset-x-0 lg:top-0 lg:pt-5">
        <p
          key={player.id}
          className="animate-rise truncate font-display leading-[0.84] font-bold tracking-[-0.045em] text-chalk uppercase"
          style={{ fontSize: nameSize(player.name) }}
        >
          {player.name}
        </p>
      </div>
      <div className="relative mt-3 lg:absolute lg:top-[19cqw] lg:left-[9cqw] lg:mt-0 lg:aspect-square lg:w-[88cqw]">
        {/* disc: a top arc on mobile, the full plate on lg */}
        <span aria-hidden className="absolute top-4 left-1/2 aspect-square w-[160%] -translate-x-1/2 rounded-full bg-night-raised shadow-[0_0_0_10px_var(--color-night),0_0_0_11px_var(--color-night-line)] sm:w-[130%] lg:inset-0 lg:top-0 lg:left-0 lg:w-full lg:translate-x-0" />
        <SelectStage
          player={player}
          index={index}
          total={items.length}
          dir={dir}
          swapCount={swaps}
          signCount={signs}
          onStep={(d) => onSelect(index + d)}
          className="aspect-[4/3] sm:aspect-[16/10] lg:absolute lg:inset-x-[5%] lg:top-[19%]"
        />
        <DiamondRoster items={items} index={index} team={team} label={label} onSelect={onSelect} onOpen={onOpen} className="lg:absolute lg:inset-0" />
      </div>
    </div>
  );
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="scrollbar-none flex w-full gap-1 overflow-x-auto rounded-control bg-surface-hover p-1 sm:w-auto">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-8 min-w-0 flex-1 shrink-0 rounded-[9px] px-2 text-[0.8125rem] font-semibold sm:min-w-12 sm:px-3 sm:text-sm transition-[background-color,color] duration-(--dur-quick) sm:flex-none",
            value === o.value ? "bg-elevated text-fg" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
