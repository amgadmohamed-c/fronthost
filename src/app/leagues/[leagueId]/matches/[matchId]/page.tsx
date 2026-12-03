import type { Metadata } from "next";
import { MatchDetailView } from "@/features/matches";

export const metadata: Metadata = { title: "Match" };

export default async function MatchPage({ params }: PageProps<"/leagues/[leagueId]/matches/[matchId]">) {
  const { leagueId, matchId } = await params;
  return <MatchDetailView leagueId={leagueId} matchId={matchId} />;
}
