import type { Metadata } from "next";
import { CardsView } from "@/features/cards";

export const metadata: Metadata = { title: "Cards" };

export default async function CardsPage({ params }: PageProps<"/leagues/[leagueId]/cards">) {
  const { leagueId } = await params;
  return <CardsView leagueId={leagueId} />;
}
