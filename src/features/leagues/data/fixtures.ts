import type { Club, League } from "../domain/types";

const hours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

export const clubs: Record<string, Club> = {
  HMS: { code: "HMS", name: "Hoomies FC", color: "#1F7A4D" },
  NOX: { code: "NOX", name: "Night Owls", color: "#3E5F8A" },
  DUN: { code: "DUN", name: "Dune Rovers", color: "#B57A2E" },
  CNL: { code: "CNL", name: "Canal Street", color: "#7B5E9A" },
};

// Managers are the league's own players (same handles as the market). members[0] is the signed-in user.
const members = ["Eyad", "Bahr", "Mando", "Omar", "Farghal", "Amgad", "3esmat", "Abdelhameed"].map((name, i) => ({
  id: `u${i + 1}`,
  name,
  initials: name.slice(0, 2).toUpperCase(),
}));

export const leagueFixtures: League[] = [
  {
    id: "sunday-league",
    name: "Hoomies Sunday League",
    code: "HSL",
    color: "#1F7A4D",
    role: "ADMIN",
    status: "ACTIVE",
    season: "Season 3 · Autumn 2026",
    memberCount: members.length,
    members,
    me: members[0]!,
    currentGameweek: { id: "gw5", number: 5, status: "OPEN", deadline: hours(52) },
    totalGameweeks: 12,
    nextMatch: { id: "m9", home: clubs.HMS!, away: clubs.NOX!, kickoff: hours(54), venue: "Zamalek Club, Pitch 3", status: "SCHEDULED" },
    lastResult: { id: "m8", home: clubs.DUN!, away: clubs.CNL!, kickoff: hours(-118), venue: "Maadi 5s", status: "FINISHED", score: [2, 3] },
    unreadNotifications: 3,
    inviteCode: "HSL-2026",
  },
  {
    id: "office-five",
    name: "Office Five-a-Side",
    code: "OFS",
    color: "#3E5F8A",
    role: "MEMBER",
    status: "ACTIVE",
    season: "Season 1 · 2026",
    memberCount: 4,
    members: members.slice(0, 4),
    me: members[0]!,
    currentGameweek: { id: "ofs-gw2", number: 2, status: "LOCKED", deadline: hours(-6) },
    totalGameweeks: 8,
    nextMatch: null,
    lastResult: null,
    unreadNotifications: 0,
    inviteCode: null,
  },
];
