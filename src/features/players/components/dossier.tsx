"use client";

import { ArrowDownRight, ArrowLeftRight, ArrowUpRight, Check, Info, Minus, Shirt, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useSignPlayer, type MyTeam } from "@/features/team";
import { cn } from "@/shared/lib/cn";
import { formatPrice, formatSigned } from "@/shared/lib/format";
import { lineLabel } from "@/shared/pitch";
import { Button, buttonStyles } from "@/shared/ui";
import { ratingPips } from "../domain/positions";
import { signingCheck } from "../domain/signing";
import { formatPpg, type Player } from "../domain/types";
import { PlayerStatusBadge } from "./player-bits";

/**
 * Right-hand "character sheet" of the market (render inside `.night-theme`): name bar, rating pips,
 * level box + position badge, dotted stat list, your squad slots and the sign / confirm flow.
 */
export function Dossier({ leagueId, player: p, team, onDetails, onSigned }: { leagueId: string; player: Player; team: MyTeam | null | undefined; onDetails: () => void; onSigned: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const sign = useSignPlayer(leagueId);
  const check = signingCheck(p, team);
  const inSquad = !!team?.slots.some((s) => s.player?.id === p.id);
  const reasonId = `sign-reason-${p.id}`;
  const outgoingId = check.kind === "ok" ? check.outgoing?.id : undefined;

  return (
    <div className="flex h-full flex-col">
      {/* name bar */}
      <div className="flex items-center gap-3 bg-night-raised py-2.5 pr-8 pl-3.5 [clip-path:polygon(0_0,100%_0,calc(100%-16px)_100%,0_100%)]">
        <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-night-accent shadow-[0_0_0_4px_var(--color-night-line)]" />
        <h2 className="min-w-0 truncate font-display text-xl font-bold tracking-[0.02em] uppercase sm:text-2xl">{p.name}</h2>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-night-line pb-3 text-[0.8125rem] text-muted">
        <span>{lineLabel[p.position]}</span>
        <PlayerStatusBadge status={p.status} />
        {inSquad && (
          <span className="inline-flex items-center gap-1 font-semibold text-night-accent">
            <Check aria-hidden className="size-3.5" /> In your squad
          </span>
        )}
      </div>

      {/* rating pips + level box */}
      <div className="mt-4 flex items-center gap-3">
        <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted uppercase">Rating</p>
        <Pips rating={p.rating} />
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div className="flex min-w-0 flex-1 items-baseline gap-2 border border-night-line bg-night px-4 py-2.5">
          <span className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted uppercase">Rtg</span>
          <span className="font-display text-4xl leading-none font-bold tracking-[-0.03em] tabular-nums">{p.rating.toFixed(1)}</span>
          <span className="font-display text-sm font-semibold text-muted">/10</span>
        </div>
        <span className="flex size-15 shrink-0 items-center justify-center rounded-full bg-night-accent font-display text-base font-bold tracking-wide text-night shadow-[0_0_0_4px_var(--color-night),0_0_0_5px_var(--color-night-line)]">
          <span className="sr-only">Position </span>
          {p.position}
        </span>
      </div>

      {/* dotted stat list on a rail */}
      <div className="relative mt-4 pr-5">
        <dl className="divide-y divide-night-accent/15">
          <StatRow label="Pts / game" value={formatPpg(p.pointsPerGame)} />
          <StatRow label="Salary" value={formatPrice(p.price)} />
          <StatRow label="Salary change" value={<Trend value={p.priceChange} digits={2} label="Salary" unit="m" />} />
          <StatRow label="Form" value={<Trend value={p.ratingChange} digits={1} label="Rating" />} />
          <StatRow label="Games" value={p.games} />
        </dl>
        <span aria-hidden className="absolute top-2 right-0 bottom-5 w-px bg-night-line" />
        <span aria-hidden className="absolute top-2 -right-[1.5px] h-12 w-1 rounded-full bg-night-accent" />
        <svg aria-hidden viewBox="0 0 8 6" className="absolute -right-[3.5px] bottom-0 w-2 text-night-accent">
          <path d="M0 0H8L4 6Z" fill="currentColor" />
        </svg>
      </div>

      {/* your squad slots: this line highlighted, the swap-out marked */}
      {team && (
        <div className="mt-4">
          <p className="flex items-baseline justify-between gap-3 text-[0.6875rem] font-semibold tracking-[0.14em] text-muted uppercase">
            <span>Your squad</span>
            <span className="font-display text-[0.8125rem] tracking-normal normal-case tabular-nums">{formatPrice(team.budget.remaining)} left</span>
          </p>
          <ul className="mt-2 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${team.slots.length}, minmax(0, 2.75rem))` }}>
            {team.slots.map((s) => {
              const pos = s.player?.position ?? s.position;
              const match = pos === p.position;
              const out = !!s.player && s.player.id === outgoingId;
              const label = `${s.role === "SUB" ? "Substitute" : lineLabel[s.position!]}: ${s.player ? s.player.name : "empty"}${out ? ", swaps out for this signing" : ""}`;
              return (
                <li
                  key={s.id}
                  aria-label={label}
                  className={cn(
                    "flex aspect-square flex-col items-center justify-center border text-center leading-none",
                    out ? "border-night-accent bg-night-accent text-night" : match ? "border-night-accent text-chalk" : "border-night-line text-muted",
                    !s.player && "border-dashed",
                  )}
                >
                  <span aria-hidden className="font-display text-[0.8125rem] font-bold">{s.player ? s.player.name.slice(0, 2).toUpperCase() : "+"}</span>
                  <span aria-hidden className="mt-1 text-[0.5625rem] font-semibold tracking-[0.06em]">{s.role === "SUB" ? "SUB" : s.position}</span>
                </li>
              );
            })}
          </ul>
          {check.kind === "ok" && check.outgoing && (
            <p className="mt-2 flex items-center gap-1.5 text-[0.8125rem] text-muted">
              <ArrowLeftRight aria-hidden className="size-3.5 text-night-accent" /> Swaps out <strong className="font-semibold text-chalk">{check.outgoing.name}</strong>
            </p>
          )}
        </div>
      )}

      {/* sign flow (logic unchanged) */}
      <div className="mt-auto pt-5">
        {check.kind === "blocked" ? (
          <p id={reasonId} className="mb-3 flex items-start gap-2 bg-night-raised p-3 text-sm text-muted">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" /> {check.reason}
          </p>
        ) : confirming ? (
          <div className="mb-3 animate-rise border border-night-accent/40 bg-accent-soft p-3 text-sm text-pretty">
            Sign <strong>{p.name}</strong> for <strong className="tabular-nums">{formatPrice(p.price)}</strong>
            {check.outgoing ? (
              <>
                , with <strong>{check.outgoing.name}</strong> ({formatPrice(check.outgoing.price)}) going out
              </>
            ) : null}
            ? You&apos;ll have <strong className="tabular-nums">{formatPrice(check.remainingAfter)}</strong> left.
          </div>
        ) : (
          check.warning && (
            <p className="mb-3 flex items-start gap-2 text-[0.8125rem] text-amber-ink">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {check.warning}
            </p>
          )
        )}
        <div className="flex gap-2">
          {!team ? (
            <Link href={`/leagues/${leagueId}/team`} className={buttonStyles({ size: "lg", className: "min-w-0 flex-1" })}>
              <Shirt aria-hidden className="size-4" />
              <span className="truncate">Create your team</span>
            </Link>
          ) : confirming && check.kind === "ok" ? (
            <>
              <Button
                size="lg"
                className="flex-1"
                disabled={sign.isPending}
                aria-busy={sign.isPending}
                onClick={() => {
                  sign.mutate(
                    { player: p, playerOutId: check.outgoing?.id },
                    {
                      onSuccess: () => {
                        setConfirming(false);
                        onSigned();
                      },
                    },
                  );
                }}
              >
                <Check aria-hidden className="size-4" /> {sign.isPending ? "Signing…" : "Confirm signing"}
              </Button>
              <Button size="lg" variant="secondary" onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </>
          ) : (
            <>
              <Button
                size="lg"
                className="min-w-0 flex-1"
                disabled={check.kind === "blocked"}
                aria-describedby={check.kind === "blocked" ? reasonId : undefined}
                onClick={() => setConfirming(true)}
              >
                <ArrowLeftRight aria-hidden className="size-4" /> <span className="truncate">
                  Sign<span className="max-[359px]:sr-only"> {p.name}</span>
                </span>
              </Button>
              <Button size="lg" variant="secondary" onClick={onDetails}>
                Details
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Pips({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`Rating ${rating.toFixed(1)} out of 10`} className="flex items-center gap-1.5">
      {ratingPips(rating).map((v, i) => (
        <svg key={i} aria-hidden viewBox="0 0 16 16" className="size-4">
          <path d="M8 1L15 8L8 15L1 8Z" fill="none" stroke="var(--color-night-line)" strokeWidth="1.5" />
          {v > 0 && <path d={v === 1 ? "M8 3.5L12.5 8L8 12.5L3.5 8Z" : "M8 3.5V12.5L3.5 8Z"} fill="var(--color-night-accent)" />}
        </svg>
      ))}
    </span>
  );
}

function StatRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <span aria-hidden className="size-1.5 shrink-0 rotate-45 bg-night-accent" />
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="ml-auto font-display text-base font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function Trend({ value, digits, label, unit = "" }: { value: number; digits: number; label: string; unit?: string }) {
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn("inline-flex items-center gap-0.5", value > 0 ? "text-primary" : value < 0 ? "text-danger" : "text-muted")}>
      <Icon aria-hidden className="size-4" />
      <span aria-hidden>
        {formatSigned(value, digits)}
        {unit}
      </span>
      <span className="sr-only">{value === 0 ? `${label} unchanged` : `${label} ${value > 0 ? "up" : "down"} ${Math.abs(value).toFixed(digits)}${unit}`}</span>
    </span>
  );
}
