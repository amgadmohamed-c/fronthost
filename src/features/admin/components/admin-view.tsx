"use client";

import { CalendarDays, ClipboardList, Layers, MapPin, Scale, ShieldCheck, Trophy, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ActivationBanner, useLeague } from "@/features/leagues";
import { EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton, Tabs, tabPanelProps, type TabItem } from "@/shared/ui";
import { CompetitionTab } from "./competition-tab";
import { MarketTab } from "./market-tab";
import { MeetupsTab } from "./meetups-tab";
import { MembersTab } from "./members-tab";
import { RequestsTab } from "./requests-tab";
import { RosterTab } from "./roster-tab";
import { RulesTab } from "./rules-tab";
import { ScoringTab } from "./scoring-tab";

type AdminTab = "members" | "requests" | "roster" | "competition" | "meetups" | "rules" | "market" | "scoring";

const TABS: TabItem<AdminTab>[] = [
  { value: "members", label: <><Users aria-hidden />Members</> },
  { value: "requests", label: <><ClipboardList aria-hidden />Requests</> },
  { value: "roster", label: <><Layers aria-hidden />Roster</> },
  { value: "competition", label: <><CalendarDays aria-hidden />Competition</> },
  { value: "meetups", label: <><MapPin aria-hidden />Meetups</> },
  { value: "rules", label: <><Scale aria-hidden />Rules</> },
  { value: "market", label: <><Trophy aria-hidden />Market</> },
  { value: "scoring", label: <><ShieldCheck aria-hidden />Scoring</> },
];

const PANEL: Record<AdminTab, (props: { leagueId: string }) => ReactNode> = {
  members: MembersTab,
  requests: RequestsTab,
  roster: RosterTab,
  competition: CompetitionTab,
  meetups: MeetupsTab,
  rules: RulesTab,
  market: MarketTab,
  scoring: ScoringTab,
};

/** Admin console: role-gated, one tab per write surface. */
export function AdminView({ leagueId }: { leagueId: string }) {
  const { data: league, isPending, isError, error, refetch } = useLeague(leagueId);
  const [tab, setTab] = useState<AdminTab>("members");

  const header = (
    <PageHeader
      eyebrow="Admin"
      title="Run the league."
      description="Members, requests, the roster, fixtures, rules and scoring — every write the season needs, in one place."
    />
  );

  if (isPending)
    return (
      <>
        {header}
        <LoadingRegion label="Checking your access" className="space-y-4">
          <Skeleton className="h-10 w-2/3 max-w-lg rounded-control" />
          <Skeleton className="h-56 w-full rounded-panel" />
        </LoadingRegion>
      </>
    );
  if (isError) return <>{header}<ErrorState title="Couldn't check your access" message={error.message} onRetry={() => refetch()} /></>;

  const isAdmin = league?.role === "ADMIN" || league?.role === "OWNER";
  if (!isAdmin)
    return (
      <>
        {header}
        <EmptyState
          className="py-16"
          icon={<ShieldCheck />}
          title="Admins only"
          body="Ask a league admin if you need something changed. You can still manage your own team and picks."
        />
      </>
    );

  const Panel = PANEL[tab];

  return (
    <>
      {header}
      <ActivationBanner leagueId={leagueId} />
      <div className="mb-6 -mx-1 overflow-x-auto px-1 pb-1">
        <Tabs items={TABS} value={tab} onChange={setTab} label="Admin sections" idBase="admin" />
      </div>
      <div {...tabPanelProps("admin", tab)}>
        <Panel leagueId={leagueId} />
      </div>
    </>
  );
}
