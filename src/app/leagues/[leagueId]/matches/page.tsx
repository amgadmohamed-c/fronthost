import type { Metadata } from "next";
import { MatchesView } from "@/features/matches";

export const metadata: Metadata = { title: "Matches" };

export default async function MatchesPage({ params }: PageProps<"/leagues/[leagueId]/matches">) {
  const { leagueId } = await params;
  return <MatchesView leagueId={leagueId} />;
}
