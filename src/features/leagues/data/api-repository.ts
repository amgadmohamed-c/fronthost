import { ApiError, apiFetch, crestCode, crestColor, initialsOf, type Dto } from "@/shared/api";
import type { CreatedLeague, Gameweek, GameweekStatus, League, LeagueSummary, Member } from "../domain/types";
import type { CreateLeagueInput, LeaguesRepository } from "./repository";

type LeagueDto = Dto<"LeagueWithRoleResponseDto">;
type GameweekDto = Dto<"GameweekResponseDto">;

/** Server messages are written for the UI: surface them, only fall back when they're missing. */
function friendly(err: unknown, fallback: string): Error {
  if (err instanceof ApiError) return err.status === 0 ? err : new Error(err.message || fallback);
  return new Error(fallback);
}

/** `SCORING` = locked for play, points being tallied: the app only knows `LOCKED`. */
const STATUS: Record<GameweekDto["status"], GameweekStatus> = {
  UPCOMING: "UPCOMING",
  OPEN: "OPEN",
  LOCKED: "LOCKED",
  SCORING: "LOCKED",
  FINALIZED: "FINALIZED",
};

const toSummary = (dto: LeagueDto): LeagueSummary => ({
  id: dto.id,
  name: dto.name,
  // The API has no crest for a league (and the invite code is a different thing): derive one.
  code: crestCode(dto.name),
  color: crestColor(dto.name),
  role: dto.myRole,
  status: dto.status,
});

const toGameweek = (dto: GameweekDto): Gameweek => ({
  id: dto.id,
  number: dto.number,
  status: STATUS[dto.status],
  deadline: dto.transferDeadline,
});

/** The hero follows the moment: open, then being scored, then the next one to come. */
function pickCurrentGameweek(list: Gameweek[]): Gameweek {
  const current =
    list.find((g) => g.status === "OPEN") ?? list.find((g) => g.status === "LOCKED") ?? list.find((g) => g.status === "UPCOMING") ?? list[list.length - 1];
  // A league that hasn't scheduled its first gameweek yet still has to render the hero.
  return current ?? { id: "", number: 0, status: "UPCOMING", deadline: new Date(Date.now() + 7 * 86_400_000).toISOString() };
}

export const apiLeaguesRepository: LeaguesRepository = {
  async listLeagues(): Promise<LeagueSummary[]> {
    const leagues = await apiFetch<LeagueDto[]>("/api/v1/leagues");
    return leagues.map(toSummary);
  },

  /** League + members + gameweeks + unread count + who I am: five endpoints, one view model. */
  async getLeague(leagueId: string): Promise<League> {
    const base = `/api/v1/leagues/${leagueId}`;
    const [dto, memberDtos, gameweekDtos, unread, me] = await Promise.all([
      apiFetch<LeagueDto>(base),
      apiFetch<Dto<"LeagueMemberResponseDto">[]>(`${base}/members`),
      apiFetch<GameweekDto[]>(`${base}/gameweeks`),
      apiFetch<Dto<"UnreadCountResponseDto">>("/api/v1/notifications/unread-count").catch(() => ({ unread: 0 })),
      apiFetch<Dto<"MeResponseDto">>("/api/v1/users/me"),
    ]);

    const myName = me.profile?.displayName ?? me.email;
    const members: Member[] = memberDtos.map((m) => {
      const name = m.displayName ?? (m.userId === me.id ? myName : "Manager");
      return { id: m.userId, name, initials: initialsOf(name) };
    });
    const gameweeks = gameweekDtos.map(toGameweek);

    return {
      ...toSummary(dto),
      // No season field in the API: the league's own start date is the closest anchor.
      season: `Season ${new Date(dto.activatedAt ?? dto.createdAt).getFullYear()}`,
      memberCount: members.length,
      members,
      me: members.find((m) => m.id === me.id) ?? { id: me.id, name: myName, initials: initialsOf(myName) },
      currentGameweek: pickCurrentGameweek(gameweeks),
      totalGameweeks: gameweeks.length,
      // `MatchResponseDto` carries no club identity, so a fixture strip would be invented data.
      nextMatch: null,
      lastResult: null,
      unreadNotifications: unread.unread,
      inviteCode: dto.inviteCode ?? null,
    };
  },

  /** POST /leagues: the caller becomes OWNER and the response carries the first invite code. */
  async createLeague(input: CreateLeagueInput): Promise<CreatedLeague> {
    try {
      const dto = await apiFetch<LeagueDto>("/api/v1/leagues", {
        method: "POST",
        body: { name: input.name, description: input.description || undefined },
      });
      return { ...toSummary(dto), inviteCode: dto.inviteCode ?? "" };
    } catch (err) {
      throw friendly(err, "We couldn't create the league. Try a different name.");
    }
  },

  /** POST /leagues/join: opaque code in, membership out. */
  async joinLeague(inviteCode: string): Promise<LeagueSummary> {
    try {
      const dto = await apiFetch<LeagueDto>("/api/v1/leagues/join", { method: "POST", body: { inviteCode } });
      return toSummary(dto);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 400 || err.status === 410))
        return Promise.reject(new Error(err.message || "That invite code didn't match any league."));
      throw friendly(err, "We couldn't join that league. Check the code and try again.");
    }
  },

  /**
   * POST /leagues/{leagueId}/activate. The response is a plain `LeagueResponseDto` (no role), so the
   * caller refetches `getLeague` rather than mapping it; this call only needs to succeed.
   */
  async activateLeague(leagueId: string): Promise<void> {
    try {
      await apiFetch<Dto<"LeagueResponseDto">>(`/api/v1/leagues/${leagueId}/activate`, { method: "POST" });
    } catch (err) {
      // A DRAFT-only action: surface the server's own reason (already active, archived, not allowed).
      throw friendly(err, "We couldn't activate the league. Try again.");
    }
  },
};
