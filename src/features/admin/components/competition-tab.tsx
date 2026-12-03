"use client";

import { CalendarDays, ClipboardList, Play, Plus, Shirt, ShieldCheck, Swords, Trophy, XCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLeague } from "@/features/leagues";
import { Badge, Button, Card, EmptyState, ErrorState, LoadingRegion, Sheet, Skeleton, TextField } from "@/shared/ui";
import type { Gameweek, Match } from "../domain/types";
import {
  useAdminGameweeks,
  useAdminMatches,
  useCompleteMatch,
  useCreateGameweek,
  useCreateMatch,
  useScoreMatch,
  useTransitionGameweek,
  useTransitionMatch,
} from "../hooks/use-admin";
import { LineupEditor } from "./lineup-editor";
import { MatchStatsEditor } from "./match-stats-editor";
import { FormField, PanelTitle, formatDateTime, fromLocalInput, humanise, statusTone, toLocalInput } from "./admin-parts";

export function CompetitionTab({ leagueId }: { leagueId: string }) {
  return (
    <div className="space-y-6">
      <GameweeksPanel leagueId={leagueId} />
      <MatchesPanel leagueId={leagueId} />
    </div>
  );
}

function GameweeksPanel({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useAdminGameweeks(leagueId);
  const league = useLeague(leagueId);
  const transition = useTransitionGameweek(leagueId);
  const [creating, setCreating] = useState(false);
  // The server rejects gameweek writes with LEAGUE_NOT_ACTIVE until the league is activated.
  const draft = league.data?.status === "DRAFT";

  return (
    <Card>
      <PanelTitle
        title="Gameweeks"
        description="Open one for play, lock it at the deadline, then score it from the Scoring tab."
        action={
          <Button size="sm" onClick={() => setCreating(true)} disabled={draft} title={draft ? "Activate the league first" : undefined}>
            <Plus aria-hidden className="size-4" />
            New gameweek
          </Button>
        }
      />
      {draft && (
        <p className="mb-4 flex items-start gap-2 rounded-control border border-amber/50 bg-amber/[0.06] p-3 text-sm text-muted">
          <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-amber" />
          Activate the league before creating gameweeks — the season opens with the first rule version.
        </p>
      )}
      {isPending ? (
        <LoadingRegion label="Loading gameweeks" className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-panel" />
          ))}
        </LoadingRegion>
      ) : isError ? (
        <ErrorState title="Gameweeks didn't load" message={error.message} onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <EmptyState className="py-12" icon={<CalendarDays />} title="No gameweeks" body="Create the first one to start the season." />
      ) : (
        <ul className="divide-y divide-line">
          {data.map((gw) => (
            <li key={gw.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-full border border-line bg-surface-hover font-display text-sm font-bold tabular-nums" aria-hidden>
                  {gw.number}
                </span>
                <div>
                  <p className="font-semibold">
                    Gameweek {gw.number} <Badge tone={statusTone(gw.status)} className="ml-2">{humanise(gw.status)}</Badge>
                  </p>
                  <p className="text-[0.8125rem] text-muted">
                    {formatDateTime(gw.startsAt)} – {formatDateTime(gw.endsAt)} · deadline {formatDateTime(gw.transferDeadline)}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {gw.status === "UPCOMING" && (
                  <Button
                    size="sm"
                    loading={transition.isPending && transition.variables?.gameweekId === gw.id && transition.variables.action === "open"}
                    onClick={() => transition.mutate({ gameweekId: gw.id, action: "open" })}
                  >
                    <Play aria-hidden className="size-4" />
                    Open
                  </Button>
                )}
                {gw.status === "OPEN" && (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={transition.isPending && transition.variables?.gameweekId === gw.id && transition.variables.action === "lock"}
                    onClick={() => transition.mutate({ gameweekId: gw.id, action: "lock" })}
                  >
                    <ShieldCheck aria-hidden className="size-4" />
                    Lock
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={creating} onClose={() => setCreating(false)} title="New gameweek" description="Deadline must fall before kick-off, and the gameweek must end after it starts.">
        {creating && <CreateGameweekForm leagueId={leagueId} onDone={() => setCreating(false)} />}
      </Sheet>
    </Card>
  );
}

function CreateGameweekForm({ leagueId, onDone }: { leagueId: string; onDone: () => void }) {
  const create = useCreateGameweek(leagueId);
  const [startsAt, setStartsAt] = useState(toLocalInput());
  const [endsAt, setEndsAt] = useState(toLocalInput());
  const [deadline, setDeadline] = useState(toLocalInput());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate({ startsAt: fromLocalInput(startsAt), endsAt: fromLocalInput(endsAt), transferDeadline: fromLocalInput(deadline) }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="space-y-4 pb-2">
      <TextField label="Starts at" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
      <TextField label="Ends at" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} required />
      <TextField label="Transfer deadline" type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
      <Button type="submit" className="w-full" loading={create.isPending}>
        Create gameweek
      </Button>
    </form>
  );
}

function MatchesPanel({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useAdminMatches(leagueId);
  const gameweeks = useAdminGameweeks(leagueId);
  const transition = useTransitionMatch(leagueId);
  const scoreMatch = useScoreMatch(leagueId);
  const [creating, setCreating] = useState(false);
  const [statsFor, setStatsFor] = useState<Match | null>(null);
  const [scoring, setScoring] = useState<Match | null>(null);
  const [lineupFor, setLineupFor] = useState<Match | null>(null);

  const numberFor = (id: string) => gameweeks.data?.find((g) => g.id === id)?.number;

  return (
    <Card>
      <PanelTitle
        title="Matches"
        description="Set the lineups, finalize them, kick off, record the score, then enter player stats and score the match."
        action={
          <Button size="sm" variant="secondary" onClick={() => setCreating(true)}>
            <Plus aria-hidden className="size-4" />
            Schedule match
          </Button>
        }
      />
      {isPending ? (
        <LoadingRegion label="Loading matches" className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-panel" />
          ))}
        </LoadingRegion>
      ) : isError ? (
        <ErrorState title="Matches didn't load" message={error.message} onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <EmptyState className="py-12" icon={<Swords />} title="No matches scheduled" body="Schedule fixtures against the gameweeks you've created." />
      ) : (
        <ul className="divide-y divide-line">
          {data.map((match) => {
            const busy = transition.isPending && transition.variables?.matchId === match.id;
            const score = match.scoreA !== null && match.scoreB !== null ? `${match.scoreA} – ${match.scoreB}` : null;
            return (
              <li key={match.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {score ? <span className="tabular-nums">{score}</span> : "Fixture"}
                    <Badge tone={statusTone(match.status)}>{humanise(match.status)}</Badge>
                  </p>
                  <p className="text-[0.8125rem] text-muted">
                    {numberFor(match.gameweekId) ? `Gameweek ${numberFor(match.gameweekId)} · ` : ""}
                    {formatDateTime(match.scheduledAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {match.status === "SCHEDULED" && (
                    <Button size="sm" onClick={() => setLineupFor(match)}>
                      <Shirt aria-hidden className="size-4" />
                      Set lineups
                    </Button>
                  )}
                  {match.status === "LINEUP_FINALIZED" && (
                    <Button size="sm" loading={busy} onClick={() => transition.mutate({ matchId: match.id, action: "start" })}>
                      <Play aria-hidden className="size-4" />
                      Kick off
                    </Button>
                  )}
                  {match.status === "IN_PROGRESS" && (
                    <Button size="sm" onClick={() => setScoring(match)}>
                      Record score
                    </Button>
                  )}
                  {(match.status === "COMPLETED" || match.status === "SCORED") && (
                    <Button size="sm" variant={match.status === "COMPLETED" ? "primary" : "secondary"} onClick={() => setStatsFor(match)}>
                      <ClipboardList aria-hidden className="size-4" />
                      {match.status === "COMPLETED" ? "Enter stats" : "Edit stats"}
                    </Button>
                  )}
                  {match.status === "COMPLETED" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={scoreMatch.isPending && scoreMatch.variables === match.id}
                      onClick={() => scoreMatch.mutate(match.id)}
                    >
                      <Trophy aria-hidden className="size-4" />
                      Score match
                    </Button>
                  )}
                  {match.status !== "COMPLETED" && match.status !== "SCORED" && match.status !== "CANCELLED" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger hover:bg-danger/[0.06] hover:text-danger"
                      loading={busy}
                      onClick={() => transition.mutate({ matchId: match.id, action: "cancel" })}
                    >
                      <XCircle aria-hidden className="size-4" />
                      Cancel
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={creating} onClose={() => setCreating(false)} title="Schedule a match" description="Pick the gameweek and kick-off time.">
        {creating && <CreateMatchForm leagueId={leagueId} gameweeks={gameweeks.data ?? []} onDone={() => setCreating(false)} />}
      </Sheet>
      <Sheet open={lineupFor !== null} onClose={() => setLineupFor(null)} side="right" title="Set lineups" description="5 starters and an optional sub per side.">
        {lineupFor && <LineupEditor key={lineupFor.id} leagueId={leagueId} match={lineupFor} onDone={() => setLineupFor(null)} />}
      </Sheet>
      <Sheet open={statsFor !== null} onClose={() => setStatsFor(null)} side="right" title="Match stats" description="Goals, assists and more for every player in the match.">
        {statsFor && <MatchStatsEditor key={statsFor.id} leagueId={leagueId} match={statsFor} onDone={() => setStatsFor(null)} />}
      </Sheet>
      <Sheet open={scoring !== null} onClose={() => setScoring(null)} title="Record the score">
        {scoring && <CompleteMatchForm key={scoring.id} leagueId={leagueId} match={scoring} onDone={() => setScoring(null)} />}
      </Sheet>
    </Card>
  );
}

function CreateMatchForm({ leagueId, gameweeks, onDone }: { leagueId: string; gameweeks: Gameweek[]; onDone: () => void }) {
  const create = useCreateMatch(leagueId);
  const [gameweekId, setGameweekId] = useState(gameweeks[0]?.id ?? "");
  const [scheduledAt, setScheduledAt] = useState(toLocalInput());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate({ gameweekId, scheduledAt: fromLocalInput(scheduledAt) }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="space-y-4 pb-2">
      <FormField label="Gameweek">
        <select value={gameweekId} onChange={(e) => setGameweekId(e.target.value)} required className="h-12 w-full rounded-control border border-line bg-surface px-3.5 text-fg">
          {gameweeks.map((gw) => (
            <option key={gw.id} value={gw.id}>
              Gameweek {gw.number} ({humanise(gw.status)})
            </option>
          ))}
        </select>
      </FormField>
      <TextField label="Kick-off" type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} required />
      <Button type="submit" className="w-full" loading={create.isPending} disabled={!gameweeks.length}>
        Schedule match
      </Button>
      {!gameweeks.length && <p className="text-[0.8125rem] text-muted">Create a gameweek first.</p>}
    </form>
  );
}

function CompleteMatchForm({ leagueId, match, onDone }: { leagueId: string; match: Match; onDone: () => void }) {
  const complete = useCompleteMatch(leagueId);
  const [scoreA, setScoreA] = useState("0");
  const [scoreB, setScoreB] = useState("0");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    complete.mutate({ matchId: match.id, scoreA: Number(scoreA), scoreB: Number(scoreB) }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="space-y-4 pb-2">
      <p className="text-sm text-muted">Fixture scheduled {formatDateTime(match.scheduledAt)}.</p>
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Home score" type="number" min={0} value={scoreA} onChange={(e) => setScoreA(e.target.value)} required />
        <TextField label="Away score" type="number" min={0} value={scoreB} onChange={(e) => setScoreB(e.target.value)} required />
      </div>
      <Button type="submit" className="w-full" loading={complete.isPending}>
        Save final score
      </Button>
    </form>
  );
}
