import type { Metadata } from "next";
import { PlayersDirectoryView } from "@/features/players-directory";

export const metadata: Metadata = { title: "Players" };

export default async function PlayersPage({ params }: PageProps<"/leagues/[leagueId]/players">) {
  const { leagueId } = await params;
  return <PlayersDirectoryView leagueId={leagueId} />;
}
