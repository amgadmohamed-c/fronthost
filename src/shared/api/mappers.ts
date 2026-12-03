/**
 * Cross-cutting DTO helpers shared by the feature api-repositories.
 *
 * The spec's positions are `GK | DEF | MID | ST`; the app's lines are `GK | DEF | MID | ATT`.
 * Crest code/colour are not in the API either — they are derived from the name so the
 * `TeamCrest` in the sidebar/switcher keeps the same look as the fixtures.
 */
import type { components } from "./schema";

export type ApiPosition = "GK" | "DEF" | "MID" | "ST";
export type AppPosition = "GK" | "DEF" | "MID" | "ATT";

export const fromApiPosition = (p: ApiPosition | null | undefined): AppPosition => (p === "ST" ? "ATT" : (p ?? "DEF"));
export const toApiPosition = (p: AppPosition): ApiPosition => (p === "ATT" ? "ST" : p);

/** `components["schemas"][name]` shorthand. */
export type Dto<Name extends keyof components["schemas"]> = components["schemas"][Name];

/** First letters of the significant words, 2-3 characters (Hoomies Sunday League -> HSL). */
export function crestCode(name: string): string {
  const words = name.trim().split(/\s+/).filter((w) => w.length > 1 || /^[a-z]$/i.test(w));
  const letters = words.map((w) => w[0]!).join("").toUpperCase();
  if (letters.length >= 2) return letters.slice(0, 3);
  return (name.replace(/[^a-z0-9]/gi, "").toUpperCase() + "??").slice(0, 3);
}

const CREST_COLORS = ["#1F7A4D", "#3E5F8A", "#B57A2E", "#7B5E9A", "#2E7D8F", "#A6543E", "#4B6B2F"];

/** Stable colour per league/team name, from the same family as the fixture crests. */
export function crestColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return CREST_COLORS[hash % CREST_COLORS.length]!;
}

/** "bahr khaled" -> "BK"-style initials for `Avatar`. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "··";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[1]![0]!).toUpperCase();
}
