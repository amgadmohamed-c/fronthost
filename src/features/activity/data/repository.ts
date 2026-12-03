import type { NotificationPage } from "../domain/types";

export interface NotificationListOptions {
  unreadOnly?: boolean;
  limit?: number;
  cursor?: string;
}

export interface ActivityRepository {
  /** cursor-paginated inbox, newest first */
  listNotifications(options?: NotificationListOptions): Promise<NotificationPage>;
  unreadCount(): Promise<number>;
  markRead(id: string): Promise<void>;
  /** returns how many notifications were newly marked read */
  markAllRead(): Promise<number>;
}
