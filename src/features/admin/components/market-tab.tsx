"use client";

import { ArrowDownRight, ArrowUpRight, Eye, Plus, RefreshCw, Send } from "lucide-react";
import { useState, type FormEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { formatPrice } from "@/shared/lib/format";
import { Badge, Button, Card, EmptyState, ErrorState, LoadingRegion, Sheet, Skeleton, TextField } from "@/shared/ui";
import { useAdminMarketUpdates, useMarketUpdate, usePreviewMarket, usePublishMarketUpdate } from "../hooks/use-admin";
import { PanelTitle, formatDateTime, fromLocalInput, humanise, statusTone, toLocalInput } from "./admin-parts";

export function MarketTab({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useAdminMarketUpdates(leagueId);
  const publish = usePublishMarketUpdate(leagueId);
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start">
      <Card>
        <PanelTitle title="Market updates" description="Price movement is computed from a period, previewed, then published when no gameweek is open." />
        {isPending ? (
          <LoadingRegion label="Loading market updates" className="space-y-3">
            {Array.from({ length: 2 }, (_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-panel" />
            ))}
          </LoadingRegion>
        ) : isError ? (
          <ErrorState title="Market updates didn't load" message={error.message} onRetry={() => refetch()} />
        ) : data.length === 0 ? (
          <EmptyState className="py-12" icon={<RefreshCw />} title="No price updates" body="Preview a period to see who rises and who falls." />
        ) : (
          <ul className="divide-y divide-line">
            {data.map((update) => (
              <li key={update.id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {formatDateTime(update.periodStart)} – {formatDateTime(update.periodEnd)}
                    <Badge tone={statusTone(update.status)}>{humanise(update.status)}</Badge>
                  </p>
                  <p className="text-[0.8125rem] text-muted">
                    {update.changes} change{update.changes === 1 ? "" : "s"}
                    {update.publishedAt ? ` · published ${formatDateTime(update.publishedAt)}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setSelected(update.id)}>
                    <Eye aria-hidden className="size-4" />
                    View
                  </Button>
                  {update.status === "PREVIEW" && (
                    <Button size="sm" loading={publish.isPending && publish.variables === update.id} onClick={() => publish.mutate(update.id)}>
                      <Send aria-hidden className="size-4" />
                      Publish
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <PreviewForm leagueId={leagueId} onPreviewed={setSelected} />
      <MarketDetailSheet leagueId={leagueId} updateId={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function PreviewForm({ leagueId, onPreviewed }: { leagueId: string; onPreviewed: (id: string) => void }) {
  const preview = usePreviewMarket(leagueId);
  const [periodStart, setPeriodStart] = useState(toLocalInput(new Date(new Date().getTime() - 7 * 86_400_000).toISOString()));
  const [periodEnd, setPeriodEnd] = useState(toLocalInput());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    preview.mutate(
      { periodStart: fromLocalInput(periodStart), periodEnd: fromLocalInput(periodEnd) },
      { onSuccess: (detail) => onPreviewed(detail.id) },
    );
  };

  return (
    <Card>
      <PanelTitle title="New preview" description="A new preview supersedes any older unpublished one." />
      <form onSubmit={submit} className="space-y-4">
        <TextField label="Period start" type="datetime-local" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} required />
        <TextField label="Period end" type="datetime-local" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} required />
        <Button type="submit" className="w-full" loading={preview.isPending}>
          <Plus aria-hidden className="size-4" />
          Compute preview
        </Button>
      </form>
    </Card>
  );
}

function MarketDetailSheet({ leagueId, updateId, onClose }: { leagueId: string; updateId: string | null; onClose: () => void }) {
  const { data, isPending, isError, error, refetch } = useMarketUpdate(leagueId, updateId);

  return (
    <Sheet open={updateId !== null} onClose={onClose} title="Price update" description={data ? `${formatDateTime(data.periodStart)} – ${formatDateTime(data.periodEnd)}` : undefined}>
      {isPending ? (
        <div className="space-y-3 pb-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-control" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState title="Update didn't load" message={error.message} onRetry={() => refetch()} />
      ) : data ? (
        <div className="pb-2">
          <div className="mb-3 flex items-center justify-between gap-3">
            <Badge tone={statusTone(data.status)}>{humanise(data.status)}</Badge>
            <span className="text-[0.8125rem] text-muted">
              {data.changes} change{data.changes === 1 ? "" : "s"}
            </span>
          </div>
          <ul className="divide-y divide-line">
            {data.proposals.map((proposal) => {
              const rise = proposal.direction === "RISE";
              return (
                <li key={proposal.playerId} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{proposal.name}</p>
                    <p className="text-[0.75rem] text-subtle">{proposal.matchesPlayed} matches counted</p>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <span className="text-[0.8125rem] text-muted tabular-nums">{formatPrice(proposal.oldPrice)}</span>
                    <span className={cn("inline-flex items-center gap-1 font-display font-semibold tabular-nums", rise ? "text-success-ink" : "text-danger")}>
                      {rise ? <ArrowUpRight aria-hidden className="size-4" /> : <ArrowDownRight aria-hidden className="size-4" />}
                      {formatPrice(proposal.newPrice)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </Sheet>
  );
}
