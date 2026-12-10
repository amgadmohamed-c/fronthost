"use client";

import { ArrowLeftRight, ChevronLeft, Search, SearchX, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { swapBlockReason, useMyTeam } from "@/features/team";
import { cn } from "@/shared/lib/cn";
import { formatPrice } from "@/shared/lib/format";
import { Button, EmptyState, ErrorState, Sheet, TextField, buttonStyles } from "@/shared/ui";
import { LENS_ORDER, lensPlural, parseLens, type Lens } from "../domain/positions";
import type { Player, PlayerSort } from "../domain/types";
import { useDebouncedValue, usePlayers } from "../hooks/use-players";
import { DiamondRoster } from "./diamond-roster";
import { Dossier } from "./dossier";
import { RosterSkeleton } from "./market-skeleton";
import { PlayerDrawer } from "./player-drawer";
import { PlayerList } from "./player-list";
import { PositionPicker } from "./position-picker";
import { SelectStage } from "./select-stage";

const SORTS: { value: PlayerSort; label: string }[] = [
  { value: "ppg", label: "Pts/g" },
  { value: "price", label: "Salary" },
  { value: "rating", label: "Rating" },
  { value: "trend", label: "Rising" },
];
type View = "list" | "arena";
const VIEWS: { value: View; label: string }[] = [
  { value: "list", label: "List" },
  { value: "arena", label: "Showcase" },
];
const LIMIT = 50;
const parseSort = (v: string | null): PlayerSort | null => (SORTS.some((s) => s.value === v) ? (v as PlayerSort) : null);

const LG = "(min-width: 64rem)";
function useIsLg() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(LG);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(LG).matches,
    () => false,
  );
}

/**
 * The market. No `?position` = the squad board ("Who are we changing…"). `?position=DEF|…|ALL` = the player
 * list (or the showcase arena) with the sign sheet beside it. `?out=<id>` = replace mode for that squad player.
 * The URL keeps position, q, sort, p, view and out, so the screen survives navigation and can be shared.
 */
export function PlayerSelect({ leagueId }: { leagueId: string }) {
  const params = useSearchParams();
  const lens = parseLens(params.get("position"));
  const sort = parseSort(params.get("sort"));
  return lens ? (
    <LensRoster
      key={lens}
      leagueId={leagueId}
      lens={lens}
      initial={{ q: params.get("q") ?? "", sort: sort ?? "ppg", p: params.get("p"), out: params.get("out"), view: params.get("view") === "arena" ? "arena" : "list" }}
    />
  ) : (
    <PositionPicker leagueId={leagueId} sort={sort} />
  );
}

/** Huge name: as big as fits the arena width (container units), capped for short names. */
const nameSize = (name: string) => `${Math.min(21, 92 / (Math.max(3, name.length) * 0.66)).toFixed(2)}cqw`;

