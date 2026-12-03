import type { CardType } from "@/features/cards";
import type {
  AdminApplication,
  AdminLinkRequest,
  AdminMember,
  AdminPlayer,
  Gameweek,
  GameweekPointsRow,
  MarketUpdateDetail,
  MarketUpdateSummary,
  Match,
  Meetup,
  RuleConfig,
  RuleVersionSummary,
  TeamOption,
} from "../domain/types";

const hours = (n: number) => new Date(Date.now() + n * 3_600_000).toISOString();
const days = (n: number) => hours(n * 24);

/** Admins of the mock league. `u1` is "you" (matches the league switcher's `me`). */
export const memberFixtures: AdminMember[] = [
  { userId: "u1", role: "ADMIN", joinedAt: days(-120), displayName: "Eyad" },
  { userId: "u2", role: "ADMIN", joinedAt: days(-118), displayName: "Bahr" },
  { userId: "u3", role: "MEMBER", joinedAt: days(-110), displayName: "Mando" },
  { userId: "u4", role: "MEMBER", joinedAt: days(-104), displayName: "Omar" },
  { userId: "u5", role: "MEMBER", joinedAt: days(-96), displayName: "Farghal" },
  { userId: "u6", role: "MEMBER", joinedAt: days(-88), displayName: "Amgad" },
  { userId: "u7", role: "MEMBER", joinedAt: days(-60), displayName: "3esmat" },
  { userId: "u8", role: "MEMBER", joinedAt: days(-32), displayName: "Abdelhameed" },
];

export const applicationFixtures: AdminApplication[] = [
  {
    id: "app-1",
    userId: "u9",
    applicantName: "Tarek",
    status: "PENDING",
    note: "Left back at school, played with Omar last season.",
    decisionNote: null,
    decidedAt: null,
    createdAt: days(-3),
  },
  {
    id: "app-2",
    userId: "u10",
    applicantName: "Hany",
    status: "PENDING",
    note: null,
    decisionNote: null,
    decidedAt: null,
    createdAt: days(-1),
  },
  {
    id: "app-3",
    userId: "u11",
    applicantName: "Sherif",
    status: "REJECTED",
    note: "Keeper, happy to rotate.",
    decisionNote: "We're full in goal this season — try again next window.",
    decidedAt: days(-14),
    createdAt: days(-16),
  },
];

export const linkRequestFixtures: AdminLinkRequest[] = [
  {
    id: "link-1",
    status: "PENDING",
    createdAt: days(-2),
    playerId: "hamza",
    playerName: "Hamza",
    requesterId: "u5",
    requesterName: "Farghal",
  },
  {
    id: "link-2",
    status: "PENDING",
    createdAt: days(-1),
    playerId: "neblo",
    playerName: "Neblo",
    requesterId: "u7",
    requesterName: "3esmat",
  },
  {
    id: "link-3",
    status: "APPROVED",
    createdAt: days(-20),
    playerId: "3wad",
    playerName: "3wad",
    requesterId: "u6",
    requesterName: "Amgad",
  },
];

// handle, position, rating, price, linkedUserId, eligibility
type PlayerRow = [string, AdminPlayer["position"], number, number, string | null, AdminPlayer["eligibility"]?];

const playerRows: PlayerRow[] = [
  ["eyad", "GK", 6.2, 6.2, "u1"],
  ["omar", "GK", 6.8, 6.8, "u4"],
  ["3bassy", "GK", 4.8, 4.8, null],
  ["amgad", "DEF", 6.6, 9.24, "u6"],
  ["belal", "DEF", 4.3, 6.02, null],
  ["attay", "DEF", 6.1, 8.54, null],
  ["khedr", "DEF", 5.8, 8.12, null],
  ["farghal", "MID", 7.2, 10.8, "u5"],
  ["bahr", "MID", 9.6, 14.4, "u2"],
  ["abdelhameed", "MID", 8.0, 12.0, "u8"],
  ["3wad", "MID", 6.1, 9.15, "u6"],
  ["3esmat", "MID", 7.5, 11.25, "u7"],
  ["khaled", "MID", 5.7, 8.55, null, "ARCHIVED"],
  ["ebrahim", "MID", 6.8, 10.2, null],
  ["mando", "ATT", 8.8, 12.32, "u3"],
  ["hamza", "ATT", 7.1, 9.94, null],
  ["neblo", "ATT", 7.2, 10.08, null, "INELIGIBLE"],
];

