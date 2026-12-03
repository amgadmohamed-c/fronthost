"use client";

import { CheckCircle2, Circle, Save } from "lucide-react";
import { useId, useMemo, useState, type FormEvent } from "react";
import { Badge, Button, ErrorState, LoadingRegion, Skeleton } from "@/shared/ui";
import type { AdminPlayer, LineupSideInput, Match } from "../domain/types";
import { useAdminPlayers, useMatchLineup, useSaveLineup } from "../hooks/use-admin";
import { SelectField, formatDateTime } from "./admin-parts";

const STARTERS = 5;

interface SideState {
  starters: string[];
  substitute: string;
}

const seed = (side?: LineupSideInput): SideState => ({
  starters: Array.from({ length: STARTERS }, (_, i) => side?.starters[i] ?? ""),
  substitute: side?.substitute ?? "",
});

const filled = (side: SideState) => side.starters.filter(Boolean).length;

/**
 * Lineups for one scheduled match: 5 starters + an optional sub per side. "Save draft" keeps the
 * picks secret; "Save & finalize" saves, then freezes them so the match can kick off.
 */
export function LineupEditor({ leagueId, match, onDone }: { leagueId: string; match: Match; onDone: () => void }) {
  const roster = useAdminPlayers(leagueId, false);
  const draft = useMatchLineup(leagueId, match.id);

  if (roster.isPending || draft.isPending)
    return (
      <LoadingRegion label="Loading lineups" className="space-y-4 pb-2">
        <Skeleton className="h-72 w-full rounded-panel" />
        <Skeleton className="h-72 w-full rounded-panel" />
      </LoadingRegion>
    );

  if (roster.isError || draft.isError)
    return (
      <ErrorState
        title="Lineups didn't load"
        message={(roster.error ?? draft.error)?.message ?? "Try again."}
        onRetry={() => {
          void roster.refetch();
          void draft.refetch();
        }}
      />
    );

  return <LineupForm leagueId={leagueId} match={match} players={roster.data} initial={draft.data} onDone={onDone} />;
}

function LineupForm({
  leagueId,
  match,
  players,
  initial,
  onDone,
}: {
  leagueId: string;
  match: Match;
  players: AdminPlayer[];
  initial: { sideA: LineupSideInput; sideB: LineupSideInput } | null;
  onDone: () => void;
}) {
  const save = useSaveLineup(leagueId);
  const [a, setA] = useState(() => seed(initial?.sideA));
  const [b, setB] = useState(() => seed(initial?.sideB));

  const sorted = useMemo(() => [...players].sort((x, y) => x.name.localeCompare(y.name)), [players]);
  const taken = useMemo(() => new Set([...a.starters, a.substitute, ...b.starters, b.substitute].filter(Boolean)), [a, b]);
  const complete = filled(a) === STARTERS && filled(b) === STARTERS;

  /** A player can only be picked once per match, and only if the league still treats them as eligible. */
  const optionsFor = (value: string) => sorted.filter((p) => p.id === value || (!taken.has(p.id) && !p.archived && p.eligibility === "ELIGIBLE"));

  const submit = (finalize: boolean) =>
    save.mutate(
      {
        matchId: match.id,
        finalize,
        input: {
          sideA: { starters: a.starters.filter(Boolean), substitute: a.substitute || undefined },
          sideB: { starters: b.starters.filter(Boolean), substitute: b.substitute || undefined },
        },
      },
      { onSuccess: onDone },
    );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (complete) submit(true);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <p className="text-sm text-muted">
        Fixture on {formatDateTime(match.scheduledAt)}. Pick 5 starters per side and an optional sub. A player can only play once in a match, and finalizing freezes the lineups so the match can kick off.
      </p>

      <SideEditor title="Side A · Home" state={a} onChange={setA} optionsFor={optionsFor} />
      <SideEditor title="Side B · Away" state={b} onChange={setB} optionsFor={optionsFor} />

      <div className="sticky bottom-0 -mx-5 space-y-2 border-t border-line bg-elevated px-5 py-3">
        {!complete && <p className="text-[0.8125rem] text-muted">Pick {STARTERS} starters on each side to finalize.</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" loading={save.isPending && !save.variables?.finalize} disabled={save.isPending} onClick={() => submit(false)}>
            <Save aria-hidden className="size-4" />
            Save draft
          </Button>
          <Button type="submit" loading={save.isPending && !!save.variables?.finalize} disabled={!complete || save.isPending}>
            <CheckCircle2 aria-hidden className="size-4" />
            Save &amp; finalize
          </Button>
        </div>
      </div>
    </form>
  );
}

function SideEditor({
  title,
  state,
  onChange,
  optionsFor,
}: {
  title: string;
  state: SideState;
  onChange: (next: SideState) => void;
  optionsFor: (value: string) => AdminPlayer[];
}) {
  const prefix = useId();
  const count = filled(state);
  const done = count === STARTERS;

  const setStarter = (index: number, value: string) => onChange({ ...state, starters: state.starters.map((current, i) => (i === index ? value : current)) });

  const options = (value: string) => (
    <>
      <option value="">Pick a player</option>
      {optionsFor(value).map((p) => (
        <option key={p.id} value={p.id}>
          {p.name} · {p.position}
        </option>
      ))}
    </>
  );

  return (
    <section className="rounded-panel border border-line p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold">{title}</h3>
        <Badge tone={done ? "success" : "neutral"} icon={done ? <CheckCircle2 aria-hidden /> : <Circle aria-hidden />}>
          {count}/{STARTERS} starters
        </Badge>
      </div>
      <div className="space-y-3">
        {state.starters.map((value, i) => (
          <SelectField key={i} id={`${prefix}-starter-${i}`} label={`Starter ${i + 1}`} value={value} onChange={(e) => setStarter(i, e.target.value)}>
            {options(value)}
          </SelectField>
        ))}
        <SelectField id={`${prefix}-sub`} label="Substitute" hint="Optional" value={state.substitute} onChange={(e) => onChange({ ...state, substitute: e.target.value })}>
          {options(state.substitute)}
        </SelectField>
      </div>
    </section>
  );
}
