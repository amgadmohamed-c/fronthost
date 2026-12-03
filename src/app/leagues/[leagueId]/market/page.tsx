import type { Metadata } from "next";
import { PlayerSelect } from "@/features/players";

export const metadata: Metadata = { title: "Player Market" };

/** Market = character-select screen (featured player, stat bars, roster, sign). Budget lives inside it. */
export default async function MarketPage({ params }: PageProps<"/leagues/[leagueId]/market">) {
  const { leagueId } = await params;
  return <PlayerSelect leagueId={leagueId} />;
}
