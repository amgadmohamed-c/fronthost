"use client";

import { LayoutGrid, List, Shirt } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useLeague } from "@/features/leagues";
import { buttonStyles, Button, Card, CardHeader, EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton, Tabs, TextField, tabPanelProps } from "@/shared/ui";
import { useCreateTeam, useMyTeam, useSetCaptain } from "../hooks/use-team";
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
          />
        </div>
      </div>
    </>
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
