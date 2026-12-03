import type { Metadata } from "next";
import { TableRace } from "@/features/leaderboard";
import { ActivationBanner, GameweekHero, NextUpStrip } from "@/features/leagues";
import { LivePitch } from "@/features/team";

export const metadata: Metadata = { title: "Overview" };

/** Overview = matchday board: gameweek moment → your five (tappable) + table race → next up tickets. */
export default async function OverviewPage({ params }: PageProps<"/leagues/[leagueId]">) {
  const { leagueId } = await params;
  return (
    <>
      <ActivationBanner leagueId={leagueId} />
      <GameweekHero leagueId={leagueId} />
      <div className="mt-4 grid grid-cols-1 gap-4 sm:mt-6 sm:gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <LivePitch leagueId={leagueId} />
        <TableRace leagueId={leagueId} />
      </div>
      <NextUpStrip leagueId={leagueId} />
    </>
  );
}
