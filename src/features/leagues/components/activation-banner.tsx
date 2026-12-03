"use client";

import { Archive, Rocket } from "lucide-react";
import { Button, Card } from "@/shared/ui";
import { useActivateLeague, useLeague } from "../hooks/use-leagues";

/**
 * A league starts as a DRAFT: until an admin activates it, creating a team or a gameweek is rejected
 * with LEAGUE_NOT_ACTIVE. Surface the one action that fixes that wherever the manager is standing.
 * Renders nothing once the league is ACTIVE.
 */
export function ActivationBanner({ leagueId }: { leagueId: string }) {
  const { data: league } = useLeague(leagueId);
  const activate = useActivateLeague(leagueId);

  if (!league || league.status === "ACTIVE") return null;

  if (league.status === "ARCHIVED")
    return (
      <Card className="mb-6">
        <p className="flex items-center gap-2 font-semibold">
          <Archive aria-hidden className="size-4 text-muted" />
          {league.name} is archived
        </p>
        <p className="mt-1 text-sm text-muted">An archived league is read-only. Ask an admin if it needs to come back.</p>
      </Card>
    );

  const canActivate = league.role === "OWNER" || league.role === "ADMIN";
  return (
    <Card className="mb-6 border-amber/50 bg-amber/[0.06]">
      <p className="flex items-center gap-2 font-semibold">
        <Rocket aria-hidden className="size-4 text-amber" />
        {league.name} is still a draft
      </p>
      <p className="mt-1 text-sm text-muted">
        {canActivate
          ? "Activate the league to start the season. It publishes the first rule version and unlocks teams, gameweeks and the market."
          : "An admin has to activate this league before anyone can pick a team or play a gameweek."}
      </p>
      {canActivate && (
        <Button className="mt-4" loading={activate.isPending} onClick={() => activate.mutate()}>
          <Rocket aria-hidden className="size-4" />
          Activate league
        </Button>
      )}
    </Card>
  );
}
