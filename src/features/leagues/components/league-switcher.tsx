"use client";

import { Check, ChevronsUpDown, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { Skeleton, TeamCrest } from "@/shared/ui";
import { useLeagues } from "../hooks/use-leagues";

/** Disclosure menu of the user's leagues. Escape / outside click closes; focus returns to trigger. */
export function LeagueSwitcher({ leagueId, compact = false }: { leagueId: string; compact?: boolean }) {
  const { data: leagues, isPending } = useLeagues();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const current = leagues?.find((l) => l.id === leagueId);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (isPending) return <Skeleton className={cn("h-11", compact ? "w-40" : "w-full")} />;

  return (
    <div ref={root} className={cn("relative", !compact && "w-full")}>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Current league: ${current?.name ?? "Unknown"}. Switch league`}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex min-w-0 items-center gap-2.5 rounded-control text-left transition-colors hover:bg-surface",
          compact ? "h-11 max-w-[60vw] pr-2 pl-1" : "h-14 w-full border border-line bg-surface/60 px-2.5",
        )}
      >
        {current && <TeamCrest code={current.code} color={current.color} className={compact ? "size-8" : "size-9"} />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{current?.name ?? "Choose league"}</span>
          {!compact && current && <span className="block text-[0.75rem] text-muted capitalize">{current.role.toLowerCase()}</span>}
        </span>
        <ChevronsUpDown aria-hidden className="size-4 shrink-0 text-muted" />
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute top-full left-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] animate-rise rounded-[16px] border border-line bg-elevated p-1.5 shadow-[0_12px_32px_-12px_rgb(17_22_19/0.18)]"
        >
          <p className="px-2.5 pt-1.5 pb-1 text-[0.75rem] font-medium tracking-[0.06em] text-muted uppercase">Your leagues</p>
          <ul>
            {leagues?.map((l) => (
              <li key={l.id}>
                <Link
                  href={`/leagues/${l.id}`}
                  onClick={() => setOpen(false)}
                  aria-current={l.id === leagueId ? "page" : undefined}
                  className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 hover:bg-surface"
                >
                  <TeamCrest code={l.code} color={l.color} className="size-8" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{l.name}</span>
                  {l.id === leagueId && <Check aria-label="Current" className="size-4 text-primary" />}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-1 border-t border-line pt-1">
            <Link
              href="/leagues/join"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-sm text-muted hover:bg-surface hover:text-fg"
            >
              <Plus aria-hidden className="size-4" /> Create or join a league
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
