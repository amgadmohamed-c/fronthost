"use client";

import { Check } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { formatPrice } from "@/shared/lib/format";
import { formatPpg, type Player } from "../domain/types";
import { PlayerStatusBadge, PriceChange } from "./player-bits";

/**
 * Every player on one scrollable list (render inside `.night-theme`): position, name, form, rating, salary.
 * Click or Enter picks the player for the sheet beside it; ↑ / ↓ move through the list.
 * `cap` is the most you can spend in replace mode: dearer players are marked instead of hidden.
 */
export function PlayerList({
  items,
  selectedId,
  ownedIds,
  cap,
  showPosition,
  onSelect,
}: {
  items: Player[];
  selectedId: string | null;
  ownedIds: Set<string>;
  cap?: number;
  showPosition: boolean;
  onSelect: (id: string) => void;
}) {
  const move = (e: React.KeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const rows = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("button[data-row]"));
    const at = rows.findIndex((r) => r === document.activeElement);
    const next = rows[Math.max(0, Math.min(rows.length - 1, at + (e.key === "ArrowDown" ? 1 : -1)))];
    if (!next) return;
    e.preventDefault();
    next.focus();
  };

  return (
    <div>
      <div aria-hidden className="grid grid-cols-[2.5rem_minmax(0,1fr)_3.5rem_4.5rem] items-center gap-x-3 border-b border-night-line px-3 pb-2 text-[0.6875rem] font-semibold tracking-[0.12em] text-chalk-muted uppercase sm:grid-cols-[2.5rem_minmax(0,1fr)_3.5rem_3rem_5.5rem_4.5rem]">
        <span>{showPosition ? "Pos" : ""}</span>
        <span>Player</span>
        <span className="text-right">Pts/g</span>
        <span className="hidden text-right sm:block">Rtg</span>
        <span className="hidden text-right sm:block">Change</span>
        <span className="text-right">Salary</span>
      </div>
      <ul onKeyDown={move} className="divide-y divide-night-line/60">
        {items.map((p) => {
          const on = p.id === selectedId;
          const owned = ownedIds.has(p.id);
          const over = cap !== undefined && p.price > cap + 1e-9;
          return (
            <li key={p.id}>
              <button
                type="button"
                data-row
                aria-pressed={on}
                aria-label={`${p.name}, ${p.position}, rating ${p.rating.toFixed(1)}, ${formatPrice(p.price)}${owned ? ", in your squad" : ""}${over ? ", over your budget for this swap" : ""}`}
                onClick={() => onSelect(p.id)}
                className={cn(
                  "grid min-h-14 w-full grid-cols-[2.5rem_minmax(0,1fr)_3.5rem_4.5rem] items-center gap-x-3 border-l-2 px-3 py-2 text-left transition-colors duration-(--dur-instant) focus-visible:bg-night-raised focus-visible:outline-none sm:grid-cols-[2.5rem_minmax(0,1fr)_3.5rem_3rem_5.5rem_4.5rem]",
                  on ? "border-l-night-accent bg-night-raised" : "border-l-transparent hover:bg-night-raised/60",
                  over && !on && "opacity-55",
                )}
              >
                <span aria-hidden className={cn("flex h-6 w-9 items-center justify-center border font-display text-[0.6875rem] font-bold", on ? "border-night-accent text-night-accent" : "border-night-line text-chalk-muted")}>
                  {p.position}
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-display text-base font-bold tracking-[0.01em] uppercase">{p.name}</span>
                    {owned && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 text-[0.6875rem] font-semibold text-night-accent">
                        <Check aria-hidden className="size-3" /> Yours
                      </span>
                    )}
                  </span>
                  {(p.status !== "AVAILABLE" || over) && (
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[0.75rem] text-amber-ink">
                      <PlayerStatusBadge status={p.status} />
                      {over && <span>Over budget</span>}
                    </span>
                  )}
                </span>
                <span className="text-right font-display text-sm font-semibold tabular-nums">{formatPpg(p.pointsPerGame)}</span>
                <span className="hidden text-right font-display text-sm font-semibold tabular-nums sm:block">{p.rating.toFixed(1)}</span>
                <span className="hidden justify-end sm:flex">
                  <PriceChange value={p.priceChange} />
                </span>
                <span className="text-right font-display text-sm font-bold tabular-nums">{formatPrice(p.price)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}