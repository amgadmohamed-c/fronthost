import { ChevronDown, ChevronUp, Minus, Sparkle } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { rankMove, type Standing } from "../domain/types";

export function RankMovement({ standing }: { standing: Standing }) {
  const move = rankMove(standing);
  const diff = standing.previousRank === null ? 0 : Math.abs(standing.previousRank - standing.rank);
  const map = {
    up: { Icon: ChevronUp, text: `${diff}`, sr: `Up ${diff} place${diff === 1 ? "" : "s"}`, cls: "text-primary" },
    down: { Icon: ChevronDown, text: `${diff}`, sr: `Down ${diff} place${diff === 1 ? "" : "s"}`, cls: "text-danger" },
    same: { Icon: Minus, text: "", sr: "No change", cls: "text-subtle" },
    new: { Icon: Sparkle, text: "New", sr: "New entry", cls: "text-primary" },
  }[move];
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[0.8125rem] font-semibold tabular-nums", map.cls)}>
      <map.Icon aria-hidden className="size-4" />
      <span aria-hidden>{map.text}</span>
      <span className="sr-only">{map.sr}</span>
    </span>
  );
}

const medal: Record<number, string> = { 1: "#A07A14", 2: "#68737D", 3: "#9A5B2E" };

/** Rank numeral; top three get a restrained medal ring (plus the numeral, so not colour-only). */
export function RankMark({ rank, size = "md" }: { rank: number; size?: "md" | "lg" }) {
  const color = medal[rank];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold tabular-nums",
        size === "lg" ? "size-11 text-xl" : "size-9 text-base",
        color ? "border-2" : "text-muted",
      )}
      style={color ? { borderColor: color, color, background: `${color}14` } : undefined}
    >
      <span className="sr-only">Rank </span>
      {rank}
    </span>
  );
}
