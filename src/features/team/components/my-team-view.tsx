"use client";

import { LayoutGrid, List, Shirt, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useLeague } from "@/features/leagues";
import { formatPrice } from "@/shared/lib/format";
import { buttonStyles, Button, Card, CardHeader, EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton, Tabs, TextField, tabPanelProps } from "@/shared/ui";
import { repairPlan } from "../domain/repair";
import { canEditTeam, type MyTeam } from "../domain/types";
import { useCreateTeam, useMyTeam, useRepairSquad, useSetCaptain } from "../hooks/use-team";
import { SlotPanel } from "./slot-panel";
import { SquadList } from "./squad-list";
import { TeamPitch } from "./team-pitch";
import { TeamSummary } from "./team-summary";

type View = "pitch" | "list";

export function MyTeamView({ leagueId }: { leagueId: string }) {
  const { data: team, isPending, isError, error, refetch } = useMyTeam(leagueId);
  const [view, setView] = useState<View>("pitch");
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [pulse, setPulse] = useState(0);
  const setCaptain = useSetCaptain(leagueId, () => setPulse((n) => n + 1));

  if (isPending) return <TeamSkeleton />;
  if (isError)
    return (
      <>
        <PageHeader eyebrow="My team" title="Your five" />
        <ErrorState title="Your team didn't load" message={error.message} onRetry={() => refetch()} />
      </>
    );
  if (!team) return <NoTeamState leagueId={leagueId} />;

  const selectedSlot = team.slots.find((s) => s.id === selectedSlotId) ?? null;
  const toggle = (id: string) => setSelectedSlotId((cur) => (cur === id ? null : id));

  return (
    <>
      <PageHeader
        eyebrow={`My team · ${team.totalPoints} pts · Rank ${team.rank} of ${team.managers}`}
        title={team.name}
        actions={
          <Tabs<View>
            idBase="team-view"
            label="Team view"
            value={view}
            onChange={setView}
            items={[
              { value: "pitch", label: <><LayoutGrid aria-hidden /> Pitch</> },
              { value: "list", label: <><List aria-hidden /> List</> },
            ]}
          />
        }
      />
      <TeamSummary team={team} />
      <RepairSquadCard team={team} leagueId={leagueId} onFixed={() => setSelectedSlotId(null)} />
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div {...tabPanelProps("team-view", view)} className="min-w-0 rounded-[22px] focus-visible:outline-offset-4">
          {view === "pitch" ? (
            <TeamPitch team={team} selectedSlotId={selectedSlotId} onSelect={toggle} pulseCaptainKey={pulse} />
          ) : (
            <SquadList team={team} selectedSlotId={selectedSlotId} onSelect={toggle} />
          )}
        </div>
        <div className="lg:sticky lg:top-24">
          <SlotPanel
            team={team}
            slot={selectedSlot}
            leagueId={leagueId}
            onSetCaptain={(id) => setCaptain.mutate(id)}
            captainPending={setCaptain.isPending}
            onSubstituted={setSelectedSlotId}
            onSold={() => setSelectedSlotId(null)}
          />
        </div>
      </div>
    </>
  );
}

/**
 * Teams deployed before the fixed 1-2-1 rule can carry a second defender in the XI or two players
 * on a one-seat bench. This card offers the one-click repair: keep the best legal XI plus the sub,
 * sell everyone who can't be fielded and credit their price back.
 */
