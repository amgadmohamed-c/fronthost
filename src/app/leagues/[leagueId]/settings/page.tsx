import type { Metadata } from "next";
import { SettingsView } from "@/features/settings";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ params }: PageProps<"/leagues/[leagueId]/settings">) {
  const { leagueId } = await params;
  return <SettingsView leagueId={leagueId} />;
}
