import type { Metadata } from "next";
import { LeaderboardView } from "@/features/leaderboard";

export const metadata: Metadata = { title: "Leaderboard" };

export default async function LeaderboardPage({ params }: PageProps<"/leagues/[leagueId]/leaderboard">) {
  const { leagueId } = await params;
  return <LeaderboardView leagueId={leagueId} />;
}
