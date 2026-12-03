import { redirect } from "next/navigation";
import { DEFAULT_LEAGUE_ID, FirstLeague } from "@/features/leagues";
import { isApiEnabled } from "@/shared/api";

/** Fixtures know one league, so mock mode deep-links straight to it. */
export default function LeaguesIndex() {
  if (!isApiEnabled()) redirect(`/leagues/${DEFAULT_LEAGUE_ID}`);
  // Real backend: the manager's league list is client data (session in localStorage).
  return <FirstLeague />;
}
