/**
 * The league API has no manager-lineup endpoint: `MyTeamResponseDto` only says which players
 * are STARTER/SUBSTITUTE, and a transfer is the only write. Substitutions therefore live in a
 * small per-team cache that is reconciled against the live squad on every read, exactly like the
 * captain cache. It is never allowed to invent players or hide one: the cache only applies when
 * its starter/bench ids exactly match the squad the server just returned, and it is cleared as
 * soon as that stops being true.
 */
export interface LineupPick {
  teamId: string;
  starterIds: string[];
  benchIds: string[];
}

const KEY = "hoomies:lineup";

function readAll(): Record<string, LineupPick> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, LineupPick>) : {};
  } catch {
    return {};
  }
}

export function readLineup(leagueId: string): LineupPick | null {
  return readAll()[leagueId] ?? null;
}

export function rememberLineup(leagueId: string, pick: LineupPick): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [leagueId]: pick }));
  } catch {
    /* private mode: the lineup just won't persist across reloads */
  }
}

export function forgetLineup(leagueId: string): void {
  if (typeof window === "undefined") return;
  try {
    const all = readAll();
    if (!(leagueId in all)) return;
    delete all[leagueId];
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}
