/**
 * Backend connection settings.
 *
 * `NEXT_PUBLIC_API_BASE_URL` — origin of the API from `openapi.yaml`; overrides the local default.
 *   The fallback is the dev backend this repo runs against (http://localhost:5000).
 * `NEXT_PUBLIC_DATA_SOURCE` — `mock` forces fixtures even when a base URL is set (QA of the UI states).
 *
 * Both are inlined at build time (NEXT_PUBLIC_ prefix), so they are constants in the bundle.
 */
const rawBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

/** Origin only, no trailing slash. "" = no backend configured. */
export const API_BASE_URL = rawBase.replace(/\/+$/, "");

/** True when repositories should talk to the real backend instead of the fixtures. */
export function isApiEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === "mock") return false;
  return API_BASE_URL.length > 0;
}
