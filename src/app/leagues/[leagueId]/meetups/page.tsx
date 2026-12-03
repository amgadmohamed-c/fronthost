import type { Metadata } from "next";
import { MeetupsView } from "@/features/meetups";

export const metadata: Metadata = { title: "Meetups" };

export default async function MeetupsPage({ params }: PageProps<"/leagues/[leagueId]/meetups">) {
  const { leagueId } = await params;
  return <MeetupsView leagueId={leagueId} />;
}
