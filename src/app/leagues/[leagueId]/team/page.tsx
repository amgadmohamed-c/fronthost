import type { Metadata } from "next";
import { MyTeamView } from "@/features/team";

export const metadata: Metadata = { title: "My Team" };

export default async function TeamPage({ params }: PageProps<"/leagues/[leagueId]/team">) {
  const { leagueId } = await params;
  return <MyTeamView leagueId={leagueId} />;
}
