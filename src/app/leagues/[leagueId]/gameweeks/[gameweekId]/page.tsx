import type { Metadata } from "next";
import { GameweekDetailView } from "@/features/gameweeks";

export const metadata: Metadata = { title: "Gameweek" };

export default async function GameweekPage({ params }: PageProps<"/leagues/[leagueId]/gameweeks/[gameweekId]">) {
  const { leagueId, gameweekId } = await params;
  return <GameweekDetailView leagueId={leagueId} gameweekId={gameweekId} />;
}
