"use client";

import { CalendarClock, MapPin, MapPinned } from "lucide-react";
import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import { formatKickoff } from "@/shared/lib/format";
import { stagger } from "@/shared/motion";
import { Badge, type Tone, Card, EmptyState, ErrorState, LoadingRegion, PageHeader, Skeleton } from "@/shared/ui";
import type { Meetup, ReservationStatus } from "../domain/types";
import { useMeetups } from "../hooks/use-meetups";
import { MeetupRsvp } from "./meetup-rsvp";

const STATUS: Record<ReservationStatus, { tone: Tone; label: string }> = {
  DRAFT: { tone: "neutral", label: "Draft" },
  PUBLISHED: { tone: "accent", label: "Open" },
  CLOSED: { tone: "neutral", label: "Closed" },
  CANCELLED: { tone: "danger", label: "Cancelled" },
};

export function MeetupsView({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useMeetups(leagueId);
  // Captured once on mount: splitting "coming up" from "past" doesn't need a live clock.
  const [now] = useState(() => Date.now());

  const header = (
    <PageHeader
      eyebrow="Meetups"
      title="Get the crew on a pitch."
      description="Everything your admin has booked: where, when, and who's in. RSVP before the deadline so nobody's short."
    />
  );

  if (isPending)
    return (
      <>
        {header}
        <LoadingRegion label="Loading meetups" className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-panel" />
          ))}
        </LoadingRegion>
      </>
    );
  if (isError)
    return (
      <>
        {header}
        <ErrorState title="Meetups didn't load" message={error.message} onRetry={() => refetch()} />
      </>
    );
  if (data.length === 0)
    return (
      <>
        {header}
        <EmptyState className="py-16" icon={<MapPinned />} title="No meetups yet" body="When your admin books a pitch, it shows up here with an RSVP window." />
      </>
    );

  const upcoming = data.filter((m) => m.status === "PUBLISHED" && new Date(m.startsAt).getTime() > now);
  const rest = data.filter((m) => !upcoming.includes(m));

  return (
    <>
      {header}
      <div className="space-y-8">
        {upcoming.length > 0 && (
          <section aria-labelledby="meetups-upcoming">
            <h2 id="meetups-upcoming" className="mb-3 text-lg font-semibold">
              Coming up
            </h2>
            <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {upcoming.map((m, i) => (
                <li key={m.id} className="animate-rise stagger" style={stagger(i)}>
                  <MeetupCard leagueId={leagueId} meetup={m} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {rest.length > 0 && (
          <section aria-labelledby="meetups-past">
            <h2 id="meetups-past" className="mb-3 text-lg font-semibold">
              Past &amp; closed
            </h2>
            <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {rest.map((m, i) => (
                <li key={m.id} className="animate-rise stagger" style={stagger(i)}>
                  <MeetupCard leagueId={leagueId} meetup={m} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

function MeetupCard({ leagueId, meetup }: { leagueId: string; meetup: Meetup }) {
  const status = STATUS[meetup.status];
  const dim = meetup.status === "CANCELLED";
  return (
    <Card className={cn("flex h-full flex-col", dim && "opacity-75")}>
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold text-pretty">{meetup.title}</h3>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <dl className="mt-3 space-y-1.5 text-sm text-muted">
        <div className="flex items-center gap-2">
          <dt className="sr-only">When</dt>
          <CalendarClock aria-hidden className="size-4 shrink-0 text-amber" />
          <dd>{formatKickoff(meetup.startsAt)}</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">Where</dt>
          <MapPin aria-hidden className="size-4 shrink-0" />
          <dd className="truncate">
            {meetup.location} <span className="text-subtle">· {meetup.timezone}</span>
          </dd>
        </div>
      </dl>

      {meetup.instructions && <p className="mt-3 rounded-control bg-surface-hover px-3 py-2 text-[0.8125rem] text-muted">{meetup.instructions}</p>}

      {meetup.status === "PUBLISHED" && (
        <div className="mt-auto pt-4">
          <MeetupRsvp leagueId={leagueId} meetup={meetup} />
        </div>
      )}
    </Card>
  );
}
