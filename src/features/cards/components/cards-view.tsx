"use client";

import { Armchair, Crown, Layers, Shuffle, Zap, type LucideIcon } from "lucide-react";
import { stagger } from "@/shared/motion";
import { cn } from "@/shared/lib/cn";
import { Badge, Button, EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton } from "@/shared/ui";
import { CARD_META, CARD_ORDER, CARD_SOURCE_LABEL, type CardType, type FantasyCard } from "../domain/types";
import { useActivateCard, useCancelCard, useMyCards } from "../hooks/use-cards";

const ICONS: Record<CardType, LucideIcon> = {
  TRIPLE_CAPTAIN: Crown,
  WILDCARD: Shuffle,
  FREE_HIT: Zap,
  BENCH_BOOST: Armchair,
};

export function CardsView({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useMyCards(leagueId);
  const activate = useActivateCard(leagueId);
  const cancel = useCancelCard(leagueId);

  const header = (
    <PageHeader
      eyebrow="Cards"
      title="One shot each. Spend them well."
      description="Cards are single-gameweek boosts. Activate one before the deadline; cancel it any time before the window closes."
    />
  );

  if (isPending)
    return (
      <>
        {header}
        <LoadingRegion label="Loading your cards" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-panel" />
          ))}
        </LoadingRegion>
      </>
    );
  if (isError)
    return (
      <>
        {header}
        <ErrorState title="Your cards didn't load" message={error.message} onRetry={() => refetch()} />
      </>
    );
  if (data.length === 0)
    return (
      <>
        {header}
        <EmptyState className="py-16" icon={<Layers />} title="No cards yet" body="Your admin grants cards at the start of the season. Check back once the league is activated." />
      </>
    );

  const byType = new Map(data.map((c) => [c.type, c]));
  const pendingType = activate.isPending ? activate.variables : undefined;

  return (
    <>
      {header}
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {CARD_ORDER.map((type, i) => {
          const card = byType.get(type);
          if (!card) return null;
          return (
            <li key={card.inventoryId} className="animate-rise stagger" style={stagger(i)}>
              <CardTile
                type={type}
                card={card}
                activating={pendingType === type}
                cancelling={cancel.isPending && cancel.variables === card.usageId}
                onActivate={() => activate.mutate(type)}
                onCancel={() => card.usageId && cancel.mutate(card.usageId)}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}

function CardTile({
  type,
  card,
  activating,
  cancelling,
  onActivate,
  onCancel,
}: {
  type: CardType;
  card: FantasyCard;
  activating: boolean;
  cancelling: boolean;
  onActivate: () => void;
  onCancel: () => void;
}) {
  const Icon = ICONS[type];
  const meta = CARD_META[type];
  const active = card.activeNow;
  const spent = !card.available && !active;

  return (
    <section
      className={cn(
        "panel relative flex h-full flex-col p-5 transition-colors duration-(--dur-quick) sm:p-6",
        active && "border-primary bg-accent-soft/50",
        spent && "opacity-70",
      )}
      aria-label={meta.name}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={cn("flex size-12 items-center justify-center rounded-panel border border-line bg-surface-hover text-primary", spent && "text-subtle")}>
          <Icon aria-hidden className="size-6" />
        </span>
        {active ? (
          <Badge tone="accent">Active</Badge>
        ) : spent ? (
          <Badge tone="neutral">Used</Badge>
        ) : (
          <Badge tone="success">Ready</Badge>
        )}
      </div>

      <h2 className="mt-4 text-lg font-semibold">{meta.name}</h2>
      <p className="mt-1 flex-1 text-sm text-muted">{meta.blurb}</p>
      <p className="mt-3 text-[0.75rem] text-subtle">{CARD_SOURCE_LABEL[card.source]}</p>

      <div className="mt-4">
        {active ? (
          <Button variant="secondary" size="sm" loading={cancelling} onClick={onCancel}>
            Cancel activation
          </Button>
        ) : spent ? (
          <p className="text-[0.8125rem] text-muted">Spent in gameweek {card.usedInGameweekId ? card.usedInGameweekId.replace(/^gw/, "") : "—"}.</p>
        ) : (
          <Button size="sm" loading={activating} onClick={onActivate}>
            Activate
          </Button>
        )}
      </div>
    </section>
  );
}
