import type { Metadata } from "next";
import { AdminView } from "@/features/admin";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage({ params }: PageProps<"/leagues/[leagueId]/admin">) {
  const { leagueId } = await params;
  return <AdminView leagueId={leagueId} />;
}