export const adminPlayerFixtures: AdminPlayer[] = playerRows.map(([handle, position, rating, price, linkedUserId, eligibility]) => ({
  id: handle,
  name: handle.charAt(0).toUpperCase() + handle.slice(1),
  position,
  secondaryPosition: null,
  rating,
  price,
  eligibility: eligibility ?? "ELIGIBLE",
  archived: eligibility === "ARCHIVED",
  source: "ADMIN_CREATED",
  linkedUserId,
}));

export const teamFixtures: TeamOption[] = [
  { id: "t1", name: "Bahr FC", ownerDisplayName: "Bahr" },
  { id: "t2", name: "Mando's Men", ownerDisplayName: "Mando" },
  { id: "t3", name: "Omar United", ownerDisplayName: "Omar" },
  { id: "t4", name: "Farghal Flyers", ownerDisplayName: "Farghal" },
  { id: "t5", name: "Amgad Athletic", ownerDisplayName: "Amgad" },
  { id: "t6", name: "3esmat City", ownerDisplayName: "3esmat" },
];

/** Same timeline as the rest of the mock: GW1–4 finalized, GW5 open, GW6 upcoming. */
export const adminGameweekFixtures: Gameweek[] = [
  { id: "gw1", number: 1, status: "FINALIZED", startsAt: days(-28), endsAt: days(-21), transferDeadline: days(-29), marketLocked: true },
  { id: "gw2", number: 2, status: "FINALIZED", startsAt: days(-21), endsAt: days(-14), transferDeadline: days(-22), marketLocked: true },
  { id: "gw3", number: 3, status: "FINALIZED", startsAt: days(-14), endsAt: days(-7), transferDeadline: days(-15), marketLocked: true },
  { id: "gw4", number: 4, status: "FINALIZED", startsAt: days(-7), endsAt: days(-3), transferDeadline: days(-8), marketLocked: true },
  { id: "gw5", number: 5, status: "OPEN", startsAt: days(2), endsAt: days(4), transferDeadline: hours(52), marketLocked: false },
  { id: "gw6", number: 6, status: "UPCOMING", startsAt: days(9), endsAt: days(11), transferDeadline: days(8), marketLocked: false },
];

export const adminMatchFixtures: Match[] = [
  { id: "m1", gameweekId: "gw4", status: "SCORED", scheduledAt: days(-4), scoreA: 5, scoreB: 1 },
  { id: "m2", gameweekId: "gw5", status: "LINEUP_FINALIZED", scheduledAt: hours(50), scoreA: null, scoreB: null },
  { id: "m3", gameweekId: "gw5", status: "SCHEDULED", scheduledAt: hours(52), scoreA: null, scoreB: null },
];

export const adminReservationFixtures: Meetup[] = [
  {
    id: "res5",
    title: "Cup night warm-up",
    location: "El Regala pitch",
    startsAt: days(3),
    timezone: "Africa/Cairo",
    rsvpDeadline: days(2),
    instructions: "Draft — confirm the pitch booking before publishing.",
    status: "DRAFT",
  },
  {
    id: "res1",
    title: "Sunday kickabout",
    location: "El Regala pitch",
    startsAt: days(2),
    timezone: "Africa/Cairo",
    rsvpDeadline: days(1),
    instructions: "Bring both shirts — bibs are on me. Meet at the gate 15 minutes early.",
    status: "PUBLISHED",
  },
  {
    id: "res2",
    title: "Midweek five-a-side",
    location: "Maadi sports hall",
    startsAt: days(4),
    timezone: "Africa/Cairo",
    rsvpDeadline: days(3),
    instructions: null,
    status: "PUBLISHED",
  },
  {
    id: "res3",
    title: "Season opener BBQ",
    location: "Nile garden",
    startsAt: days(-3),
    timezone: "Africa/Cairo",
    rsvpDeadline: days(-4),
    instructions: "Family welcome. Bring a chair.",
    status: "CLOSED",
  },
  {
    id: "res4",
    title: "Cup night",
    location: "El Regala pitch",
    startsAt: days(6),
    timezone: "Africa/Cairo",
    rsvpDeadline: days(5),
    instructions: null,
    status: "CANCELLED",
  },
];

