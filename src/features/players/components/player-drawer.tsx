"use client";

import { ArrowLeftRight, Check, Info } from "lucide-react";
import { useState, type ReactNode } from "react";
import { squadSize, useMyTeam, useSignPlayer } from "@/features/team";
import { formatPrice, formatSigned } from "@/shared/lib/format";
import { lineLabel } from "@/shared/pitch";
import { Avatar, Button, ErrorState, LoadingRegion, Sheet, Skeleton, Sparkline } from "@/shared/ui";
import { signingCheck } from "../domain/signing";
import { formatPpg, isSelectable, statusReason, type PlayerDetail } from "../domain/types";
import { usePlayer } from "../hooks/use-players";
import { PlayerStatusBadge, PositionTag, PriceChange } from "./player-bits";

export function PlayerDrawer({ leagueId, playerId, onClose }: { leagueId: string; playerId: string | null; onClose: () => void }) {
  const { data, isPending, isError, refetch } = usePlayer(leagueId, playerId);
  return (
    <Sheet open={!!playerId} onClose={onClose} side="right" title={data?.name ?? "Player"} description={data ? lineLabel[data.position] : undefined}>
      {isPending ? (
        <LoadingRegion label="Loading player" className="space-y-4 pt-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-12 w-full" />
        </LoadingRegion>
      ) : isError ? (
        <ErrorState title="Couldn't load this player" onRetry={() => refetch()} />
      ) : (
        <PlayerDetailBody key={data.id} leagueId={leagueId} player={data} onDone={onClose} />
      )}
    </Sheet>
  );
}

function PlayerDetailBody({ leagueId, player, onDone }: { leagueId: string; player: PlayerDetail; onDone: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const { data: team } = useMyTeam(leagueId);
  const sign = useSignPlayer(leagueId);
  const check = signingCheck(player, team);
  const prices = player.priceHistory.map((h) => h.price);
  const selectable = isSelectable(player);
  const reason = statusReason[player.status];
  const inSquad = !!team?.slots.some((s) => s.player?.id === player.id);
  const size = team ? squadSize(team.rules) : null;
  const filled = team ? team.slots.filter((s) => s.player).length : 0;
  const full = size !== null && filled >= size;

  const stats: [string, ReactNode, ReactNode][] = [
    ["Salary", formatPrice(player.price), <PriceChange key="c" value={player.priceChange} />],
    ["Rating", player.rating.toFixed(1), <RatingDelta key="r" value={player.ratingChange} />],
    ["Games", player.games, null],
    ["Pts / game", formatPpg(player.pointsPerGame), null],
  ];

  return (
    <div className="space-y-6 pt-1">
      <div className="flex items-center gap-3">
        <Avatar initials={player.name.slice(0, 2).toUpperCase()} className="size-12 text-sm" />
        <div className="flex flex-wrap items-center gap-2">
          <PositionTag position={player.position} />
          <PlayerStatusBadge status={player.status} />
          {inSquad && (
            <span className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-primary">
              <Check aria-hidden className="size-3.5" /> In your squad
            </span>
          )}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-panel border border-line bg-line">
        {stats.map(([label, value, extra]) => (
          <div key={label} className="bg-surface p-3.5">
            <dt className="text-[0.75rem] text-muted">{label}</dt>
            <dd className="mt-0.5 flex items-baseline gap-2 font-display text-xl font-semibold tabular-nums">
              {value}
              {extra}
            </dd>
          </div>
        ))}
      </dl>
      {player.games === 0 && <p className="-mt-3 text-[0.8125rem] text-muted">No games yet, so there are no points per game.</p>}

      <section aria-labelledby="trend-h">
        <h3 id="trend-h" className="text-sm font-semibold">Salary review</h3>
        <p className="mt-0.5 text-[0.8125rem] text-muted tabular-nums">
          {player.priceChange === 0 ? "Unchanged" : player.priceChange > 0 ? "Up" : "Down"} {formatSigned(player.priceChange, 2)}m · {formatPrice(player.previousPrice)} →{" "}
          {formatPrice(player.price)}. Rating {player.previousRating.toFixed(1)} → {player.rating.toFixed(1)}.
        </p>
        <div className="mt-3 rounded-panel border border-line bg-bg p-4">
          <Sparkline values={prices} showDots className="h-20 w-full" />
          <ol className="mt-2 flex justify-between text-[0.6875rem] text-subtle tabular-nums" aria-label="Salary by review">
            {player.priceHistory.map((h) => (
              <li key={h.label}>
                {h.label} · {formatPrice(h.price)}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="sticky bottom-0 -mx-5 border-t border-line bg-elevated px-5 pt-4 pb-1">
        {!selectable ? (
          <p className="flex items-start gap-2 rounded-control bg-bg p-3 text-sm text-muted">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" /> {reason}
          </p>
        ) : inSquad ? (
          <p className="flex items-start gap-2 rounded-control bg-accent-soft p-3 text-sm text-primary">
            <Check aria-hidden className="mt-0.5 size-4 shrink-0" /> {player.shortName} is already one of your {size ?? "six"}.
          </p>
        ) : confirming ? (
          check.kind === "blocked" ? (
            <div className="space-y-3">
              <p className="flex items-start gap-2 rounded-control bg-bg p-3 text-sm text-muted">
                <Info aria-hidden className="mt-0.5 size-4 shrink-0" /> {check.reason}
              </p>
              <Button variant="secondary" className="w-full" onClick={() => setConfirming(false)}>
                Back
              </Button>
            </div>
          ) : (
            <div className="animate-rise space-y-3">
              <p className="text-sm text-pretty">
                Bring in <strong>{player.name}</strong> for <strong className="tabular-nums">{formatPrice(player.price)}</strong>?{" "}
                {full ? (
                  <>
                    Your squad is full ({filled} of {size}: {team!.rules.starters} starters + {team!.rules.subs} sub), so{" "}
                    <strong>{check.outgoing!.name}</strong> ({formatPrice(check.outgoing!.price)}) goes out.
                  </>
                ) : size !== null ? (
                  `That makes ${filled + 1} of ${size}.`
                ) : (
                  "You'll place them on My Team."
                )}
                {team && (
                  <>
                    {" "}You have <strong className="tabular-nums">{formatPrice(team.budget.remaining)}</strong> left before selling.
                  </>
                )}
              </p>
              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  disabled={sign.isPending}
                  aria-busy={sign.isPending}
                  onClick={() => {
                    sign.mutate({ player, playerOutId: check.outgoing?.id }, { onSuccess: onDone });
                  }}
                >
                  {sign.isPending ? "Signing…" : "Confirm"}
                </Button>
                <Button variant="secondary" onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )
        ) : (
          <>
            {reason && <p className="mb-2 text-[0.8125rem] text-amber-ink">{reason}</p>}
            <Button className="w-full" size="lg" onClick={() => setConfirming(true)}>
              <ArrowLeftRight aria-hidden className="size-4" /> Transfer in
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

function RatingDelta({ value }: { value: number }) {
  return (
    <span className={value > 0 ? "text-[0.8125rem] text-primary" : value < 0 ? "text-[0.8125rem] text-danger" : "text-[0.8125rem] text-muted"}>
      <span aria-hidden>{value === 0 ? "±0.0" : formatSigned(value, 1)}</span>
      <span className="sr-only">{value === 0 ? "Rating unchanged" : `Rating ${value > 0 ? "up" : "down"} ${Math.abs(value).toFixed(1)}`}</span>
    </span>
  );
}
