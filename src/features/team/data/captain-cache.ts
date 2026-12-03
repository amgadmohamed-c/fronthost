/**
 * The API never returns the captain (`MyTeamResponseDto` has no captain field), but the pitch,
 * the squad list and the captain flow all need it. So: remember the last `PUT /captain` result
 * per league + gameweek, and reconcile it against the live squad on every read.
 *
 * It is a cache, never a source of truth: if the player left the squad or the gameweek moved on,
 * the captain resolves to null exactly like a fresh manager's would.
 */
type CaptainPick = { gameweekId: string; playerId: string };

const KEY = "hoomies:captain";

function readAll(): Record<string, CaptainPick> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, CaptainPick>) : {};
  } catch {
    return {};
  }
}

export function readCaptain(leagueId: string): CaptainPick | null {
  return readAll()[leagueId] ?? null;
}

export function rememberCaptain(leagueId: string, pick: CaptainPick): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [leagueId]: pick }));
  } catch {
    /* private mode: the captain just won't persist across reloads */
  }
}
