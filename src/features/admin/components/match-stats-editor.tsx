"use client";

import { CheckCircle2, ChevronDown, Minus, Plus, Save, Shirt } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge, Button, EmptyState, ErrorState, LoadingRegion, Skeleton, TextField } from "@/shared/ui";
import type { AdminPlayer, Match, PlayerStatLine, Position, SetLineupInput } from "../domain/types";
import { useAdminPlayers, useMatchLineup, useMatchStats, useSaveMatchStats, useScoreMatch } from "../hooks/use-admin";
import { formatDateTime } from "./admin-parts";

const DEFAULT_MINUTES = 60;

type Side = "A" | "B";

interface Row {
  playerId: string;
  name: string;
  position: Position | null;
  side: Side;
  starter: boolean;
}

const blank = (row: Row, minutes: number): PlayerStatLine => ({
  playerId: row.playerId,
  minutesPlayed: row.starter ? minutes : 0,
  started: row.starter,
  goals: 0,
  assists: 0,
  cleanSheet: false,
  saves: 0,
  penaltiesSaved: 0,
  goalsConceded: 0,
  defensiveContributions: 0,
  yellowCards: 0,
  redCards: 0,
  ownGoals: 0,
});

const clamp = (value: number, max: number) => Math.max(0, Math.min(max, Number.isFinite(value) ? Math.trunc(value) : 0));
const same = (a: PlayerStatLine, b: PlayerStatLine) => JSON.stringify(a) === JSON.stringify(b);

function toRows(lineup: SetLineupInput, players: AdminPlayer[]): Row[] {
  const byId = new Map(players.map((p) => [p.id, p]));
  const side = (s: Side, input: SetLineupInput["sideA"]): Row[] =>
    [...input.starters.map((id) => ({ id, starter: true })), ...(input.substitute ? [{ id: input.substitute, starter: false }] : [])].map(({ id, starter }) => ({
      playerId: id,
      name: byId.get(id)?.name ?? "Unknown player",
      position: byId.get(id)?.position ?? null,
      side: s,
      starter,
    }));
  return [...side("A", lineup.sideA), ...side("B", lineup.sideB)];
}

/**
 * Stats for every player in a finished match: goals and assists up front, everything else under
 * "More stats". Saving submits + confirms the lines that changed; "Save & score" also turns the
 * confirmed stats into player points.
 */
export function MatchStatsEditor({ leagueId, match, onDone }: { leagueId: string; match: Match; onDone: () => void }) {
  const roster = useAdminPlayers(leagueId, true);
  const lineup = useMatchLineup(leagueId, match.id);
  const stats = useMatchStats(leagueId, match.id);

  if (roster.isPending || lineup.isPending || stats.isPending)
    return (
      <LoadingRegion label="Loading match players" className="space-y-4 pb-2">
        <Skeleton className="h-64 w-full rounded-panel" />
        <Skeleton className="h-64 w-full rounded-panel" />
      </LoadingRegion>
    );

  if (roster.isError || lineup.isError || stats.isError)
    return (
      <ErrorState
        title="Match players didn't load"
        message={(roster.error ?? lineup.error ?? stats.error)?.message ?? "Try again."}
        onRetry={() => {
          void roster.refetch();
          void lineup.refetch();
          void stats.refetch();
        }}
      />
    );

  if (!lineup.data)
    return <EmptyState className="py-10" icon={<Shirt />} title="No lineups for this match" body="Set the lineups before entering stats." />;

  return <StatsForm leagueId={leagueId} match={match} rows={toRows(lineup.data, roster.data)} confirmed={stats.data} onDone={onDone} />;
}

