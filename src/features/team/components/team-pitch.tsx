"use client";

import { Plus } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { formatPrice } from "@/shared/lib/format";
import { layoutFormation, lineLabel, Pitch, PITCH } from "@/shared/pitch";
import { bench, starters, type MyTeam, type Slot } from "../domain/types";

const JERSEY = "M13 5 L8 7 L2 13 L6 19 L10 16 V36 H30 V16 L34 19 L38 13 L32 7 L27 5 C26 8 23.5 9.5 20 9.5 C16.5 9.5 14 8 13 5 Z";

/** Five-a-side pitch with the starters, and a bench tray underneath for the sub. */
export function TeamPitch({
  team,
  selectedSlotId,
  onSelect,
  pulseCaptainKey,
}: {
  team: MyTeam;
  selectedSlotId: string | null;
  onSelect: (slotId: string) => void;
  pulseCaptainKey: number;
}) {
  const five = starters(team);
  const placed = layoutFormation(five.map((s) => ({ ...s, line: s.position! })));
  const subs = bench(team);
  const tokenProps = (slot: Slot, i: number) => ({
    slot,
    index: i,
    selected: selectedSlotId === slot.id,
    captain: !!slot.player && slot.player.id === team.captainId,
    pulseKey: pulseCaptainKey,
    onSelect: () => onSelect(slot.id),
  });

  return (
    <div className="mx-auto" style={{ width: `min(100%, max(300px, calc((100dvh - 340px) * ${PITCH.w} / ${PITCH.h})))` }}>
      <div className="relative overflow-hidden rounded-panel border border-pitch-line" style={{ aspectRatio: `${PITCH.w} / ${PITCH.h}` }}>
        <Pitch className="absolute inset-0" />
        {/* subtle attacking-direction cue */}
        <span aria-hidden className="absolute top-3.5 left-1/2 -translate-x-1/2 text-[0.625rem] font-semibold tracking-[0.2em] text-primary/45 uppercase">
          Attack
        </span>
        <ul aria-label={`Starting five on the pitch, ${team.rules.formation}. ${five.filter((s) => s.player).length} of ${team.rules.starters} picked`}>
          {placed.map((slot, i) => (
            <li key={slot.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${slot.x}%`, top: `${slot.y}%` }}>
              <PlayerToken {...tokenProps(slot, i)} />
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 flex items-center gap-4 rounded-panel border border-line bg-surface-hover/60 py-2 pr-2 pl-4">
        <div className="min-w-0 flex-1">
          <p className="text-[0.6875rem] font-semibold tracking-[0.12em] text-muted uppercase">Bench</p>
          <p className="mt-0.5 text-[0.8125rem] text-pretty text-muted">Any position. Comes on if a starter doesn&apos;t play.</p>
        </div>
        <ul aria-label={`Bench, ${subs.filter((s) => s.player).length} of ${team.rules.subs} picked`} className="flex shrink-0 gap-2">
          {subs.map((slot, i) => (
            <li key={slot.id}>
              <PlayerToken {...tokenProps(slot, placed.length + i)} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function PlayerToken({
  slot,
  index,
  selected,
  captain,
  pulseKey,
  onSelect,
}: {
  slot: Slot;
  index: number;
  selected: boolean;
  captain: boolean;
  pulseKey: number;
  onSelect: () => void;
}) {
  const p = slot.player;
  const sub = slot.role === "SUB";
  const label = p
    ? `${p.name}, ${lineLabel[p.position]}${sub ? ", substitute" : ""}, ${formatPrice(p.price)}${captain ? ", captain" : ""}`
    : sub
      ? "Empty substitute slot"
      : `Empty ${lineLabel[slot.position!]} slot`;
  const ink = sub ? "var(--color-muted)" : "var(--color-primary)";

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={label}
      className="group flex w-[4.75rem] animate-pop flex-col items-center gap-1 rounded-xl p-1 outline-offset-0 sm:w-[5.5rem]"
      style={{ animationDelay: `${450 + index * 60}ms` }}
    >
      <span
        className={cn(
          "relative flex size-12 items-center justify-center transition-transform duration-(--dur-quick) ease-out-expo sm:size-14",
          selected ? "scale-110" : "group-hover:scale-105",
        )}
      >
        {p ? (
          <svg viewBox="0 0 40 40" aria-hidden className="size-full overflow-visible">
            {selected && <circle cx="20" cy="20" r="22" fill="none" stroke="var(--color-primary)" strokeWidth="2" />}
            <path d={JERSEY} fill="var(--color-elevated)" stroke={ink} strokeWidth="1.75" strokeLinejoin="round" />
            <path d="M15.5 6.5 C17 9 23 9 24.5 6.5" fill="none" stroke={ink} strokeWidth="1.2" />
            <text x="20" y="26.5" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="var(--color-fg)" fontFamily="var(--font-sans)">
              {sub ? "SUB" : p.position}
            </text>
          </svg>
        ) : (
          <span
            aria-hidden
            className={cn(
              "flex size-full items-center justify-center rounded-full border-[1.5px] border-dashed bg-elevated/70 text-muted",
              selected ? "border-primary text-primary" : "border-line-strong group-hover:border-muted",
            )}
          >
            <Plus className="size-5" />
          </span>
        )}
        {captain && (
          <span
            key={pulseKey}
            aria-hidden
            className={cn(
              "absolute -top-1 -right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-[0.625rem] font-black text-primary-ink ring-2 ring-elevated",
              pulseKey > 0 && "animate-pulse-star",
            )}
          >
            C
          </span>
        )}
      </span>
      <span
        className={cn(
          "max-w-full truncate rounded-md px-1.5 py-0.5 text-[0.6875rem] leading-tight font-semibold transition-colors duration-(--dur-quick) sm:text-[0.75rem]",
          selected ? "bg-primary text-primary-ink" : "bg-elevated/90 text-fg",
        )}
      >
        {p ? p.shortName : sub ? "Add sub" : `Add ${slot.position}`}
      </span>
      {p && <span className="-mt-0.5 text-[0.625rem] font-medium text-muted tabular-nums sm:text-[0.6875rem]">{formatPrice(p.price)}</span>}
    </button>
  );
}
