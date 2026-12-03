import type { Metadata } from "next";
import { ComingSoon } from "@/features/app-shell";

export const metadata: Metadata = { title: "Coming soon" };

/** Tier B sections (gameweeks, matches, meetups, cards, activity, settings, admin, players, join). */
export default function SectionPlaceholder() {
  return <ComingSoon />;
}
