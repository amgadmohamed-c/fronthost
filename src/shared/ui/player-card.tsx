import type { CSSProperties, ReactNode } from "react";
import type { Line } from "@/shared/pitch";
import { cn } from "@/shared/lib/cn";
import { formatPrice, initials } from "@/shared/lib/format";

const POS_LABEL: Record<Line, string> = { GK: "Goalkeeper", DEF: "Defender", MID: "Midfielder", ATT: "Attacker" };

/**
 * Card background (placeholder). The card's art lives here only, so a designed SVG can replace it:
 * keep `viewBox="0 0 100 140"` (5:7, same as the card) and pass it as `<PlayerCard frame={<MyFrame />} />`,
 * or swap this component's body. Content (rating, avatar, name, stats) is laid over it by PlayerCard.
 */
export function CardFrame({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 140" preserveAspectRatio="none" className={cn("absolute inset-0 size-full", className)}>
      <rect x="0.5" y="0.5" width="99" height="139" rx="11" fill="var(--color-elevated)" stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />
      <path d="M0.5 11.5 A11 11 0 0 1 11.5 0.5 H88.5 A11 11 0 0 1 99.5 11.5 V78 Q50 92 0.5 78 Z" fill="var(--color-accent-soft)" />
      <g fill="none" stroke="var(--color-pitch-line)" strokeWidth="1" vectorEffect="non-scaling-stroke">
        <circle cx="50" cy="46" r="27" />
        <path d="M0.5 46 H23 M77 46 H99.5" />
      </g>
      <path d="M38 132 H62" stroke="var(--color-primary)" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export interface PlayerCardProps {
  name: string;
  position: Line;
  /** 0-10, one decimal */
  rating: number;
  price: number;
  /** null until the player has played a game ("—") */
  pointsPerGame: number | null;
  captain?: boolean;
  /** Replaces the default <CardFrame /> background. */
  frame?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

/**
 * FUT-style player card, Clean Pitch flavour. Sizes itself to its container width (5:7) and scales
 * all type with container units, so it reads the same as a big hero card or a small pitch token.
 */
export function PlayerCard({ name, position, rating, price, pointsPerGame, captain, frame, className, style }: PlayerCardProps) {
  const ppg = pointsPerGame === null ? "—" : pointsPerGame.toFixed(2);
  return (
    <div
      className={cn("@container relative isolate aspect-[5/7] w-full overflow-hidden rounded-[11%/7.86%] text-fg select-none", className)}
      style={style}
      aria-label={`${name}, ${POS_LABEL[position]}${captain ? ", captain" : ""}. Rating ${rating.toFixed(1)}, salary ${formatPrice(price)}, ${ppg} points per game`}
      role="group"
    >
      {frame ?? <CardFrame />}
      <div aria-hidden className="relative flex h-full flex-col px-[8cqw] pt-[7cqw] pb-[9cqw]">
        <div className="flex items-start justify-between">
          <div className="flex flex-col items-center leading-none">
            <span className="font-display text-[19cqw] font-bold tracking-[-0.04em] tabular-nums">{rating.toFixed(1)}</span>
            <span className="mt-[2cqw] text-[7cqw] font-semibold tracking-[0.08em] text-primary">{position}</span>
          </div>
          {captain && (
            <span className="flex size-[15cqw] items-center justify-center rounded-full bg-primary font-display text-[8cqw] font-bold text-primary-ink">C</span>
          )}
        </div>
        <span className="mx-auto -mt-[6cqw] flex size-[36cqw] items-center justify-center rounded-full border border-line bg-elevated font-display text-[13cqw] font-bold tracking-[-0.03em] text-primary">
          {name.includes(" ") ? initials(name) : name.slice(0, 2).toUpperCase()}
        </span>
        <span className="mt-auto truncate text-center font-display text-[12cqw] leading-tight font-bold tracking-[-0.02em]">{name}</span>
        <span className="mt-[4cqw] grid grid-cols-2 border-t border-line pt-[4cqw] text-center leading-none">
          <span>
            <span className="block font-display text-[8.5cqw] font-bold tabular-nums">{price.toFixed(2)}</span>
            <span className="mt-[1.5cqw] block text-[5cqw] font-medium tracking-[0.06em] text-muted uppercase">Salary</span>
          </span>
          <span className="border-l border-line">
            <span className="block font-display text-[8.5cqw] font-bold tabular-nums">{ppg}</span>
            <span className="mt-[1.5cqw] block text-[5cqw] font-medium tracking-[0.06em] text-muted uppercase">Pts/g</span>
          </span>
        </span>
      </div>
    </div>
  );
}
