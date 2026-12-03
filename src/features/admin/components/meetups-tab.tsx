"use client";

import { MapPin, Pencil, Plus, Send, Square, XCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge, Button, Card, EmptyState, ErrorState, LoadingRegion, Sheet, Skeleton, TextField } from "@/shared/ui";
import type { Meetup } from "../domain/types";
import {
  useAdminReservations,
  useCreateReservation,
  useTransitionReservation,
  useUpdateReservation,
} from "../hooks/use-admin";
import { PanelTitle, TextAreaField, formatDateTime, fromLocalInput, humanise, statusTone, toLocalInput } from "./admin-parts";

export function MeetupsTab({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useAdminReservations(leagueId);
  const transition = useTransitionReservation(leagueId);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Meetup | null>(null);

  return (
    <Card>
      <PanelTitle
        title="Meetups"
        description="Draft it, publish the RSVP window, then close it once the crew has answered."
        action={
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus aria-hidden className="size-4" />
            New meetup
          </Button>
        }
      />
      {isPending ? (
        <LoadingRegion label="Loading meetups" className="space-y-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-panel" />
          ))}
        </LoadingRegion>
      ) : isError ? (
        <ErrorState title="Meetups didn't load" message={error.message} onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <EmptyState className="py-12" icon={<MapPin />} title="No meetups yet" body="Schedule a kickabout and open the RSVP window." />
      ) : (
        <ul className="divide-y divide-line">
          {data.map((meetup) => {
            const busy = transition.isPending && transition.variables?.id === meetup.id;
            const editable = meetup.status === "DRAFT" || meetup.status === "PUBLISHED";
            return (
              <li key={meetup.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {meetup.title}
                      <Badge tone={statusTone(meetup.status)}>{humanise(meetup.status)}</Badge>
                    </p>
                    <p className="text-[0.8125rem] text-muted">
                      {meetup.location} · {formatDateTime(meetup.startsAt)}
                    </p>
                    <p className="text-[0.75rem] text-subtle">RSVP by {formatDateTime(meetup.rsvpDeadline)} · {meetup.timezone}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {meetup.status === "DRAFT" && (
                      <Button size="sm" loading={busy} onClick={() => transition.mutate({ id: meetup.id, action: "publish" })}>
                        <Send aria-hidden className="size-4" />
                        Publish
                      </Button>
                    )}
                    {meetup.status === "PUBLISHED" && (
                      <Button variant="secondary" size="sm" loading={busy} onClick={() => transition.mutate({ id: meetup.id, action: "close" })}>
                        <Square aria-hidden className="size-4" />
                        Close
                      </Button>
                    )}
                    {editable && (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => setEditing(meetup)}>
                          <Pencil aria-hidden className="size-4" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-danger hover:bg-danger/[0.06] hover:text-danger"
                          loading={busy}
                          onClick={() => transition.mutate({ id: meetup.id, action: "cancel" })}
                        >
                          <XCircle aria-hidden className="size-4" />
                          Cancel
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                {meetup.instructions && <p className="mt-2 rounded-control bg-surface-hover px-3 py-2 text-[0.8125rem] text-muted">{meetup.instructions}</p>}
              </li>
            );
          })}
        </ul>
      )}

      <Sheet open={creating} onClose={() => setCreating(false)} title="New meetup" description="Saved as a draft until you publish it.">
        {creating && <MeetupForm leagueId={leagueId} mode="create" onDone={() => setCreating(false)} />}
      </Sheet>
      <Sheet open={editing !== null} onClose={() => setEditing(null)} title="Edit meetup" description={editing?.title}>
        {editing && <MeetupForm key={editing.id} leagueId={leagueId} mode="edit" meetup={editing} onDone={() => setEditing(null)} />}
      </Sheet>
    </Card>
  );
}

function MeetupForm({ leagueId, mode, meetup, onDone }: { leagueId: string; mode: "create" | "edit"; meetup?: Meetup; onDone: () => void }) {
  const create = useCreateReservation(leagueId);
  const update = useUpdateReservation(leagueId);
  const [title, setTitle] = useState(meetup?.title ?? "");
  const [location, setLocation] = useState(meetup?.location ?? "");
  const [startsAt, setStartsAt] = useState(toLocalInput(meetup?.startsAt));
  const [timezone, setTimezone] = useState(meetup?.timezone ?? "Africa/Cairo");
  const [rsvpDeadline, setRsvpDeadline] = useState(toLocalInput(meetup?.rsvpDeadline));
  const [instructions, setInstructions] = useState(meetup?.instructions ?? "");
  const pending = create.isPending || update.isPending;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const input = {
      title,
      location,
      startsAt: fromLocalInput(startsAt),
      timezone,
      rsvpDeadline: fromLocalInput(rsvpDeadline),
      instructions: instructions || undefined,
    };
    if (mode === "create") create.mutate(input, { onSuccess: onDone });
    else if (meetup) update.mutate({ id: meetup.id, input }, { onSuccess: onDone });
  };

  return (
    <form onSubmit={submit} className="space-y-4 pb-2">
      <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={80} />
      <TextField label="Location" value={location} onChange={(e) => setLocation(e.target.value)} required maxLength={120} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Starts at" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
        <TextField label="RSVP deadline" type="datetime-local" value={rsvpDeadline} onChange={(e) => setRsvpDeadline(e.target.value)} required hint="Must be before the start." />
      </div>
      <TextField label="Time zone" value={timezone} onChange={(e) => setTimezone(e.target.value)} required hint="IANA name, e.g. Africa/Cairo." />
      <TextAreaField label="Instructions (optional)" value={instructions} onChange={(e) => setInstructions(e.target.value)} maxLength={500} />
      <Button type="submit" className="w-full" loading={pending}>
        {mode === "create" ? "Save draft" : "Save changes"}
      </Button>
    </form>
  );
}
