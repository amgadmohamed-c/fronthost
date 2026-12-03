"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { initialsOf } from "@/shared/api";
import { useSession } from "@/shared/api/session-hooks";
import { PositionTag, type Position } from "@/features/players";
import { formatPrice } from "@/shared/lib/format";
import { stagger } from "@/shared/motion";
import { Avatar, Badge, Button, EmptyState, ErrorState, LoadingRegion, Skeleton, Table, Tabs, Td, TextField, Th, Tr, type Tone } from "@/shared/ui";
import { isClaimable, type DirectoryPlayer, type Eligibility } from "../domain/types";
import { useDebounced, useDirectory } from "../hooks/use-directory";
import { PlayerClaimSheet } from "./player-claim-sheet";

const PAGE_SIZE = 8;
const POSITIONS: (Position | "ALL")[] = ["ALL", "GK", "DEF", "MID", "ATT"];

const eligibilityBadge: Record<Eligibility, { tone: Tone; label: string } | null> = {
  ELIGIBLE: null,
  INELIGIBLE: { tone: "amber", label: "Ineligible" },
  ARCHIVED: { tone: "neutral", label: "Archived" },
};

export function DirectoryList({ leagueId }: { leagueId: string }) {
  const [q, setQ] = useState("");
  const [position, setPosition] = useState<Position | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [claim, setClaim] = useState<DirectoryPlayer | null>(null);
  const search = useDebounced(q);
  const session = useSession();
  const meId = session?.user.id;

  const { data, isPending, isError, error, refetch } = useDirectory(leagueId, { q: search, position, page, limit: PAGE_SIZE });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TextField
          label="Search players"
          hideLabel
          placeholder="Search by name"
          leadingIcon={<Search />}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          className="sm:max-w-xs"
        />
        <Tabs<Position | "ALL">
          label="Filter by position"
          idBase="players-position"
          value={position}
          onChange={(p) => {
            setPosition(p);
            setPage(1);
          }}
          items={POSITIONS.map((p) => ({ value: p, label: p }))}
        />
      </div>

      {isPending ? (
        <LoadingRegion label="Loading players" className="panel divide-y divide-line overflow-hidden">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="px-5 py-3.5">
              <Skeleton className="h-8 w-full" />
            </div>
          ))}
        </LoadingRegion>
      ) : isError ? (
        <ErrorState title="The roster didn't load" message={error.message} onRetry={() => refetch()} />
      ) : data.items.length === 0 ? (
        <EmptyState
          className="py-16"
          icon={<Search />}
          title="No players match"
          body="Try a different name or position filter."
        />
      ) : (
        <div className="panel overflow-hidden">
          <Table caption="League players">
            <thead>
              <tr>
                <Th>Player</Th>
                <Th>Pos</Th>
                <Th className="text-right">Rating</Th>
                <Th className="text-right">Salary</Th>
                <Th>Status</Th>
                <Th>
                  <span className="sr-only">Actions</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((player, i) => {
                const badge = eligibilityBadge[player.eligibility];
                const linked = player.linkedUserId !== null && player.linkedUserId === meId;
                const claimed = player.linkedUserId !== null;
                return (
                  <Tr key={player.id} className="animate-fade stagger" style={stagger(i)}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar initials={initialsOf(player.name)} />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-fg">{player.name}</p>
                          <p className={linked ? "text-[0.75rem] font-semibold text-primary" : "text-[0.75rem] text-subtle"}>
                            {linked ? "That's you" : claimed ? "Claimed" : "Unclaimed"}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <PositionTag position={player.position} />
                    </Td>
                    <Td className="text-right font-medium tabular-nums">{player.rating.toFixed(1)}</Td>
                    <Td className="text-right tabular-nums">{formatPrice(player.price)}</Td>
                    <Td>{badge ? <Badge tone={badge.tone}>{badge.label}</Badge> : <span className="text-subtle">—</span>}</Td>
                    <Td className="text-right">
                      {isClaimable(player) && (
                        <Button size="sm" variant="secondary" onClick={() => setClaim(player)}>
                          This is me
                        </Button>
                      )}
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </div>
      )}

      {!isPending && !isError && data.totalPages > 1 && (
        <nav className="flex items-center justify-between gap-3" aria-label="Pagination">
          <p className="text-sm text-muted tabular-nums">
            Page {data.page} of {data.totalPages} · {data.total} players
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" disabled={data.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              Previous
            </Button>
            <Button variant="secondary" size="sm" disabled={data.page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </nav>
      )}

      <PlayerClaimSheet leagueId={leagueId} player={claim} onClose={() => setClaim(null)} />
    </div>
  );
}
