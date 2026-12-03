/**
 * Shared HTTP client for the Fantasy API (`openapi.yaml`).
 *
 * Responsibilities:
 *  - build the URL from `NEXT_PUBLIC_API_BASE_URL` (+ query string)
 *  - attach `Authorization: Bearer <accessToken>`
 *  - on 401: run the single-flight refresh, retry the request once, else fail as a session error
 *  - 204 / empty bodies -> `undefined`
 *  - normalize every failure (network, HTTP, bad JSON) into `ApiError` with a human message,
 *    so components keep using their designed `ErrorState` + `error.message`.
 */
import { API_BASE_URL } from "./config";
import { readSession, refreshSession } from "./session";

export type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }

  /** 401 that survived the refresh: the route guard sends the user back to /login. */
  get isAuthError(): boolean {
    return this.status === 401;
  }
}

export function buildUrl(path: string, query?: Query): string {
  const url = `${API_BASE_URL}${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  /** default true; only endpoints marked public in the spec are called with `auth: false` */
  auth?: boolean;
}

async function doFetch(path: string, options: RequestOptions): Promise<Response> {
  const { method = "GET", body, query, auth = true } = options;
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = readSession()?.accessToken;
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return fetch(buildUrl(path, query), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
}

/** Nest-style error payloads: `{ statusCode, message, error }` (message may be an array). */
function messageFrom(payload: unknown): { message: string; code?: string } {
  if (payload && typeof payload === "object") {
    const data = payload as { message?: unknown; error?: unknown; code?: unknown };
    const raw = data.message;
    const message = Array.isArray(raw) ? raw.filter((m) => typeof m === "string").join(" ") : typeof raw === "string" ? raw : "";
    const code = typeof data.code === "string" ? data.code : typeof data.error === "string" ? data.error : undefined;
    if (message) return { message, code };
    if (code) return { message: code, code };
  }
  return { message: "" };
}

async function parse<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;
  const text = await res.text().catch(() => "");
  let payload: unknown;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = undefined;
    }
  }

  if (res.ok) {
    if (payload === undefined) return undefined as T;
    return payload as T;
  }

  const { message, code } = messageFrom(payload);
  throw new ApiError(message || defaultMessage(res.status), res.status, code);
}

function defaultMessage(status: number): string {
  if (status === 401) return "Your session expired. Log in again.";
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "We couldn't find that.";
  if (status === 409) return "That conflicts with the current state. Refresh and try again.";
  if (status >= 500) return "The server had a bad day. Try again in a moment.";
  return `Request failed (${status}).`;
}

/** One API call, with refresh-and-retry on 401. Throws `ApiError` for every failure mode. */
export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!API_BASE_URL) throw new ApiError("The API base URL is not configured (NEXT_PUBLIC_API_BASE_URL).", 0);

  const auth = options.auth !== false;
  let res: Response;
  try {
    res = await doFetch(path, options);
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }

  if (res.status === 401 && auth) {
    const refreshed = await refreshSession();
    if (!refreshed) {
      // leave the original body unread: the session is gone, the guard handles the redirect
      throw new ApiError("Your session expired. Log in again.", 401);
    }
    try {
      res = await doFetch(path, options);
    } catch {
      throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
    }
  }

  return parse<T>(res);
}
