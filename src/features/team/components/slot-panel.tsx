"use client";

import { Armchair, Check, Crown, Lock, MousePointerClick, Search } from "lucide-react";
import Link from "next/link";
import { formatPrice } from "@/shared/lib/format";
import { lineLabel } from "@/shared/pitch";
import { Avatar, Badge, Button, buttonStyles } from "@/shared/ui";
import { canEditTeam, type MyTeam, type Slot } from "../domain/types";

export function SlotPanel({
  team,
  slot,
  leagueId,
  onSetCaptain,
  captainPending,
}: {
  team: MyTeam;
  slot: Slot | null;
  leagueId: string;
  onSetCaptain: (playerId: string) => void;
  captainPending: boolean;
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
        <PlayerPanel key={slot.id} team={team} slot={{ ...slot, player: slot.player }} leagueId={leagueId} editable={editable} onSetCaptain={onSetCaptain} captainPending={captainPending} />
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
}: {
  team: MyTeam;
  slot: Slot & { player: NonNullable<Slot["player"]> };
  leagueId: string;
  editable: boolean;
  onSetCaptain: (playerId: string) => void;
  captainPending: boolean;
}) {
  const p = slot.player;
  const isCaptain = p.id === team.captainId;
  const sub = slot.role === "SUB";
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
        <Link href={sub ? `/leagues/${leagueId}/market` : `/leagues/${leagueId}/market?position=${p.position}`} className={buttonStyles({ variant: "secondary", size: "lg" })}>
          <Search aria-hidden className="size-4" /> Find a replacement
        </Link>
        {!editable && (
          <p className="mt-1 flex items-center gap-1.5 text-[0.8125rem] text-amber-ink">
            <Lock aria-hidden className="size-3.5" /> Gameweek locked — changes reopen next week.
          </p>
        )}
      </div>
    </div>
  );
}
