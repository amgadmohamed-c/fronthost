"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { useReducedMotion } from "@/shared/motion";
import { lineLabel } from "@/shared/pitch";
import { PlayerCard } from "@/shared/ui";
import { toPlayerCard, type Player } from "../domain/types";
import type { StageSignals } from "./stage-rive";

const StageRive = dynamic(() => import("./stage-rive"), { ssr: false, loading: () => null });

/** Static twin of the Rive platform (night palette, same as rive/market-stage) (reduced motion, loading, or load failure). */
function StageFallback({ position, rating }: { position: string; rating: number }) {
  return (
    <div aria-hidden className="absolute inset-0">
      <p className="absolute inset-x-0 top-[13%] text-center font-display text-[12cqw] leading-none font-bold tracking-[-0.03em] whitespace-nowrap text-night-line">
        {position}
      </p>
      <svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 size-full">
        <g transform="translate(320 318) scale(1 0.24)">
          <circle r="235" fill="none" stroke="var(--color-night-line)" strokeWidth="9" />
          <circle r="235" fill="none" stroke="var(--color-night-accent)" strokeWidth="9" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - rating / 10} transform="rotate(135)" />
          <circle r="180" fill="var(--color-night)" stroke="var(--color-night-line)" strokeWidth="3" />
          <circle r="75" fill="none" stroke="var(--color-night-line)" strokeWidth="3" />
          <path d="M-176 0H176" stroke="var(--color-night-line)" strokeWidth="3" />
        </g>
        <ellipse cx="320" cy="316" rx="85" ry="15" fill="black" fillOpacity="0.3" />
      </svg>
    </div>
  );
}

/**
 * Featured player on the walk-out platform. Rive draws the platform, rating ring, ghost position word,
 * swap whip and signing burst; the PlayerCard is HTML on top. Swipe sideways or use the arrows.
 */
export function SelectStage({
  player,
  index,
  total,
  dir,
  swapCount,
  signCount,
  onStep,
  className,
}: {
  player: Player;
  index: number;
  total: number;
  dir: 1 | -1;
  swapCount: number;
  signCount: number;
  onStep: (delta: 1 | -1) => void;
  /** sizing (aspect / position) comes from the arena */
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [rive, setRive] = useState<"loading" | "ready" | "failed">("loading");
  const onReady = useCallback(() => setRive("ready"), []);
  const onError = useCallback(() => setRive("failed"), []);
  const riveOn = !reduced && rive !== "failed";
  const position = lineLabel[player.position].toUpperCase();
  const signals: StageSignals = { position, rating: player.rating, swap: { n: swapCount, dir }, sign: signCount };

  // swipe: horizontal drag past 48px steps the roster
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);

  return (
    <div
      className={cn("@container relative touch-pan-y overflow-hidden select-none", className)}
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
      }}
      onPointerUp={(e) => {
        const s = swipe.current;
        swipe.current = null;
        if (!s || s.id !== e.pointerId) return;
        const dx = e.clientX - s.x;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - s.y)) onStep(dx < 0 ? 1 : -1);
      }}
      onPointerCancel={() => (swipe.current = null)}
    >
      {(!riveOn || rive !== "ready") && <StageFallback position={position} rating={player.rating} />}
      {riveOn && (
        <div className={cn("absolute inset-0 transition-opacity duration-(--dur-standard)", rive === "ready" ? "opacity-100" : "opacity-0")}>
          <StageRive signals={signals} onReady={onReady} onError={onError} />
        </div>
      )}

      <div className="absolute bottom-[19%] left-1/2 w-[40%] max-w-[230px] -translate-x-1/2 sm:w-[30%] lg:w-[36%]">
        <div key={player.id} className="animate-[card-in_420ms_var(--ease-out-expo)_both]" style={{ ["--dir" as string]: dir }}>
          <div key={signCount} className={signCount > 0 ? "animate-[card-sign_520ms_var(--ease-out-expo)]" : undefined}>
            <PlayerCard {...toPlayerCard(player)} className="shadow-[0_0_0_3px_var(--color-chalk),0_22px_34px_-16px_rgb(0_0_0/0.65)]" />
          </div>
        </div>
      </div>

      <p className="absolute top-3 left-3 rounded-full border border-night-line bg-night px-2.5 py-1 text-[0.75rem] font-semibold text-chalk-muted tabular-nums lg:top-auto lg:right-3 lg:bottom-3 lg:left-auto" aria-live="polite">
        <span className="sr-only">Player </span>
        {index + 1} / {total}
      </p>
      <button
        type="button"
        onClick={() => onStep(-1)}
        disabled={index <= 0}
        aria-label="Previous player"
        className="absolute top-1/2 left-2 lg:left-[22%] flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-night-line bg-night text-chalk transition-[background-color,border-color,opacity,transform] duration-(--dur-instant) hover:border-chalk-muted hover:bg-night-raised active:scale-95 disabled:opacity-35 lg:top-auto lg:bottom-[3%] lg:translate-y-0 sm:left-4"
      >
        <ChevronLeft aria-hidden className="size-5" />
      </button>
      <button
        type="button"
        onClick={() => onStep(1)}
        disabled={index >= total - 1}
        aria-label="Next player"
        className="absolute top-1/2 right-2 lg:right-[22%] flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-night-line bg-night text-chalk transition-[background-color,border-color,opacity,transform] duration-(--dur-instant) hover:border-chalk-muted hover:bg-night-raised active:scale-95 disabled:opacity-35 lg:top-auto lg:bottom-[3%] lg:translate-y-0 sm:right-4"
      >
        <ChevronRight aria-hidden className="size-5" />
      </button>
    </div>
  );
}
