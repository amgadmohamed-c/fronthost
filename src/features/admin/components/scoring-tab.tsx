"use client";

import { Calculator, CheckCheck, Medal, Trophy } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge, Button, Card, EmptyState, ErrorState, LoadingRegion, Skeleton, Table, Td, Th, Tr, TextField } from "@/shared/ui";
import type { Gameweek } from "../domain/types";
import {
  useAdminGameweeks,
  useAdminPlayers,
  useFinalizeGameweek,
  useGameweekPoints,
  useScoreGameweek,
  useSetAward,
} from "../hooks/use-admin";
import { FormField, PanelTitle, humanise, statusTone } from "./admin-parts";

export function ScoringTab({ leagueId }: { leagueId: string }) {
  const gameweeks = useAdminGameweeks(leagueId);
  const [picked, setPicked] = useState<string | null>(null);
  const current: Gameweek | undefined = gameweeks.data?.find((gw) => gw.id === picked) ?? gameweeks.data?.find((gw) => gw.status === "OPEN") ?? gameweeks.data?.[0];

  return (
    <div className="space-y-6">
      <Card>
        <PanelTitle title="Scoring" description="Lock the gameweek, score it, then finalize to publish the points." />
        {gameweeks.isPending ? (
          <Skeleton className="h-12 w-full rounded-control" />
        ) : gameweeks.isError ? (
          <ErrorState title="Gameweeks didn't load" message={gameweeks.error.message} onRetry={() => gameweeks.refetch()} />
        ) : !current ? (
          <EmptyState className="py-12" icon={<Trophy />} title="No gameweeks to score" body="Create one in the Competition tab first." />
        ) : (
          <div className="flex flex-wrap items-end gap-4">
            <FormField label="Gameweek" className="w-full max-w-xs">
              <select
                value={current.id}
                onChange={(e) => setPicked(e.target.value)}
                className="h-12 w-full rounded-control border border-line bg-surface px-3.5 text-fg"
              >
                {gameweeks.data?.map((gw) => (
                  <option key={gw.id} value={gw.id}>
                    Gameweek {gw.number} ({humanise(gw.status)})
                  </option>
                ))}
              </select>
            </FormField>
            <Badge tone={statusTone(current.status)} className="mb-3">
              {humanise(current.status)}
            </Badge>
            <div className="ml-auto flex gap-2">
              <ScoreButton leagueId={leagueId} gameweek={current} />
              <FinalizeButton leagueId={leagueId} gameweek={current} />
            </div>
          </div>
        )}
      </Card>

      {current && <PointsPanel leagueId={leagueId} gameweek={current} />}
      {current && <AwardPanel leagueId={leagueId} gameweek={current} />}
    </div>
  );
}

function ScoreButton({ leagueId, gameweek }: { leagueId: string; gameweek: Gameweek }) {
  const score = useScoreGameweek(leagueId);
  const disabled = gameweek.status === "UPCOMING" || gameweek.status === "OPEN" || gameweek.status === "FINALIZED";
  return (
    <Button variant="secondary" loading={score.isPending} disabled={disabled} onClick={() => score.mutate(gameweek.id)}>
      <Calculator aria-hidden className="size-4" />
      Score
    </Button>
  );
}

function FinalizeButton({ leagueId, gameweek }: { leagueId: string; gameweek: Gameweek }) {
  const finalize = useFinalizeGameweek(leagueId);
  const disabled = gameweek.status === "UPCOMING" || gameweek.status === "OPEN" || gameweek.status === "FINALIZED";
  return (
    <Button loading={finalize.isPending} disabled={disabled} onClick={() => finalize.mutate(gameweek.id)}>
      <CheckCheck aria-hidden className="size-4" />
      Finalize
    </Button>
  );
}

function PointsPanel({ leagueId, gameweek }: { leagueId: string; gameweek: Gameweek }) {
  const { data, isPending, isError, error, refetch } = useGameweekPoints(leagueId, gameweek.id);

  return (
    <Card className="overflow-hidden p-0">
      <div className="p-5 pb-0 sm:p-6 sm:pb-0">
        <PanelTitle title={`Gameweek ${gameweek.number} points`} description="Server-computed totals for every team, including transfer penalties." />
      </div>
      {isPending ? (
        <LoadingRegion label="Loading points" className="space-y-3 p-5 sm:p-6">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-control" />
          ))}
        </LoadingRegion>
      ) : isError ? (
        <div className="p-5 sm:p-6">
          <ErrorState title="Points didn't load" message={error.message} onRetry={() => refetch()} />
        </div>
      ) : data.length === 0 ? (
        <div className="p-5 sm:p-6">
          <EmptyState className="py-12" icon={<Trophy />} title="No points yet" body="Score the gameweek once its matches are complete." />
        </div>
      ) : (
        <Table caption={`Gameweek ${gameweek.number} points`}>
          <thead>
            <tr>
              <Th className="w-14 text-right">#</Th>
              <Th>Team</Th>
              <Th className="text-right">Players</Th>
              <Th className="text-right">Penalty</Th>
              <Th className="text-right">Total</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <Tr key={row.teamId}>
                <Td className="text-right tabular-nums text-muted">{row.rank}</Td>
                <Td className="font-medium">{row.teamName}</Td>
                <Td className="text-right tabular-nums">{row.playersPoints}</Td>
                <Td className="text-right tabular-nums text-muted">{row.transferPenalty ? `−${row.transferPenalty}` : "—"}</Td>
                <Td className="text-right font-display font-semibold tabular-nums">{row.totalPoints}</Td>
              </Tr>
            ))}
          </tbody>
        </Table>
      )}
    </Card>
  );
}

function AwardPanel({ leagueId, gameweek }: { leagueId: string; gameweek: Gameweek }) {
  const players = useAdminPlayers(leagueId, false);
  const award = useSetAward(leagueId);
  const [playerId, setPlayerId] = useState("");
  const [reason, setReason] = useState("");
  const finalized = gameweek.status === "FINALIZED";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    award.mutate({ gameweekId: gameweek.id, playerId: playerId || players.data?.[0]?.id || "", reason }, { onSuccess: () => setReason("") });
  };

  return (
    <Card>
      <PanelTitle title="Player of the gameweek" description="One award per gameweek, published with the final points." />
      <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,16rem)_minmax(0,1fr)_auto] sm:items-end">
        <FormField label="Player">
          <select
            value={playerId || players.data?.[0]?.id || ""}
            onChange={(e) => setPlayerId(e.target.value)}
            disabled={!finalized}
            className="h-12 w-full rounded-control border border-line bg-surface px-3.5 text-fg disabled:opacity-60"
          >
            {players.data?.map((player) => (
              <option key={player.id} value={player.id}>
                {player.name} ({player.position})
              </option>
            ))}
          </select>
        </FormField>
        <TextField label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} minLength={2} maxLength={200} required disabled={!finalized} />
        <Button type="submit" loading={award.isPending} disabled={!finalized || !players.data?.length}>
          <Medal aria-hidden className="size-4" />
          Set award
        </Button>
      </form>
      {!finalized && <p className="mt-3 text-[0.8125rem] text-muted">Finalize gameweek {gameweek.number} before setting its award.</p>}
    </Card>
  );
}