function LensRoster({ leagueId, lens, initial }: { leagueId: string; lens: Lens; initial: { q: string; sort: PlayerSort; p: string | null; out: string | null; view: View } }) {
  const router = useRouter();
  const pathname = usePathname();
  const isLg = useIsLg();

  const [search, setSearch] = useState(initial.q);
  const [searchOpen, setSearchOpen] = useState(!!initial.q);
  const [sort, setSort] = useState<PlayerSort>(initial.sort);
  const [view, setView] = useState<View>(initial.view);
  const [selectedId, setSelectedId] = useState<string | null>(initial.p);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [dir, setDir] = useState<1 | -1>(1);
  const [swaps, setSwaps] = useState(0);
  const [signs, setSigns] = useState(0);
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const q = useDebouncedValue(search, 250);
  const { data: team } = useMyTeam(leagueId);

  // replace mode: ?out=<squad player id> = "I'm looking for a replacement for this player".
  // A starter is replaced like for like, so the list is pinned to their line; the sub can be anyone.
  const outSlot = team?.slots.find((s) => s.player && s.player.id === initial.out) ?? null;
  const outPlayer = outSlot?.player ?? null;
  const replaceLens = outSlot?.role === "STARTER" && outPlayer ? outPlayer.position : null;
  const activeLens = replaceLens ?? lens;
  const plural = lensPlural(activeLens);

  const { data, isPending, isError, isFetching, refetch } = usePlayers(leagueId, { q, position: activeLens, sort, page: 1, limit: LIMIT });
  const items = data?.items ?? [];
  const cap = outPlayer && team ? team.budget.remaining + outPlayer.price : undefined;
  const ownedIds = new Set<string>(team?.slots.flatMap((s) => (s.player ? [s.player.id] : [])) ?? []);

  const index = Math.max(0, items.findIndex((p) => p.id === selectedId));
  const player = items[index];

  // filters + featured player live in the URL so the screen survives navigation and can be shared
  useEffect(() => {
    const next = new URLSearchParams({ position: activeLens });
    if (q) next.set("q", q);
    if (sort !== "ppg") next.set("sort", sort);
    if (selectedId) next.set("p", selectedId);
    if (view !== "list") next.set("view", view);
    if (initial.out) next.set("out", initial.out);
    router.replace(`${pathname}?${next}`, { scroll: false });
  }, [activeLens, q, sort, selectedId, view, initial.out, pathname, router]);

  const select = (i: number) => {
    const target = items[i];
    if (!target || i === index) return;
    setDir(i > index ? 1 : -1);
    setSwaps((n) => n + 1);
    setSelectedId(target.id);
  };
  const pick = (id: string) => {
    setSelectedId(id);
    if (!isLg) setSheetOpen(true);
  };

  const back = `${pathname}${sort !== "ppg" ? `?sort=${sort}` : ""}`;
  /** switch line in one tap (keeps sort, view and the replace target) instead of going back to the board */
  const goLens = (next: Lens) => {
    const p = new URLSearchParams({ position: next });
    if (sort !== "ppg") p.set("sort", sort);
    if (view !== "list") p.set("view", view);
    if (initial.out) p.set("out", initial.out);
    router.replace(`${pathname}?${p}`, { scroll: false });
  };
  const lensOptions = LENS_ORDER.map((l) => {
    const reason = replaceLens
      ? l === replaceLens
        ? null
        : "Same line only"
      : l !== "ALL" && outSlot?.player && team
        ? swapBlockReason(team, { ...outSlot, player: outSlot.player }, l)
        : null;
    return { value: l, label: l === "ALL" ? "All" : l, disabled: !!reason, hint: reason ?? undefined };
  });

  const dossier = player && (
    <Dossier
      key={player.id}
      leagueId={leagueId}
      player={player}
      team={team}
      initialOutId={outPlayer?.id}
      onDetails={() => setDrawerId(player.id)}
      onSigned={() => {
        setSigns((n) => n + 1);
        setSheetOpen(false);
      }}
    />
  );

  return (
    <section aria-labelledby="roster-title">
      <div className="night-stage relative overflow-hidden">
        {/* top bar: back, title, view, sort + search */}
        <div className="night-theme flex flex-wrap items-center gap-x-3 gap-y-3 px-4 pt-4 sm:px-6 lg:min-h-16 lg:pr-44">
          <Link
            href={back}
            className={cn(
              "inline-flex h-9 items-center gap-1 rounded-full border border-night-line pr-3.5 pl-2 font-display text-sm font-bold tracking-[0.06em] text-chalk uppercase transition-colors duration-(--dur-instant) hover:border-chalk-muted",
              "lg:absolute lg:top-5 lg:right-0 lg:z-20 lg:h-11 lg:rounded-none lg:border-0 lg:bg-night-accent lg:pr-6 lg:pl-8 lg:text-night lg:[clip-path:polygon(0_0,100%_0,100%_100%,0_100%,16px_50%)] lg:hover:bg-chalk",
            )}
          >
            <ChevronLeft aria-hidden className="size-4" />
            Squad<span className="sr-only"> board</span>
          </Link>
          <h1 id="roster-title" className="font-display text-[0.75rem] font-semibold tracking-[0.14em] text-night-accent uppercase">
            {plural}
            {data && <span className="text-muted"> · {data.total}</span>}
          </h1>
          <div className="flex basis-full flex-wrap items-center gap-2 sm:ml-auto sm:basis-auto sm:flex-nowrap">
            {searchOpen && (
              <TextField
                label={`Search ${plural.toLowerCase()}`}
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
              aria-label={searchOpen ? "Close search" : `Search ${plural.toLowerCase()}`}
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

        {/* line switcher, view toggle + replace banner: change line in one tap, no trip back to the board */}
        <div className="night-theme flex flex-col gap-3 px-4 pt-3 pb-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <Segmented label="Line" value={activeLens} options={lensOptions} onChange={goLens} />
            <Segmented label="View" value={view} options={VIEWS} onChange={setView} className="sm:ml-auto" />
          </div>
          {outPlayer && team && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border border-night-accent/40 bg-accent-soft px-3 py-2 text-sm">
              <ArrowLeftRight aria-hidden className="size-4 shrink-0 text-night-accent" />
              <span className="min-w-0 text-pretty">
                Replacing <strong>{outPlayer.name}</strong> ({outPlayer.position} · {formatPrice(outPlayer.price)}). Spend up to <strong className="tabular-nums">{formatPrice(cap!)}</strong>.{" "}
                {replaceLens
                  ? `Pick another ${outPlayer.position}; your ${team.rules.formation} shape keeps every starter in their own line.`
                  : "Your substitute can be any position."}
              </span>
              <Link href={`${pathname}?position=${activeLens}${sort !== "ppg" ? `&sort=${sort}` : ""}`} className="ml-auto font-semibold text-night-accent hover:underline">
                Stop replacing
              </Link>
            </div>
          )}
        </div>

        {isPending ? (
          <RosterSkeleton />
        ) : isError ? (
          <div className="night-theme p-4 sm:p-6">
            <ErrorState title={`${plural} didn't load`} message="Prices are safe; we just couldn't fetch them." onRetry={() => refetch()} />
          </div>
        ) : !player ? (
          <div className="night-theme p-4 sm:p-6">
            {q ? (
              <EmptyState
                icon={<SearchX />}
                title={`No ${plural.toLowerCase()} match “${q}”`}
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
                title={`No ${plural.toLowerCase()} on the market yet`}
                body="Your admin hasn't listed any for this season. Try another line."
                action={
                  <Link href={back} className={buttonStyles({ variant: "secondary" })}>
                    Back to your squad
                  </Link>
                }
              />
            )}
          </div>
        ) : (
          <div className={cn("transition-opacity duration-(--dur-quick) lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]", isFetching && "opacity-70")} aria-busy={isFetching}>
            <p className="sr-only" aria-live="polite">
              {data.total} {plural.toLowerCase()}. Showing {player.name}.
            </p>
            {view === "arena" ? (
              <>
                <Arena player={player} items={items} index={index} dir={dir} swaps={swaps} signs={signs} team={team} label={plural} onSelect={select} onOpen={setDrawerId} />
                <div className="night-theme px-4 pt-2 pb-6 sm:px-6 lg:border-l lg:border-night-line lg:py-6 lg:pr-8 lg:pl-7">{dossier}</div>
              </>
            ) : (
              <>
                <div className="night-theme px-1 pb-6 sm:px-3 lg:max-h-[46rem] lg:overflow-y-auto lg:pl-4">
                  <PlayerList items={items} selectedId={player.id} ownedIds={ownedIds} cap={cap} showPosition={activeLens === "ALL"} onSelect={pick} />
                </div>
                {isLg && <div className="night-theme border-l border-night-line py-6 pr-8 pl-7">{dossier}</div>}
              </>
            )}
          </div>
        )}
      </div>

      {/* below lg the sign sheet slides in over the list */}
      {view === "list" && !isLg && (
        <Sheet open={sheetOpen && !!player} onClose={() => setSheetOpen(false)} side="right" title={player?.name ?? "Player"} description={player ? "Sign or replace" : undefined}>
          <div className="night-theme -m-4 p-4">{dossier}</div>
        </Sheet>
      )}
      <PlayerDrawer leagueId={leagueId} playerId={drawerId} onClose={() => setDrawerId(null)} />
    </section>
  );
}

/** Showcase: huge name, the night-raised disc with the walk-out stage, diamond slots on its rim. */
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
        <p key={player.id} className="animate-rise truncate font-display leading-[0.84] font-bold tracking-[-0.045em] text-chalk uppercase" style={{ fontSize: nameSize(player.name) }}>
          {player.name}
        </p>
      </div>
      <div className="relative mt-3 lg:absolute lg:top-[19cqw] lg:left-[9cqw] lg:mt-0 lg:aspect-square lg:w-[88cqw]">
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

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; disabled?: boolean; hint?: string }[];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("scrollbar-none flex w-full gap-1 overflow-x-auto rounded-control bg-surface-hover p-1 sm:w-auto", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          disabled={o.disabled}
          title={o.hint}
          onClick={() => onChange(o.value)}
          className={cn(
            "h-8 min-w-0 flex-1 shrink-0 rounded-[9px] px-2 text-[0.8125rem] font-semibold transition-[background-color,color] duration-(--dur-quick) sm:min-w-12 sm:flex-none sm:px-3 sm:text-sm",
            value === o.value ? "bg-elevated text-fg" : "text-muted hover:text-fg",
            o.disabled && "cursor-not-allowed line-through opacity-40 hover:text-muted",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}