function RepairSquadCard({ team, leagueId, onFixed }: { team: MyTeam; leagueId: string; onFixed?: () => void }) {
  const plan = repairPlan(team);
  const repair = useRepairSquad(leagueId);
  const [confirming, setConfirming] = useState(false);
  if (!plan.needed) return null;

  const editable = canEditTeam(team);
  const shape = team.rules.formations[0] ?? "the league shape";
  const names = plan.sell.map((slot) => slot.player.name);
  const sold = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];

  return (
    <section aria-labelledby="repair-title" className="mt-6 rounded-panel border border-amber-ink/30 bg-amber-soft p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-ink" />
        <div className="min-w-0 flex-1">
          <h2 id="repair-title" className="font-semibold text-balance">
            Your squad doesn&apos;t fit {shape}
          </h2>
          <p className="mt-1 text-sm text-pretty text-muted">
            {plan.sell.length ? (
              <>
                Selling <strong className="text-fg">{sold}</strong> returns <strong className="text-fg tabular-nums">{formatPrice(plan.refund)}</strong>. That leaves a legal {shape}: one
                keeper, one defender, two midfielders, one attacker and one sub — with the money available to fill any gap.
              </>
            ) : (
              <>The bench has more players than {shape} allows. Rebalancing moves the spare player to the single sub seat.</>
            )}
          </p>
          {confirming ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="danger"
                loading={repair.isPending}
                onClick={() =>
                  repair.mutate(undefined, {
                    onSuccess: () => {
                      setConfirming(false);
                      onFixed?.();
                    },
                  })
                }
              >
                {plan.sell.length ? `Confirm — sell ${plan.sell.length === 1 ? "player" : `${plan.sell.length} players`}` : "Rebalance my squad"}
              </Button>
              <Button size="sm" variant="ghost" disabled={repair.isPending} onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button size="sm" className="mt-3" disabled={!editable} onClick={() => setConfirming(true)}>
              Fix squad
            </Button>
          )}
          {!editable && <p className="mt-2 text-[0.8125rem] text-amber-ink">The gameweek is locked — repairs reopen next week.</p>}
        </div>
      </div>
    </section>
  );
}

/**
 * No team yet. Two reasons: the league is still a draft (nothing can be created), or it is active
 * and the manager simply hasn't entered — in which case this is the create-team form.
 */
function NoTeamState({ leagueId }: { leagueId: string }) {
  const { data: league } = useLeague(leagueId);
  const create = useCreateTeam(leagueId);
  const [name, setName] = useState("");

  const draft = league?.status === "DRAFT";
  const canActivate = league?.role === "OWNER" || league?.role === "ADMIN";

  if (draft)
    return (
      <>
        <PageHeader eyebrow="My team" title="No squad yet" />
        <EmptyState
          className="py-16"
          icon={<Shirt />}
          title="The season hasn't started"
          body={`${league?.name ?? "This league"} is still a draft. An admin has to activate it before teams and gameweeks can be created.`}
          action={
            canActivate ? (
              <Link href={`/leagues/${leagueId}/admin`} className={buttonStyles({ size: "lg" })}>
                Activate in the admin console
              </Link>
            ) : undefined
          }
        />
      </>
    );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate(name.trim());
  };

  return (
    <>
      <PageHeader eyebrow="My team" title="No squad yet" />
      <Card className="mx-auto max-w-md">
        <CardHeader eyebrow="Get started" title="Create your team" />
        <p className="text-sm text-muted">
          Name your team to enter the league, then sign five starters and a sub from the market — all within budget, before the deadline.
        </p>
        <form onSubmit={submit} className="mt-4 space-y-4">
          <TextField
            label="Team name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Eyad's Hoomies"
            autoComplete="off"
            maxLength={50}
            required
            minLength={3}
          />
          <Button type="submit" className="w-full" loading={create.isPending}>
            Create team
          </Button>
        </form>
      </Card>
    </>
  );
}

function TeamSkeleton() {
  return (
    <LoadingRegion label="Loading your team">
      <div className="mb-8 space-y-3">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-10 w-72 max-w-full" />
      </div>
      <Skeleton className="h-24 w-full rounded-panel" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="mx-auto aspect-[50/70] w-full max-w-[400px] rounded-[22px]" />
        <Skeleton className="h-64 w-full rounded-panel" />
      </div>
    </LoadingRegion>
  );
}
