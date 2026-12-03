/** Fantasy cards ("chips"): one-shot boosts a manager activates for a single gameweek. */

export type CardType = "TRIPLE_CAPTAIN" | "WILDCARD" | "FREE_HIT" | "BENCH_BOOST";
export type CardSource = "SEASON_GRANT" | "ADMIN_GRANT" | "ACHIEVEMENT";

export interface FantasyCard {
  inventoryId: string;
  type: CardType;
  source: CardSource;
  /** true while the card has not been consumed */
  available: boolean;
  /** gameweek the card was activated in; null if unused */
  usedInGameweekId: string | null;
  /** true when the card is active in the league's currently open gameweek */
  activeNow: boolean;
  /** fantasy-card-usage row id when activated; null if unused */
  usageId: string | null;
}

export interface CardMeta {
  name: string;
  blurb: string;
}

/** Copy for each card. Visuals (icons, colours) live in the component layer. */
export const CARD_META: Record<CardType, CardMeta> = {
  TRIPLE_CAPTAIN: { name: "Triple Captain", blurb: "Your captain scores ×3 instead of ×2 for one gameweek." },
  WILDCARD: { name: "Wildcard", blurb: "Unlimited free transfers for a single gameweek." },
  FREE_HIT: { name: "Free Hit", blurb: "Rebuild your five for one gameweek, then it snaps back." },
  BENCH_BOOST: { name: "Bench Boost", blurb: "Your substitute's points count towards the total too." },
};

export const CARD_ORDER: readonly CardType[] = ["TRIPLE_CAPTAIN", "WILDCARD", "FREE_HIT", "BENCH_BOOST"];

export const CARD_SOURCE_LABEL: Record<CardSource, string> = {
  SEASON_GRANT: "Season grant",
  ADMIN_GRANT: "From your admin",
  ACHIEVEMENT: "Achievement",
};

export const cardName = (type: CardType) => CARD_META[type].name;