function StatsForm({ leagueId, match, rows, confirmed, onDone }: { leagueId: string; match: Match; rows: Row[]; confirmed: PlayerStatLine[]; onDone: () => void }) {
  const save = useSaveMatchStats(leagueId);
  const score = useScoreMatch(leagueId);

  const initial = useMemo(() => new Map(confirmed.map((line) => [line.playerId, line])), [confirmed]);
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [lines, setLines] = useState<Record<string, PlayerStatLine>>(() => Object.fromEntries(rows.map((row) => [row.playerId, initial.get(row.playerId) ?? blank(row, DEFAULT_MINUTES)])));

  const patch = (playerId: string, next: Partial<PlayerStatLine>) => setLines((current) => ({ ...current, [playerId]: { ...current[playerId], ...next } }));

  /** Only lines that differ from what is already confirmed are sent: every submission is a new revision. */
  const changed = rows.map((row) => lines[row.playerId]).filter((line) => {
    const before = initial.get(line.playerId);
    return !before || !same(before, line);
  });

  const busy = save.isPending || score.isPending;
  const canScore = match.status === "COMPLETED" || match.status === "SCORED";

  const run = (andScore: boolean) => {
    const finish = () => (andScore ? score.mutate(match.id, { onSuccess: onDone }) : onDone());
    if (changed.length === 0) return finish();
    save.mutate({ matchId: match.id, lines: changed }, { onSuccess: finish });
  };

  /** Goals credited to a side: its own scorers plus the other side's own goals. */
  const logged = (side: Side) =>
    rows.reduce((sum, row) => sum + (row.side === side ? lines[row.playerId].goals : lines[row.playerId].ownGoals), 0);

  const sides: { side: Side; title: string; target: number | null }[] = [
    { side: "A", title: "Side A · Home", target: match.scoreA },
    { side: "B", title: "Side B · Away", target: match.scoreB },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Fixture on {formatDateTime(match.scheduledAt)}. Set goals and assists for each player; open More stats for minutes, cards, saves and the rest. Only changed players are saved.
      </p>

      <TextField
        label="Minutes for starters"
        type="number"
        min={0}
        max={600}
        value={minutes}
        hint="Applies to every starter. Adjust one player under More stats."
        onChange={(e) => {
          const next = clamp(Number(e.target.value), 600);
          setMinutes(next);
          setLines((current) => Object.fromEntries(Object.entries(current).map(([id, line]) => [id, line.started ? { ...line, minutesPlayed: next } : line])));
        }}
      />

      {sides.map(({ side, title, target }) => {
        const total = logged(side);
        const matches = target === null || total === target;
        return (
          <section key={side} className="rounded-panel border border-line px-4 pt-4 pb-1">
            <div className="mb-1 flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold">{title}</h3>
              <Badge tone={matches ? "success" : "amber"} icon={matches ? <CheckCircle2 aria-hidden /> : undefined}>
                {target === null ? `${total} goals` : `${total} of ${target} goals`}
              </Badge>
            </div>
            <ul className="divide-y divide-line">
              {rows
                .filter((row) => row.side === side)
                .map((row) => (
                  <PlayerRow key={row.playerId} row={row} line={lines[row.playerId]} onChange={(next) => patch(row.playerId, next)} fullMinutes={minutes} />
                ))}
            </ul>
          </section>
        );
      })}

      <div className="sticky bottom-0 -mx-5 space-y-2 border-t border-line bg-elevated px-5 py-3">
        <p className="text-[0.8125rem] text-muted">
          {changed.length === 0 ? "Nothing new to save." : `${changed.length} player${changed.length === 1 ? "" : "s"} to save.`}
        </p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" disabled={busy || changed.length === 0} loading={save.isPending && !score.isPending} onClick={() => run(false)}>
            <Save aria-hidden className="size-4" />
            Save stats
          </Button>
          {canScore && (
            <Button disabled={busy} loading={busy} onClick={() => run(true)}>
              <CheckCircle2 aria-hidden className="size-4" />
              {match.status === "SCORED" ? "Save & rescore" : "Save & score match"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function PlayerRow({ row, line, onChange, fullMinutes }: { row: Row; line: PlayerStatLine; onChange: (next: Partial<PlayerStatLine>) => void; fullMinutes: number }) {
  const number = (key: keyof PlayerStatLine, max: number) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ [key]: clamp(Number(e.target.value), max) });

  return (
    <li className="py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate font-semibold">
          {row.name}
          {row.position && <span className="ml-1.5 text-[0.8125rem] font-normal text-muted">{row.position}</span>}
        </p>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
          {!row.starter && <Badge>Sub</Badge>}
          {line.goals > 0 && <Badge tone="success" icon={<CheckCircle2 aria-hidden />}>Scored</Badge>}
          {line.assists > 0 && <Badge tone="accent">Assist</Badge>}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Stepper label="Goals" player={row.name} value={line.goals} max={50} onChange={(goals) => onChange({ goals })} />
        <Stepper label="Assists" player={row.name} value={line.assists} max={50} onChange={(assists) => onChange({ assists })} />
      </div>

      {!row.starter && (
        <label className="mt-2 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={line.minutesPlayed > 0}
            onChange={(e) => onChange({ minutesPlayed: e.target.checked ? Math.round(fullMinutes / 2) : 0 })}
          />
          Came on
        </label>
      )}

      <details className="group mt-2">
        <summary className="flex w-fit cursor-pointer list-none items-center gap-1 text-[0.8125rem] font-medium text-primary">
          More stats
          <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <TextField label="Minutes" type="number" min={0} max={600} value={line.minutesPlayed} onChange={number("minutesPlayed", 600)} />
          <TextField label="Saves" type="number" min={0} max={100} value={line.saves} onChange={number("saves", 100)} />
          <TextField label="Penalties saved" type="number" min={0} max={50} value={line.penaltiesSaved} onChange={number("penaltiesSaved", 50)} />
          <TextField label="Goals conceded" type="number" min={0} max={99} value={line.goalsConceded} onChange={number("goalsConceded", 99)} />
          <TextField label="Defensive actions" type="number" min={0} max={100} value={line.defensiveContributions} onChange={number("defensiveContributions", 100)} />
          <TextField label="Own goals" type="number" min={0} max={10} value={line.ownGoals} onChange={number("ownGoals", 10)} />
          <TextField label="Yellow cards" type="number" min={0} max={2} value={line.yellowCards} onChange={number("yellowCards", 2)} />
          <TextField label="Red cards" type="number" min={0} max={1} value={line.redCards} onChange={number("redCards", 1)} />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={line.cleanSheet} onChange={(e) => onChange({ cleanSheet: e.target.checked })} />
            Clean sheet
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={line.started} onChange={(e) => onChange({ started: e.target.checked })} />
            Started the match
          </label>
        </div>
      </details>
    </li>
  );
}

const stepButton =
  "flex size-9 items-center justify-center rounded-control border border-line bg-surface text-fg transition-colors duration-(--dur-quick) hover:border-line-strong hover:bg-surface-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40";

function Stepper({ label, player, value, max, onChange }: { label: string; player: string; value: number; max: number; onChange: (next: number) => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-12 text-[0.8125rem] font-medium text-muted">{label}</span>
      <button type="button" className={stepButton} disabled={value <= 0} aria-label={`${label} for ${player}: one fewer`} onClick={() => onChange(value - 1)}>
        <Minus aria-hidden className="size-4" />
      </button>
      <output aria-live="polite" className="w-6 text-center font-display text-lg font-bold tabular-nums">
        {value}
      </output>
      <button type="button" className={stepButton} disabled={value >= max} aria-label={`${label} for ${player}: one more`} onClick={() => onChange(value + 1)}>
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}
