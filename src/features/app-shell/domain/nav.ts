import {
  Bell,
  CalendarDays,
  Layers,
  LayoutDashboard,
  MapPin,
  Settings,
  ShieldCheck,
  Shirt,
  Store,
  Swords,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  /** path segment after /leagues/[id]; "" = overview */
  segment: string;
  label: string;
  short?: string;
  Icon: LucideIcon;
  group: "Play" | "League";
  /** false = Tier B placeholder for now */
  ready: boolean;
  adminOnly?: boolean;
}

export const NAV: NavItem[] = [
  { segment: "", label: "Overview", Icon: LayoutDashboard, group: "Play", ready: true },
  { segment: "team", label: "My Team", short: "My team", Icon: Shirt, group: "Play", ready: true },
  { segment: "market", label: "Player Market", short: "Market", Icon: Store, group: "Play", ready: true },
  { segment: "leaderboard", label: "Leaderboard", Icon: Trophy, group: "Play", ready: true },
  { segment: "gameweeks", label: "Gameweeks", Icon: CalendarDays, group: "League", ready: true },
  { segment: "matches", label: "Matches", Icon: Swords, group: "League", ready: true },
  { segment: "players", label: "Players", Icon: Users, group: "League", ready: true },
  { segment: "meetups", label: "Meetups", Icon: MapPin, group: "League", ready: true },
  { segment: "cards", label: "Cards", Icon: Layers, group: "League", ready: true },
  { segment: "activity", label: "Activity", Icon: Bell, group: "League", ready: true },
  { segment: "settings", label: "Settings", Icon: Settings, group: "League", ready: true },
  { segment: "admin", label: "Admin", Icon: ShieldCheck, group: "League", ready: true, adminOnly: true },
];

/**
 * Sections on the rotary dial, in dial order (index = Rive item slot in rive/rotary-dial/generate.py).
 * Activity and Settings are not on the dial: they live behind the top bar's bell and avatar.
 */
export const DIAL_SEGMENTS = ["", "team", "market", "leaderboard", "gameweeks", "matches", "players", "meetups", "cards", "admin"] as const;

export const dialItems = (isAdmin: boolean) =>
  DIAL_SEGMENTS.map((s) => NAV.find((n) => n.segment === s)!).filter((n) => !n.adminOnly || isAdmin);

export const EXTRA_SECTIONS: Record<string, string> = { join: "Create or join a league" };

export const sectionLabel = (segment: string) => NAV.find((n) => n.segment === segment)?.label ?? EXTRA_SECTIONS[segment] ?? "This section";

export const hrefFor = (leagueId: string, segment: string) => `/leagues/${leagueId}${segment ? `/${segment}` : ""}`;
