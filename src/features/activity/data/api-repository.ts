import { apiFetch, type Dto } from "@/shared/api";
import type { NotificationItem, NotificationPage } from "../domain/types";
import type { ActivityRepository, NotificationListOptions } from "./repository";

type ItemDto = Dto<"NotificationItemDto">;

const toItem = (dto: ItemDto): NotificationItem => ({
  id: dto.id,
  type: dto.type,
  payload: dto.payload as Record<string, unknown>,
  readAt: dto.readAt ?? null,
  createdAt: dto.createdAt,
});

export const apiActivityRepository: ActivityRepository = {
  async listNotifications(options?: NotificationListOptions): Promise<NotificationPage> {
    const dto = await apiFetch<Dto<"NotificationListResponseDto">>("/api/v1/notifications", {
      query: { unreadOnly: options?.unreadOnly, limit: options?.limit, cursor: options?.cursor },
    });
    return { items: dto.items.map(toItem), nextCursor: dto.nextCursor ?? null };
  },

  async unreadCount(): Promise<number> {
    const dto = await apiFetch<Dto<"UnreadCountResponseDto">>("/api/v1/notifications/unread-count");
    return dto.unread;
  },

  async markRead(id: string): Promise<void> {
    await apiFetch<Dto<"MarkReadResponseDto">>(`/api/v1/notifications/${id}/read`, { method: "POST" });
  },

  async markAllRead(): Promise<number> {
    const dto = await apiFetch<Dto<"MarkAllReadResponseDto">>("/api/v1/notifications/read-all", { method: "POST" });
    return dto.marked;
  },
};
