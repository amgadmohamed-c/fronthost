"use client";

import { Archive, Layers, Pencil, Plus, Users } from "lucide-react";
import { useState, type FormEvent } from "react";
import { CARD_META, CARD_ORDER, type CardType } from "@/features/cards";
import { formatPrice } from "@/shared/lib/format";
import { Badge, Button, Card, EmptyState, ErrorState, LoadingRegion, Sheet, Skeleton, Table, Td, Th, Tr, TextField } from "@/shared/ui";
import type { AdminPlayer } from "../domain/types";
import {
  useAdminPlayers,
  useAdminTeams,
  useArchivePlayer,
  useCreatePlayer,
  useGrantCard,
  useUpdatePlayer,
} from "../hooks/use-admin";
import { ConfirmSheet, FormField, PanelTitle, SelectField, statusTone } from "./admin-parts";

const POSITIONS = ["GK", "DEF", "MID", "ATT"] as const;
const ELIGIBILITY = ["ELIGIBLE", "INELIGIBLE", "ARCHIVED"] as const;

const eligibilityLabel = (value: AdminPlayer["eligibility"]) =>
  value === "ELIGIBLE" ? "Eligible" : value === "INELIGIBLE" ? "Ineligible" : "Archived";

export function RosterTab({ leagueId }: { leagueId: string }) {
  const [includeArchived, setIncludeArchived] = useState(false);
  const { data, isPending, isError, error, refetch } = useAdminPlayers(leagueId, includeArchived);
  const archive = useArchivePlayer(leagueId);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AdminPlayer | null>(null);
  const [archiving, setArchiving] = useState<AdminPlayer | null>(null);

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden p-0">
        <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-0 sm:p-6 sm:pb-0">
          <PanelTitle title="Roster" description="Every real player in the league and who has claimed them." />
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} className="size-4 accent-primary" />
              Show archived
            </label>
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus aria-hidden className="size-4" />
              Add player
            </Button>
          </div>
        </div>

        {isPending ? (
          <LoadingRegion label="Loading roster" className="space-y-3 p-5 sm:p-6">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-control" />
            ))}
          </LoadingRegion>
        ) : isError ? (
          <div className="p-5 sm:p-6">
            <ErrorState title="Roster didn't load" message={error.message} onRetry={() => refetch()} />
          </div>
        ) : data.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState className="py-12" icon={<Users />} title="No players on the sheet" body="Add the first player, or approve an application." />
          </div>
        ) : (
          <Table caption="League players">
            <thead>
              <tr>
                <Th>Player</Th>
                <Th>Position</Th>
                <Th className="hidden text-right sm:table-cell">Rating</Th>
                <Th className="text-right">Price</Th>
                <Th className="hidden sm:table-cell">Status</Th>
                <Th className="text-right">Manage</Th>
              </tr>
            </thead>
            <tbody>
              {data.map((player) => (
                <Tr key={player.id}>
                  <Td>
                    <p className="font-medium">{player.name}</p>
                    <p className="text-[0.75rem] text-subtle">{player.linkedUserId ? "Claimed" : player.source === "APPLICATION" ? "From an application" : "Admin created"}</p>
                  </Td>
                  <Td>
                    <Badge tone="neutral">{player.position}</Badge>
                    {player.secondaryPosition && <span className="ml-1 text-[0.75rem] text-subtle">/{player.secondaryPosition}</span>}
                  </Td>
                  <Td className="hidden text-right tabular-nums sm:table-cell">{player.rating.toFixed(1)}</Td>
                  <Td className="text-right tabular-nums">{formatPrice(player.price)}</Td>
                  <Td className="hidden sm:table-cell">
                    <Badge tone={statusTone(player.eligibility)}>{eligibilityLabel(player.eligibility)}</Badge>
                  </Td>
                  <Td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" aria-label={`Edit ${player.name}`} onClick={() => setEditing(player)}>
                        <Pencil aria-hidden className="size-4" />
                      </Button>
                      {!player.archived && (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Archive ${player.name}`}
                          className="text-danger hover:bg-danger/[0.06] hover:text-danger"
                          onClick={() => setArchiving(player)}
                        >
                          <Archive aria-hidden className="size-4" />
                        </Button>
                      )}
                    </div>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <GrantCardPanel leagueId={leagueId} />

      <Sheet open={creating} onClose={() => setCreating(false)} title="Add a player" description="Created players start eligible and unclaimed.">
        {creating && <PlayerForm leagueId={leagueId} mode="create" onDone={() => setCreating(false)} />}
      </Sheet>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title="Edit player" description={editing?.name}>
        {editing && <PlayerForm key={editing.id} leagueId={leagueId} mode="edit" player={editing} onDone={() => setEditing(null)} />}
      </Sheet>

      <ConfirmSheet
        open={archiving !== null}
        onClose={() => setArchiving(null)}
        title="Archive this player?"
        body={
          <>
            <span className="font-semibold text-fg">{archiving?.name}</span> leaves the market and can no longer be signed. Their history stays intact and you can
            unarchive them by editing eligibility.
          </>
        }
        confirmLabel="Archive player"
        loading={archive.isPending}
        onConfirm={() => {
          if (!archiving) return;
          archive.mutate(archiving.id, { onSuccess: () => setArchiving(null) });
        }}
      />
    </div>
  );
}

function PlayerForm({
  leagueId,
  mode,
  player,
  onDone,
}: {
  leagueId: string;
  mode: "create" | "edit";
  player?: AdminPlayer;
  onDone: () => void;
}) {
  const create = useCreatePlayer(leagueId);
  const update = useUpdatePlayer(leagueId);
  const [name, setName] = useState(player?.name ?? "");
  const [position, setPosition] = useState<(typeof POSITIONS)[number]>(player?.position ?? "MID");
  const [secondary, setSecondary] = useState<"" | (typeof POSITIONS)[number]>((player?.secondaryPosition as (typeof POSITIONS)[number]) ?? "");
  const [rating, setRating] = useState((player?.rating ?? 6).toFixed(1));
  const [price, setPrice] = useState((player?.price ?? 6).toFixed(2));
  const [eligibility, setEligibility] = useState<(typeof ELIGIBILITY)[number]>(player?.eligibility ?? "ELIGIBLE");
  const [reason, setReason] = useState("");
  const pending = create.isPending || update.isPending;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "create") {
      create.mutate(
        {
          name,
          position,
          secondaryPosition: secondary || null,
          rating: Number(rating),
          price: Number(price),
        },
        { onSuccess: onDone },
      );
      return;
    }
    if (!player) return;
    update.mutate(
      {
        playerId: player.id,
        input: { name, position, rating: Number(rating), price: Number(price), eligibility, reason: reason || undefined },
      },
      { onSuccess: onDone },
    );
  };

  return (
    <form onSubmit={submit} className="space-y-4 pb-2">
      <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} />
      <div className="grid grid-cols-2 gap-4">
        <SelectField label="Position" value={position} onChange={(e) => setPosition(e.target.value as (typeof POSITIONS)[number])}>
          {POSITIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </SelectField>
        <SelectField label="Secondary (optional)" value={secondary} onChange={(e) => setSecondary(e.target.value as "" | (typeof POSITIONS)[number])}>
          <option value="">None</option>
          {POSITIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Rating" type="number" min={0} max={10} step={0.1} value={rating} onChange={(e) => setRating(e.target.value)} required />
        <TextField label="Price" type="number" min={0} step={0.01} value={price} onChange={(e) => setPrice(e.target.value)} required />
      </div>
      {mode === "edit" && (
        <>
          <SelectField label="Eligibility" value={eligibility} onChange={(e) => setEligibility(e.target.value as (typeof ELIGIBILITY)[number])}>
            {ELIGIBILITY.map((value) => (
              <option key={value} value={value}>
                {eligibilityLabel(value)}
              </option>
            ))}
          </SelectField>
          <TextField label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} hint="Recorded with the change, e.g. “Injured until March”." />
        </>
      )}
      <Button type="submit" className="w-full" loading={pending}>
        {mode === "create" ? "Add player" : "Save changes"}
      </Button>
    </form>
  );
}

function GrantCardPanel({ leagueId }: { leagueId: string }) {
  const { data: teams, isPending, isError, error, refetch } = useAdminTeams(leagueId);
  const grant = useGrantCard(leagueId);
  const [teamId, setTeamId] = useState("");
  const [type, setType] = useState<CardType>("WILDCARD");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    grant.mutate({ teamId: teamId || teams?.[0]?.id || "", type });
  };

  return (
    <Card>
      <PanelTitle title="Grant a card" description="Hand a one-shot boost to a manager." />
      {isPending ? (
        <Skeleton className="h-32 w-full rounded-panel" />
      ) : isError ? (
        <ErrorState title="Teams didn't load" message={error.message} onRetry={() => refetch()} />
      ) : (
        <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <FormField label="Team">
            <select
              value={teamId || teams?.[0]?.id || ""}
              onChange={(e) => setTeamId(e.target.value)}
              className="h-12 w-full rounded-control border border-line bg-surface px-3.5 text-fg"
            >
              {teams?.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name} ({team.ownerDisplayName ?? "no owner"})
                </option>
              ))}
            </select>
          </FormField>
          <SelectField label="Card" value={type} onChange={(e) => setType(e.target.value as CardType)}>
            {CARD_ORDER.map((value) => (
              <option key={value} value={value}>
                {CARD_META[value].name}
              </option>
            ))}
          </SelectField>
          <Button type="submit" loading={grant.isPending} disabled={!teams?.length}>
            <Layers aria-hidden className="size-4" />
            Grant
          </Button>
        </form>
      )}
    </Card>
  );
}
