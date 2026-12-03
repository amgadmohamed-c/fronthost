"use client";

import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { MyTeam } from "@/features/team";
import { cn } from "@/shared/lib/cn";
import { formatPrice } from "@/shared/lib/format";
import { lineLabel } from "@/shared/pitch";
import { arcSlots } from "../domain/arc";
import type { Player } from "../domain/types";

const WINDOW = 5;
const STEP = 0.31; // radians between slots on the rim
const LG = "(min-width: 64rem)";
/** Window slots + one chevron at each end, top to bottom along the left rim. */
const SLOTS = arcSlots(WINDOW + 2, 0.5, STEP * (WINDOW + 1));

const pos = (i: number): CSSProperties => {
  const s = SLOTS[i]!;
  return { ["--x" as string]: `${(s.x * 100).toFixed(2)}%`, ["--y" as string]: `${(s.y * 100).toFixed(2)}%` };
};

/**
 * The roster as diamond slots: a single-select listbox. On lg the slots ride the arena disc's left rim,
 * five at a time (chevrons / wheel scroll the window); below lg they are a horizontal scroll row.
 * Arrows / Home / End move, Enter or Space opens details.
 */
export function DiamondRoster({
  items,
  index,
  team,
  label,
  onSelect,
  onOpen,
  className,
}: {
  items: Player[];
  index: number;
  team: MyTeam | null | undefined;
  label: string;
  onSelect: (i: number) => void;
  onOpen: (id: string) => void;
  className?: string;
}) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const owned = new Set(team?.slots.flatMap((s) => (s.player ? [s.player.id] : [])) ?? []);
  const maxStart = Math.max(0, items.length - WINDOW);
  const clamp = (s: number) => Math.max(0, Math.min(maxStart, s));

  // the window follows the selection (adjusted during render, no effect flash)
  const [start, setStart] = useState(() => clamp(index - 2));
  const [seen, setSeen] = useState(index);
  if (seen !== index) {
    setSeen(index);
    if (index < start || index >= start + WINDOW) setStart(clamp(index - 2));
  }
  const offset = Math.floor((WINDOW - Math.min(WINDOW, items.length)) / 2);
  const inWindow = (i: number) => i >= start && i < start + WINDOW;
  const focusIndex = inWindow(index) ? index : start;

  useEffect(() => {
    // keep keyboard focus on the selected slot; scroll the mobile row only (not the page)
    const el = refs.current[index];
    const row = box.current;
    if (!el || !row) return;
    if (row.contains(document.activeElement)) el.focus({ preventScroll: true });
    if (row.scrollWidth > row.clientWidth) {
      const left = el.offsetLeft - row.offsetLeft;
      if (left < row.scrollLeft + 16) row.scrollTo({ left: Math.max(0, left - 16) });
      else if (left + el.offsetWidth > row.scrollLeft + row.clientWidth - 16) row.scrollTo({ left: left + el.offsetWidth - row.clientWidth + 16 });
    }
  }, [index]);

  // wheel scrolls the rim window (lg only, and only when there is more than one window)
  useEffect(() => {
    const row = box.current;
    if (!row || items.length <= WINDOW) return;
    let last = 0;
    const onWheel = (e: WheelEvent) => {
      if (!window.matchMedia(LG).matches || Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      const now = performance.now();
      if (now - last < 140) return;
      last = now;
      setStart((s) => Math.max(0, Math.min(items.length - WINDOW, s + Math.sign(e.deltaY))));
    };
    row.addEventListener("wheel", onWheel, { passive: false });
    return () => row.removeEventListener("wheel", onWheel);
  }, [items.length]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: items.length - 1 };
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return onOpen(items[index]!.id);
    }
    const next = moves[e.key];
    if (next === undefined) return;
    e.preventDefault();
    onSelect(Math.max(0, Math.min(items.length - 1, next)));
  };

  const scrollable = items.length > WINDOW;
  const chevron = "absolute z-10 hidden size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-night-line bg-night text-chalk transition-[background-color,opacity] duration-(--dur-instant) hover:bg-night-raised disabled:opacity-30 lg:flex";

  return (
    <div className={cn("relative lg:pointer-events-none", className)}>
      <p id="roster-label" className="px-4 pt-3 text-[0.6875rem] font-semibold tracking-[0.14em] text-chalk-muted uppercase sm:px-6 lg:sr-only">
        {label} · {items.length}
      </p>
      <div
        ref={box}
        role="listbox"
        aria-labelledby="roster-label"
        onKeyDown={onKeyDown}
        className="scrollbar-none flex snap-x scroll-px-4 gap-1.5 overflow-x-auto px-4 pt-2 pb-4 sm:scroll-px-6 sm:px-6 lg:absolute lg:inset-0 lg:block lg:overflow-visible lg:p-0"
      >
        {items.map((p, i) => {
          const on = i === index;
          const visible = inWindow(i);
          return (
            <div
              key={p.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              role="option"
              aria-selected={on}
              aria-posinset={i + 1}
              aria-setsize={items.length}
              aria-label={`${p.name}, ${lineLabel[p.position]}, rating ${p.rating.toFixed(1)}, ${formatPrice(p.price)}${owned.has(p.id) ? ", in your squad" : ""}`}
              tabIndex={i === focusIndex ? 0 : -1}
              onClick={() => onSelect(i)}
              onDoubleClick={() => onOpen(p.id)}
              style={visible ? pos(i - start + offset + 1) : undefined}
              className={cn(
                "group/d relative flex size-14 shrink-0 cursor-pointer snap-start items-center justify-center outline-none focus-visible:outline-none lg:pointer-events-auto",
                visible ? "lg:absolute lg:top-(--y) lg:left-(--x) lg:-translate-x-1/2 lg:-translate-y-1/2" : "lg:hidden",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "absolute inset-2 rotate-45 border transition-[background-color,border-color,box-shadow,scale] duration-(--dur-quick) ease-out-expo",
                  "group-focus-visible/d:shadow-[0_0_0_3px_var(--color-night),0_0_0_5px_var(--color-night-accent)]",
                  on ? "scale-110 border-night-accent bg-night-accent" : "border-night-line bg-night group-hover/d:border-chalk-muted",
                )}
              />
              <span aria-hidden className={cn("relative flex flex-col items-center leading-none", on ? "text-night" : "text-chalk")}>
                <span className="font-display text-[0.8125rem] font-bold">{p.name.slice(0, 2).toUpperCase()}</span>
                <span className={cn("mt-0.5 text-[0.625rem] font-semibold tabular-nums", !on && "text-chalk-muted")}>{p.rating.toFixed(1)}</span>
              </span>
              {owned.has(p.id) && (
                <span aria-hidden className="absolute top-0 right-0 flex size-4 items-center justify-center rounded-full bg-night-accent text-night shadow-[0_0_0_2px_var(--color-night)]">
                  <Check className="size-2.5" strokeWidth={3} />
                </span>
              )}
            </div>
          );
        })}
      </div>
      {scrollable && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            disabled={start <= 0}
            onClick={() => setStart((s) => clamp(s - 1))}
            className={cn(chevron, "pointer-events-auto")}
            style={{ left: `${SLOTS[0]!.x * 100}%`, top: `${SLOTS[0]!.y * 100}%` }}
          >
            <ChevronUp className="size-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            disabled={start >= maxStart}
            onClick={() => setStart((s) => clamp(s + 1))}
            className={cn(chevron, "pointer-events-auto")}
            style={{ left: `${SLOTS[WINDOW + 1]!.x * 100}%`, top: `${SLOTS[WINDOW + 1]!.y * 100}%` }}
          >
            <ChevronDown className="size-4" />
          </button>
        </>
      )}
    </div>
  );
}
