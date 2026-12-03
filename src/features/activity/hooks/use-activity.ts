"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { activityRepository } from "../data";

export const activityKeys = {
  all: ["notifications"] as const,
  list: (unreadOnly: boolean) => ["notifications", "list", unreadOnly] as const,
  unread: ["notifications", "unread"] as const,
};

export const useNotifications = (unreadOnly = false) =>
  useQuery({ queryKey: activityKeys.list(unreadOnly), queryFn: () => activityRepository.listNotifications({ unreadOnly }) });

export const useUnreadCount = () => useQuery({ queryKey: activityKeys.unread, queryFn: () => activityRepository.unreadCount() });

/** Reads change the bell count too: the league query carries `unreadNotifications`. */
function useRefreshActivity() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: activityKeys.all });
    void qc.invalidateQueries({ queryKey: ["leagues"] });
  };
}

export function useMarkRead() {
  const refresh = useRefreshActivity();
  return useMutation({ mutationFn: (id: string) => activityRepository.markRead(id), onSuccess: refresh });
}

export function useMarkAllRead() {
  const refresh = useRefreshActivity();
  return useMutation({
    mutationFn: () => activityRepository.markAllRead(),
    onSuccess: (marked) => {
      refresh();
      if (marked > 0) toast.success(`${marked} marked as read`);
    },
  });
}
