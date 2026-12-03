export { API_BASE_URL, isApiEnabled } from "./config";
export { ApiError, apiFetch, buildUrl, type Query } from "./http";
export { fromApiPosition, toApiPosition, crestCode, crestColor, initialsOf, type ApiPosition, type AppPosition, type Dto } from "./mappers";
export { readSession, writeSession, clearSession, startSession, refreshSession, subscribeSession, isSessionHydrated, type Session, type SessionUser } from "./session";
// The React bindings are intentionally NOT re-exported here: this barrel is imported by Server
// Components (`app/leagues/page.tsx`), and `session-hooks.ts` pulls in `useSyncExternalStore`.
// Client components import them from "@/shared/api/session-hooks".
