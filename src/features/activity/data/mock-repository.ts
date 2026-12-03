import { mockCall } from "@/shared/lib/mock";
import type { NotificationItem, NotificationPage } from "../domain/types";
import type { ActivityRepository, NotificationListOptions } from "./repository";
import { notificationFixtures } from "./fixtures";

/** In-memory read state so "mark read" sticks for the session. */
const store: NotificationItem[] = structuredClone(notificationFixtures);

const unread = () => store.filter((n) => !n.readAt).length;

export const mockActivityRepository: ActivityRepository = {
  listNotifications: (options?: NotificationListOptions) =>
    mockCall<NotificationPage>(() => {
      const all = options?.unreadOnly ? store.filter((n) => !n.readAt) : store;
      const limit = options?.limit ?? 20;
      const start = options?.cursor ? all.findIndex((n) => n.id === options.cursor) + 1 : 0;
      const items = all.slice(start, start + limit);
      const nextCursor = start + limit < all.length ? (items[items.length - 1]?.id ?? null) : null;
      return { items, nextCursor };
    }, { empty: () => ({ items: [], nextCursor: null }) }),

  unreadCount: () => mockCall<number>(() => unread()),

  markRead: (id: string) =>
    mockCall<void>(() => {
      const item = store.find((n) => n.id === id);
      if (item && !item.readAt) item.readAt = new Date().toISOString();
    }),

  markAllRead: () =>
    mockCall<number>(() => {
      const marked = unread();
      const now = new Date().toISOString();
      for (const n of store) if (!n.readAt) n.readAt = now;
      return marked;
    }),
};
