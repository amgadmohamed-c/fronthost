"use client";

import { Armchair, ArrowLeftRight, Banknote, Check, Crown, Lock, MousePointerClick, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/shared/lib/format";
import { lineLabel } from "@/shared/pitch";
import { Avatar, Badge, Button, buttonStyles } from "@/shared/ui";
import { roundMoney, substitutionOptions } from "../domain/lineup";
import { canEditTeam, type MyTeam, type Slot } from "../domain/types";
import { useSellPlayers, useSubstitutePlayer } from "../hooks/use-team";

export function SlotPanel({
  team,
  slot,
  leagueId,
  onSetCaptain,
  captainPending,
  onSubstituted,
  onSold,
}: {
  team: MyTeam;
  slot: Slot | null;
  leagueId: string;
  onSetCaptain: (playerId: string) => void;
  captainPending: boolean;
  /** select the slot the incoming bench player lands in, so the panel follows the swap */
  onSubstituted?: (slotId: string) => void;
  /** the selected player was sold: clear the selection */
  onSold?: () => void;
}) {
  const editable = canEditTeam(team);
  const captain = team.slots.find((s) => s.player?.id === team.captainId)?.player;

  return (
    <aside aria-label="Selected position" aria-live="polite" className="panel p-5">
      {!slot ? (
        <div>
          <div className="flex size-11 items-center justify-center rounded-full bg-accent-soft text-primary">
            <MousePointerClick aria-hidden className="size-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold">Pick a position</h2>
          <p className="mt-1 text-sm text-muted">Tap a player on the pitch to see their numbers, make them captain or find a replacement.</p>
          {captain && (
            <p className="mt-5 flex items-center gap-2 border-t border-line pt-4 text-sm">
              <Crown aria-hidden className="size-4 text-primary" /> Captain: <strong>{captain.name}</strong>
            </p>
          )}
        </div>
      ) : !slot.player ? (
        <div key={slot.id} className="animate-rise">
          <Badge>{slot.position ? lineLabel[slot.position] : "Substitute"} · empty</Badge>
          <h2 className="mt-3 text-xl font-semibold">{slot.position ? `Open ${slot.position} slot` : "Open bench slot"}</h2>
          <p className="mt-1 text-sm text-muted">
            You have <strong className="text-fg tabular-nums">{formatPrice(team.budget.remaining)}</strong> to spend.{" "}
            {slot.position ? "Fill it before the deadline or play a man down." : "Your sub can play any position."}
          </p>
          <Link
            href={slot.position ? `/leagues/${leagueId}/market?position=${slot.position}` : `/leagues/${leagueId}/market`}
            className={buttonStyles({ className: "mt-5 w-full", size: "lg" })}
          >
            <Search aria-hidden className="size-4" /> {slot.position ? `Browse ${lineLabel[slot.position].toLowerCase()}s` : "Browse all players"}
          </Link>
        </div>
      ) : (
        <PlayerPanel
          key={slot.id}
          team={team}
          slot={{ ...slot, player: slot.player }}
          leagueId={leagueId}
          editable={editable}
          onSetCaptain={onSetCaptain}
          captainPending={captainPending}
          onSubstituted={onSubstituted}
          onSold={onSold}
        />
      )}
    </aside>
  );
}

function PlayerPanel({
  team,
  slot,
  leagueId,
  editable,
  onSetCaptain,
  captainPending,
  onSubstituted,
  onSold,
}: {
  team: MyTeam;
  slot: Slot & { player: NonNullable<Slot["player"]> };
  leagueId: string;
  editable: boolean;
  onSetCaptain: (playerId: string) => void;
  captainPending: boolean;
  onSubstituted?: (slotId: string) => void;
  onSold?: () => void;
}) {
  const p = slot.player;
  const isCaptain = p.id === team.captainId;
  const sub = slot.role === "SUB";
  const [selling, setSelling] = useState(false);
  const sell = useSellPlayers(leagueId, () => onSold?.());
  const substitute = useSubstitutePlayer(leagueId, (next, input) => {
    const nextSlot = next.slots.find((s) => s.player?.id === input.benchPlayerId);
    if (nextSlot) onSubstituted?.(nextSlot.id);
  });
  const benchOptions = substitutionOptions(team, p.id);
  return (
    <div className="animate-rise">
      <div className="flex items-center gap-3">
        <Avatar initials={p.name.slice(0, 2).toUpperCase()} className="size-11 text-xs" />
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold">{p.name}</h2>
          <p className="text-sm text-muted tabular-nums">
            {lineLabel[p.position]}
            {sub && " · Substitute"} · Rating {p.rating.toFixed(1)}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {isCaptain && (
          <Badge tone="accent" icon={<Crown aria-hidden />}>
            Captain
          </Badge>
        )}
        {p.status !== "AVAILABLE" && <Badge tone={p.status === "DOUBTFUL" ? "amber" : "danger"}>{p.status.toLowerCase()}</Badge>}
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-line py-4 text-center">
        {[
          ["Price", formatPrice(p.price)],
          ["Games", `${p.games}`],
          ["Pts / game", p.pointsPerGame === null ? "—" : p.pointsPerGame.toFixed(2)],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[0.75rem] text-muted">{k}</dt>
            <dd className="mt-0.5 font-display text-lg font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex flex-col gap-2">
        {sub ? (
          <p className="flex items-start gap-2 rounded-control bg-bg p-3 text-sm text-muted">
            <Armchair aria-hidden className="mt-0.5 size-4 shrink-0" /> On the bench. Captains come from your {team.rules.starters} starters.
          </p>
        ) : isCaptain ? (
          <p className="flex h-11 items-center justify-center gap-2 rounded-control bg-accent-soft text-sm font-semibold text-primary">
            <Check aria-hidden className="size-4" /> Saved as captain
          </p>
        ) : (
          <Button size="lg" loading={captainPending} disabled={!editable} onClick={() => onSetCaptain(p.id)}>
            {!captainPending && <Crown aria-hidden className="size-4" />}
            {captainPending ? "Saving captain…" : "Make captain"}
          </Button>
        )}

        <section aria-labelledby="substitution-heading" className="rounded-panel border border-line bg-bg p-3">
          <h3 id="substitution-heading" className="flex items-center gap-2 text-[0.8125rem] font-semibold">
            <ArrowLeftRight aria-hidden className="size-3.5 text-primary" />
            {sub ? "Bring into the XI" : "Substitute from the bench"}
          </h3>
          {benchOptions.length ? (
            <ul className="mt-2 space-y-1.5">
              {benchOptions.map((option) => (
                <li key={option.slotId}>
                  <button
                    type="button"
                    disabled={!editable || !option.allowed || substitute.isPending}
                    onClick={() =>
                      substitute.mutate(
                        sub
                          ? { benchPlayerId: p.id, starterPlayerId: option.player.id }
                          : { benchPlayerId: option.player.id, starterPlayerId: p.id },
                      )
                    }
                    className="flex min-h-10 w-full items-center gap-2 rounded-control border border-line bg-elevated px-2.5 py-1.5 text-left text-sm transition-colors duration-(--dur-instant) hover:border-primary disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">
                        {sub ? `For ${option.player.name}` : `${option.player.name} on`}
                      </span>
                      <span className="block text-[0.75rem] text-muted">
                        {option.player.position} · {option.formationAfter}
                        {option.reason ? ` · ${option.reason}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-[0.75rem] font-semibold text-primary">{substitute.isPending ? "Saving…" : "Sub"}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[0.8125rem] text-muted">
              {sub ? "No starter can come off for this player without breaking the XI." : "Your bench is empty — sign a substitute in the market."}
            </p>
          )}
        </section>

        {/* A starter is replaced like for like; the position-free sub can be replaced by anyone. */}
        <Link
          href={`/leagues/${leagueId}/market?position=${sub ? "ALL" : p.position}&out=${p.id}`}
          className={buttonStyles({ variant: "secondary", size: "lg" })}
        >
          <Search aria-hidden className="size-4" /> Find a replacement
        </Link>

        {/* Sell outright: no player comes in, the slot opens and the price is credited. */}
        {selling ? (
          <div className="rounded-panel border border-danger/30 bg-danger/[0.06] p-3">
            <p className="text-sm text-pretty">
              Sell <strong>{p.name}</strong> for <strong className="tabular-nums">{formatPrice(p.price)}</strong>? You&apos;ll have{" "}
              <strong className="tabular-nums">{formatPrice(roundMoney(team.budget.remaining + p.price))}</strong> to spend, and their spot opens up.
            </p>
            <div className="mt-2 flex gap-2">
              <Button variant="danger" size="sm" className="flex-1" loading={sell.isPending} onClick={() => sell.mutate([p.id])}>
                Confirm sale
              </Button>
              <Button variant="ghost" size="sm" disabled={sell.isPending} onClick={() => setSelling(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="danger" size="lg" disabled={!editable} onClick={() => setSelling(true)}>
            <Banknote aria-hidden className="size-4" /> Sell player
          </Button>
        )}
        {!editable && (
          <p className="mt-1 flex items-center gap-1.5 text-[0.8125rem] text-amber-ink">
            <Lock aria-hidden className="size-3.5" /> Gameweek locked — changes reopen next week.
          </p>
        )}
      </div>
    </div>
  );
}