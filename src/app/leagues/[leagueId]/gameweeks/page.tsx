import type { Metadata } from "next";
import { GameweeksView } from "@/features/gameweeks";

export const metadata: Metadata = { title: "Gameweeks" };

export default async function GameweeksPage({ params }: PageProps<"/leagues/[leagueId]/gameweeks">) {
  const { leagueId } = await params;
  return <GameweeksView leagueId={leagueId} />;
}
