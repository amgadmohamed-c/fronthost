"use client";

import { CircleCheck, CircleHelp, CircleX, type LucideIcon } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { formatKickoff } from "@/shared/lib/format";
import { Skeleton } from "@/shared/ui";
import { RSVP_LABEL, rsvpOpen, type Meetup, type RsvpStatus } from "../domain/types";
import { useMeetupResponses, useSetRsvp } from "../hooks/use-meetups";

const OPTIONS: { value: RsvpStatus; Icon: LucideIcon }[] = [
  { value: "IN", Icon: CircleCheck },
  { value: "NOT_SURE", Icon: CircleHelp },
  { value: "OUT", Icon: CircleX },
];

export function MeetupRsvp({ leagueId, meetup }: { leagueId: string; meetup: Meetup }) {
  const { data, isPending, isError } = useMeetupResponses(leagueId, meetup.id);
  const setRsvp = useSetRsvp(leagueId, meetup.id);
  const open = rsvpOpen(meetup);

  if (isPending)
    return (
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-9 w-24 rounded-full" />
        ))}
      </div>
    );
  if (isError) return <p className="text-[0.8125rem] text-muted">We couldn&apos;t load the responses. Refresh to try again.</p>;

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Your RSVP">
        {OPTIONS.map(({ value, Icon }) => {
          const selected = data.mine === value;
          return (
            <button
              key={value}
              type="button"
              disabled={!open || setRsvp.isPending}
              aria-pressed={selected}
              onClick={() => setRsvp.mutate(value)}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors duration-(--dur-quick) disabled:cursor-not-allowed disabled:opacity-55",
                selected ? "border-primary bg-primary text-primary-ink" : "border-line bg-elevated text-muted hover:border-line-strong hover:text-fg",
              )}
            >
              <Icon aria-hidden className="size-4" />
              {RSVP_LABEL[value]}
              <span className="tabular-nums opacity-70">{data.counts[value]}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[0.75rem] text-muted">
        {open ? `RSVP by ${formatKickoff(meetup.rsvpDeadline)}.` : "RSVPs are closed."}
        {open && data.mine ? " You can change your answer any time before the deadline." : ""}
      </p>
    </div>
  );
}