export const ruleFixtures: RuleConfig = {
  version: 3,
  published: true,
  globalVersion: 1,
  initialBudget: 100,
  freeTransfersPerGameweek: 1,
  extraTransferPenaltyPoints: 4,
  captainMultiplier: 2,
  selfCaptainMultiplier: 1.5,
  startersCount: 5,
  maxSubstitutes: 1,
};

export const ruleVersionFixtures: RuleVersionSummary[] = [
  { id: "rv3", version: 3, globalVersion: 1, createdAt: days(-10) },
  { id: "rv2", version: 2, globalVersion: 1, createdAt: days(-40) },
  { id: "rv1", version: 1, globalVersion: 1, createdAt: days(-90) },
];

export const marketUpdateFixtures: MarketUpdateSummary[] = [
  { id: "mu2", status: "PREVIEW", periodStart: days(-7), periodEnd: days(0), publishedAt: null, changes: 2 },
  { id: "mu1", status: "PUBLISHED", periodStart: days(-14), periodEnd: days(-7), publishedAt: days(-7), changes: 3 },
];

export const marketDetailFixtures: Record<string, MarketUpdateDetail> = {
  mu2: {
    id: "mu2",
    status: "PREVIEW",
    periodStart: days(-7),
    periodEnd: days(0),
    changes: 2,
    proposals: [
      { playerId: "bahr", name: "Bahr", oldPrice: 14.4, newPrice: 15.12, direction: "RISE", matchesPlayed: 2 },
      { playerId: "belal", name: "Belal", oldPrice: 6.02, newPrice: 5.72, direction: "FALL", matchesPlayed: 2 },
    ],
  },
  mu1: {
    id: "mu1",
    status: "PUBLISHED",
    periodStart: days(-14),
    periodEnd: days(-7),
    changes: 3,
    proposals: [
      { playerId: "mando", name: "Mando", oldPrice: 11.2, newPrice: 12.32, direction: "RISE", matchesPlayed: 3 },
      { playerId: "omar", name: "Omar", oldPrice: 7.0, newPrice: 6.8, direction: "FALL", matchesPlayed: 3 },
      { playerId: "amgad", name: "Amgad", oldPrice: 8.4, newPrice: 9.24, direction: "RISE", matchesPlayed: 3 },
    ],
  },
};

export const gameweekPointsFixtures: Record<string, GameweekPointsRow[]> = {
  gw4: [
    { rank: 1, teamId: "t1", teamName: "Bahr FC", totalPoints: 49, playersPoints: 49, transferPenalty: 0 },
    { rank: 2, teamId: "t3", teamName: "Omar United", totalPoints: 44, playersPoints: 48, transferPenalty: 4 },
    { rank: 3, teamId: "t5", teamName: "Amgad Athletic", totalPoints: 38, playersPoints: 38, transferPenalty: 0 },
    { rank: 4, teamId: "t2", teamName: "Mando's Men", totalPoints: 31, playersPoints: 31, transferPenalty: 0 },
    { rank: 5, teamId: "t6", teamName: "3esmat City", totalPoints: 27, playersPoints: 27, transferPenalty: 0 },
    { rank: 6, teamId: "t4", teamName: "Farghal Flyers", totalPoints: 22, playersPoints: 26, transferPenalty: 4 },
  ],
};

export const CARD_TYPES: CardType[] = ["TRIPLE_CAPTAIN", "WILDCARD", "FREE_HIT", "BENCH_BOOST"];
