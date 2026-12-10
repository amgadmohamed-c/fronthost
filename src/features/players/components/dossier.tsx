"use client";

import { ArrowDownRight, ArrowLeftRight, ArrowUpRight, Banknote, Check, Info, Minus, Shirt, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { canEditTeam, useSellPlayers, useSignPlayer, type MyTeam } from "@/features/team";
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
export function Dossier({
  leagueId,
  player: p,
  team,
  initialOutId,
  onDetails,
  onSigned,
}: {
  leagueId: string;
  player: Player;
  team: MyTeam | null | undefined;
  /** replace mode (`?out=`): the squad member the manager is replacing starts selected */
  initialOutId?: string;
  onDetails: () => void;
  onSigned: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  /** undefined = let the app suggest; a player id = the manager's own pick */
  const [outId, setOutId] = useState<string | undefined>(initialOutId);
  const [choosing, setChoosing] = useState(false);
  const [selling, setSelling] = useState(false);
  const sign = useSignPlayer(leagueId);
  const sell = useSellPlayers(leagueId);
  const owned = team?.slots.find((slot) => slot.player?.id === p.id)?.player ?? null;
  // Honour the manager's explicit replace target: never silently swap somebody else out. If the
  // chosen player cannot go (budget/shape), show exactly why and let them pick another target.
  const check = signingCheck(p, team, outId);
  const explicitBlocked = check.kind === "blocked" && !!outId;
  const suggestedId = (() => {
    const auto = signingCheck(p, team);
    return auto.kind === "ok" ? auto.outgoing?.id : undefined;
  })();
  const inSquad = !!team?.slots.some((s) => s.player?.id === p.id);
  const reasonId = `sign-reason-${p.id}`;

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

      {/* who goes out + the formation that results */}
      {team && check.kind === "ok" && (check.mustSwap || check.outgoing || choosing) && (
        <SwapPicker
          check={check}
          incoming={p}
          selectedId={check.outgoing?.id}
          suggestedId={suggestedId}
          onPick={(id) => {
            setConfirming(false);
            setOutId(id);
          }}
        />
      )}
      {team && check.kind === "ok" && !check.mustSwap && !check.outgoing && !choosing && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border border-night-line p-3 text-[0.8125rem]">
          <span className="text-muted">
            Joins your squad · <strong className="font-semibold text-chalk tabular-nums">{formatPrice(team.budget.remaining)}</strong> left
          </span>
          <button type="button" onClick={() => setChoosing(true)} className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-night-accent hover:underline">
            <ArrowLeftRight aria-hidden className="size-3.5" /> Replace someone instead
          </button>
        </div>
      )}

      {/* sign flow (logic unchanged) */}
      <div className="mt-auto pt-5">
        {owned ? (
          selling ? (
            <div className="space-y-2">
              <p className="border border-danger/40 bg-danger/[0.08] p-3 text-sm text-pretty">
                Sell <strong>{p.name}</strong> for <strong className="tabular-nums">{formatPrice(owned.price)}</strong>? You&apos;ll have{" "}
                <strong className="tabular-nums">{formatPrice((team?.budget.remaining ?? 0) + owned.price)}</strong> to spend, and the seat opens up.
              </p>
              <div className="flex gap-2">
                <Button size="lg" variant="danger" className="min-w-0 flex-1" loading={sell.isPending} onClick={() => sell.mutate([p.id])}>
                  <Check aria-hidden className="size-4" /> Confirm sale
                </Button>
                <Button size="lg" variant="secondary" disabled={sell.isPending} onClick={() => setSelling(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="flex items-start gap-2 bg-night-raised p-3 text-sm text-muted">
                <Info aria-hidden className="mt-0.5 size-4 shrink-0" /> {p.name} is already in your squad. Selling them frees the seat and returns the salary.
              </p>
              <Button size="lg" variant="danger" className="w-full" disabled={!team || !canEditTeam(team)} onClick={() => setSelling(true)}>
                <Banknote aria-hidden className="size-4" /> Sell for {formatPrice(owned.price)}
              </Button>
            </div>
          )
        ) : (
          <>
            {check.kind === "blocked" ? (
          <div className="mb-3 space-y-2">
            <p id={reasonId} className="flex items-start gap-2 bg-night-raised p-3 text-sm text-muted">
              <Info aria-hidden className="mt-0.5 size-4 shrink-0" /> {check.reason}
            </p>
            {explicitBlocked && (
              <Button size="lg" variant="secondary" className="w-full" onClick={() => setOutId(undefined)}>
                Choose another player to replace
              </Button>
            )}
          </div>
        ) : confirming ? (
          <div className="mb-3 animate-rise border border-night-accent/40 bg-accent-soft p-3 text-sm text-pretty">
            Sign <strong>{p.name}</strong> for <strong className="tabular-nums">{formatPrice(p.price)}</strong>
            {check.outgoing ? (
              <>
                , with <strong>{check.outgoing.name}</strong> ({formatPrice(check.outgoing.price)}) going out
              </>
            ) : null}
            ? You&apos;ll have <strong className="tabular-nums">{formatPrice(check.remainingAfter)}</strong> left
            {check.formationAfter !== check.formationBefore ? (
              <>
                , and your formation becomes <strong className="tabular-nums">{check.formationAfter}</strong>.
              </>
            ) : (
              "."
            )}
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
          </>
        )}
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

/**
 * "Who goes out?": every player in the squad, in pitch order. A starter can only be replaced by a
 * player from the same line; the position-free sub can be replaced by anyone. Rows that would break
 * that rule are disabled and say why, and the shape stays 1-2-1.
 */
function SwapPicker({
  check,
  incoming,
  selectedId,
  suggestedId,
  onPick,
}: {
  check: Extract<ReturnType<typeof signingCheck>, { kind: "ok" }>;
  incoming: Player;
  selectedId: string | undefined;
  suggestedId: string | undefined;
  onPick: (id: string) => void;
}) {
  const changed = check.formationAfter !== check.formationBefore;
  return (
    <div className="mt-4">
      <p className="flex items-baseline justify-between gap-3 text-[0.6875rem] font-semibold tracking-[0.14em] text-muted uppercase">
        <span id="swap-label">Who goes out?</span>
        <span className="font-display text-[0.8125rem] tracking-normal normal-case tabular-nums">{formatPrice(check.remainingAfter)} left after</span>
      </p>
      <ul role="radiogroup" aria-labelledby="swap-label" className="mt-2 grid gap-1.5">
        {check.options.map((o) => {
          const on = o.id === selectedId;
          const sameLine = o.position === incoming.position;
          return (
            <li key={o.id}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                disabled={!o.allowed}
                onClick={() => onPick(o.id)}
                className={cn(
                  "flex min-h-11 w-full items-center gap-3 border px-3 py-1.5 text-left transition-colors duration-(--dur-instant)",
                  on ? "border-night-accent bg-night-accent text-night" : o.allowed ? "border-night-line text-chalk hover:border-chalk-muted" : "border-dashed border-night-line text-muted opacity-70",
                )}
              >
                <span aria-hidden className={cn("flex h-6 w-9 shrink-0 items-center justify-center border font-display text-[0.6875rem] font-bold", on ? "border-night/40" : "border-night-line")}>
                  {o.position}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {o.name}
                    {o.role === "SUB" && <span className="ml-1.5 text-[0.6875rem] font-medium opacity-80">sub</span>}
                  </span>
                  {(o.reason || (!on && o.id === suggestedId) || (!on && sameLine && o.allowed)) && (
                    <span className="block text-[0.75rem] leading-tight opacity-80">{o.reason ?? (o.id === suggestedId ? "Best fit" : "Like for like")}</span>
                  )}
                </span>
                <span className="font-display text-sm font-semibold tabular-nums">{formatPrice(o.price)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="mt-2.5 flex items-center gap-2 text-[0.8125rem] text-muted">
        <ArrowLeftRight aria-hidden className="size-3.5 text-night-accent" />
        {check.outgoing ? (
          <span>
            <strong className="font-semibold text-chalk">{check.outgoing.name}</strong> out, <strong className="font-semibold text-chalk">{incoming.name}</strong> in.{" "}
            {changed ? (
              <>
                Formation <span className="tabular-nums">{check.formationBefore}</span> → <strong className="font-semibold text-night-accent tabular-nums">{check.formationAfter}</strong>, set for you.
              </>
            ) : (
              <>
                Formation stays <span className="tabular-nums">{check.formationAfter}</span>.
              </>
            )}
          </span>
        ) : (
          <span>Pick who goes out.</span>
        )}
      </p>
    </div>
  );
}