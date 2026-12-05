import { squadSize, type MyTeam } from "@/features/team";
import { formatPrice } from "@/shared/lib/format";
import { LoadingRegion, Skeleton } from "@/shared/ui";

/** Budget left + squad fill. Token-driven, so it renders on paper or inside `.night-theme`. */
export function BudgetMeter({ team, pending }: { team: MyTeam | null | undefined; pending: boolean }) {
  if (pending)
    return (
      <LoadingRegion label="Loading budget">
        <Skeleton className="h-14 w-full rounded-control lg:w-80" />
      </LoadingRegion>
    );
  if (!team) return <p className="text-sm text-muted">No squad yet: your first signing starts it.</p>;
  const used = team.budget.total > 0 ? Math.min(1, Math.max(0, team.budget.spent / team.budget.total)) : 0;
  const filled = team.slots.filter((s) => s.player).length;
  const gks = team.slots.filter((s) => s.role === "STARTER" && s.player?.position === "GK").length;
  return (
    <dl className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-end gap-x-6 gap-y-1 lg:w-96">
      <div className="min-w-0">
        <dt className="text-[0.75rem] font-medium tracking-[0.06em] text-muted uppercase">Budget left</dt>
        <dd className="font-display text-2xl leading-tight font-bold tabular-nums">
          {formatPrice(team.budget.remaining)}
          <span className="ml-1.5 text-sm font-medium text-muted">of {team.budget.total.toFixed(2)}</span>
        </dd>
      </div>
      <div className="text-right">
        <dt className="text-[0.75rem] font-medium tracking-[0.06em] text-muted uppercase">Squad</dt>
        <dd className="font-display text-2xl leading-tight font-bold tabular-nums">
          {filled}
          <span className="text-muted">/{squadSize(team.rules)}</span>
        </dd>
      </div>
      <dd className="col-span-2 mt-1">
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-hover" role="img" aria-label={`${Math.round(used * 100)}% of the budget used`}>
          <div className="h-full origin-left rounded-full bg-primary transition-transform duration-(--dur-reveal) ease-out-expo" style={{ transform: `scaleX(${used})` }} />
        </div>
        <p className="mt-1 text-[0.75rem] text-muted">
          {team.rules.starters} + {team.rules.subs} sub · {gks}/{team.rules.goalkeepers} GK · {team.rules.formation}
        </p>
      </dd>
    </dl>
  );
}
