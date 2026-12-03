/**
 * Auth session: access + refresh tokens in localStorage (the API returns both in the response body).
 *
 * - `readSession` / `writeSession` / `clearSession` are plain storage helpers (server-safe: they
 *   fall back to the in-memory copy when there is no `window`).
 * - `subscribeSession` + the snapshots are the store half of the React bindings, which live in
 *   `session-hooks.ts` so importing this module from a Server Component stays legal.
 * - `refreshSession` is single-flight: any number of 401s share one refresh call
 *   (the endpoint rotates the refresh token, so a second call would revoke the chain).
 */
import { API_BASE_URL } from "./config";

export interface SessionUser {
  id: string;
  email: string;
  emailVerified: boolean;
}

export interface Session {
  accessToken: string;
  /** seconds until `accessToken` expires (from `accessTokenExpiresIn`) */
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: SessionUser;
}

const KEY = "hoomies:session";

let cached: Session | null = null;
/** false until the first client-side read: the server can't know about localStorage. */
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  for (const cb of listeners) cb();
}

function hasStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readSession(): Session | null {
  if (!hasStorage()) return cached;
  if (!hydrated) {
    hydrated = true;
    try {
      const raw = window.localStorage.getItem(KEY);
      cached = raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      cached = null;
    }
  }
  return cached;
}

export function writeSession(session: Session): void {
  cached = session;
  hydrated = true;
  if (hasStorage()) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(session));
    } catch {
      /* private mode: keep the in-memory copy */
    }
  }
  emit();
}

export function clearSession(): void {
  const had = cached !== null || (hasStorage() && window.localStorage.getItem(KEY) !== null);
  cached = null;
  hydrated = true;
  if (hasStorage()) {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }
  if (had) emit();
}

/** Store half of the React bindings (`session-hooks.ts`): fires on any local or cross-tab write. */
export function subscribeSession(cb: () => void): () => void {
  listeners.add(cb);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        hydrated = false; // another tab wrote it: force a re-read on the next snapshot
        emit();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => listeners.delete(cb);
}

/** False on the server and until the first client read — never assume a session during SSR. */
export function isSessionHydrated(): boolean {
  readSession();
  return hydrated;
}

let inflight: Promise<boolean> | null = null;

/**
 * Rotate the refresh token (single-flight). Resolves true when a new pair was stored.
 * Never throws: a failed refresh clears the session so route guards can react.
 */
export function refreshSession(): Promise<boolean> {
  if (!inflight) {
    inflight = doRefresh().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

async function doRefresh(): Promise<boolean> {
  const session = readSession();
  if (!session?.refreshToken || !API_BASE_URL) return false;
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    if (!res.ok) {
      clearSession();
      return false;
    }
    const pair = (await res.json()) as Omit<Session, "user">;
    writeSession({ ...session, ...pair });
    return true;
  } catch {
    clearSession();
    return false;
  }
}

/** Store the pair returned by login/register. */
export function startSession(pair: {
  accessToken: string;
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: SessionUser;
}): Session {
  writeSession(pair);
  return pair;
}
