"use client";

import { Bell, CheckCheck, ListChecks, Trophy, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import { stagger } from "@/shared/motion";
import { Button, EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton, Tabs, tabPanelProps } from "@/shared/ui";
import { notificationCopy, type NotificationItem, type NotificationType } from "../domain/types";
import { useMarkAllRead, useMarkRead, useNotifications } from "../hooks/use-activity";

const ICONS: Record<NotificationType, LucideIcon> = {
  GAMEWEEK_RESULTS_PUBLISHED: ListChecks,
  WEEKLY_AWARD: Trophy,
};

type Filter = "all" | "unread";

export function ActivityView() {
  const [filter, setFilter] = useState<Filter>("all");
  const { data, isPending, isError, error, refetch } = useNotifications(filter === "unread");
  const markRead = useMarkRead();
  const markAll = useMarkAllRead();

  const header = (
    <PageHeader
      eyebrow="Activity"
      title="Everything that happened."
      description="Results, awards and league updates land here. Unread items are flagged until you've seen them."
      actions={
        <Button variant="secondary" size="sm" loading={markAll.isPending} disabled={!data?.items.some((n) => !n.readAt)} onClick={() => markAll.mutate()}>
          <CheckCheck aria-hidden className="size-4" />
          Mark all read
        </Button>
      }
    />
  );

  return (
    <>
      {header}
      <Tabs<Filter>
        label="Filter activity"
        idBase="activity"
        className="mb-4"
        value={filter}
        onChange={setFilter}
        items={[
          { value: "all", label: "All" },
          { value: "unread", label: "Unread" },
        ]}
      />
      <div {...tabPanelProps("activity", filter)}>
        {isPending ? (
          <LoadingRegion label="Loading activity" className="space-y-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-[16px]" />
            ))}
          </LoadingRegion>
        ) : isError ? (
          <ErrorState title="Activity didn't load" message={error.message} onRetry={() => refetch()} />
        ) : data.items.length === 0 ? (
          <EmptyState className="py-16" icon={<Bell />} title={filter === "unread" ? "You're all caught up" : "Nothing yet"} body={filter === "unread" ? "No unread notifications. New results and awards will show up here." : "Results, awards and league updates will appear here."} />
        ) : (
          <ul className="panel divide-y divide-line overflow-hidden">
            {data.items.map((item, i) => (
              <li key={item.id} className="animate-fade stagger" style={stagger(i)}>
                <NotificationRow item={item} marking={markRead.isPending && markRead.variables === item.id} onRead={() => !item.readAt && markRead.mutate(item.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function NotificationRow({ item, marking, onRead }: { item: NotificationItem; marking: boolean; onRead: () => void }) {
  const Icon = ICONS[item.type];
  const copy = notificationCopy(item);
  const unread = !item.readAt;

  return (
    <button
      type="button"
      onClick={onRead}
      disabled={!unread || marking}
      aria-label={unread ? `${copy.title}. Mark as read.` : copy.title}
      className={cn("flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors duration-(--dur-quick) sm:px-5", unread && "hover:bg-surface-hover/60")}
    >
      <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border", unread ? "border-primary/30 bg-accent-soft text-primary" : "border-line bg-surface-hover text-subtle")}>
        <Icon aria-hidden className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-sm", unread ? "font-semibold" : "text-muted")}>{copy.title}</span>
        <span className="mt-0.5 block text-[0.8125rem] text-muted">{copy.detail}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-[0.75rem] text-subtle">{since(item.createdAt)}</span>
        {unread && <span className="size-2 rounded-full bg-primary" aria-hidden />}
      </span>
    </button>
  );
}

/** Compact "3h ago" copy for the inbox. */
function since(iso: string, now = Date.now()): string {
  const ms = now - new Date(iso).getTime();
  if (ms < 60_000) return "just now";
  const m = Math.floor(ms / 60_000);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}d ago`;
  if (h > 0) return `${h}h ago`;
  return `${m}m ago`;
}
