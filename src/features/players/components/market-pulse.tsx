"use client";

import Link from "next/link";
import { formatPrice } from "@/shared/lib/format";
import { Card, CardHeader, ErrorState, LoadingRegion, Skeleton } from "@/shared/ui";
import { useMarketMovers } from "../hooks/use-players";
import { PositionTag, PriceChange } from "./player-bits";

export function MarketPulse({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, refetch } = useMarketMovers(leagueId);
  return (
    <Card aria-labelledby="pulse-title">
      <CardHeader
        eyebrow="Since last gameweek"
        title={<span id="pulse-title">Market pulse</span>}
        action={
          <Link href={`/leagues/${leagueId}/market?sort=trend`} className="text-sm font-semibold text-primary hover:underline">
            Market
          </Link>
        }
      />
      {isPending ? (
        <LoadingRegion label="Loading market movers" className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </LoadingRegion>
      ) : isError ? (
        <ErrorState title="Market pulse unavailable" onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <p className="text-sm text-muted">Prices haven&apos;t moved yet. Check back after the first gameweek.</p>
      ) : (
        <ul className="divide-y divide-line/70">
          {data.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
              <PositionTag position={p.position} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
              <span className="text-sm text-muted tabular-nums">{formatPrice(p.price)}</span>
              <PriceChange value={p.priceChange} className="w-14 justify-end" />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
