/** Activity: the caller's notification inbox. */

export type NotificationType = "GAMEWEEK_RESULTS_PUBLISHED" | "WEEKLY_AWARD";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  /** event-specific data: leagueId/gameweekId/gameweekNumber (+ playerId/playerName for awards) */
  payload: Record<string, unknown>;
  /** null while unread */
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage {
  items: NotificationItem[];
  /** pass as the next cursor; null when there are no more */
  nextCursor: string | null;
}

/** Turn the event payload into the sentence shown in the inbox. */
export function notificationCopy(item: NotificationItem): { title: string; detail: string } {
  const payload = item.payload as { gameweekNumber?: number; playerName?: string };
  const gw = payload.gameweekNumber;
  if (item.type === "WEEKLY_AWARD")
    return {
      title: `${payload.playerName ?? "A player"} took the weekly award`,
      detail: gw ? `Gameweek ${gw} · player of the week` : "Player of the week",
    };
  return {
    title: gw ? `Gameweek ${gw} results are in` : "Results are in",
    detail: "The table has refreshed — see where you landed.",
  };
}
