export type GameweekStatus = "UPCOMING" | "OPEN" | "LOCKED" | "FINALIZED";
export type LeagueRole = "OWNER" | "ADMIN" | "MEMBER";
/** A league starts as a DRAFT: nothing can be played until an admin activates it. */
export type LeagueStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export interface Gameweek {
  id: string;
  number: number;
  status: GameweekStatus;
  /** ISO datetime: transfer/captain deadline */
  deadline: string;
}

export interface Club {
  code: string;
  name: string;
  color: string;
}

export interface Match {
  id: string;
  home: Club;
  away: Club;
  kickoff: string;
  venue: string;
  status: "SCHEDULED" | "LIVE" | "FINISHED";
  score?: [number, number];
}

export interface Member {
  id: string;
  name: string;
  initials: string;
}

export interface LeagueSummary {
  id: string;
  name: string;
  code: string;
  color: string;
  role: LeagueRole;
  status: LeagueStatus;
}

export interface League extends LeagueSummary {
  season: string;
  memberCount: number;
  members: Member[];
  me: Member;
  currentGameweek: Gameweek;
  totalGameweeks: number;
  nextMatch: Match | null;
  lastResult: Match | null;
  unreadNotifications: number;
  /** current invite code; only returned to owners/admins, else null */
  inviteCode: string | null;
}

/** Create returns one thing the summary can't carry: the code your mates need to join you. */
export interface CreatedLeague extends LeagueSummary {
  inviteCode: string;
}

/** Mock session default: where auth screens land after submit. */
export const DEFAULT_LEAGUE_ID = "sunday-league";
