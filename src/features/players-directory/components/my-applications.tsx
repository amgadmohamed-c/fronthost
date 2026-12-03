"use client";

import { ClipboardList, UserRoundPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { cn } from "@/shared/lib/cn";
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, LoadingRegion, Skeleton, fieldStyles, type Tone } from "@/shared/ui";
import { APPLICATION_STATUS_LABEL, hasPendingApplication, type Application, type ApplicationStatus } from "../domain/types";
import { useApplyToJoin, useMyApplications } from "../hooks/use-directory";

const STATUS_TONE: Record<ApplicationStatus, Tone> = { PENDING: "amber", APPROVED: "success", REJECTED: "danger" };

const formatDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

export function MyApplications({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useMyApplications(leagueId);
  const pending = data ? hasPendingApplication(data) : false;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_minmax(0,22rem)] lg:items-start">
      <div className="order-2 lg:order-1">
        {isPending ? (
          <LoadingRegion label="Loading applications" className="space-y-3">
            {Array.from({ length: 2 }, (_, i) => (
              <Skeleton key={i} className="h-24 w-full rounded-panel" />
            ))}
          </LoadingRegion>
        ) : isError ? (
          <ErrorState title="Your applications didn't load" message={error.message} onRetry={() => refetch()} />
        ) : data.length === 0 ? (
          <EmptyState
            className="py-16"
            icon={<ClipboardList />}
            title="No applications yet"
            body="Not on the player sheet? Apply and an admin will add you once they approve."
          />
        ) : (
          <ul className="space-y-3">
            {data.map((app) => (
              <ApplicationCard key={app.id} application={app} />
            ))}
          </ul>
        )}
      </div>

      <div className="order-1 lg:order-2">
        <ApplyForm leagueId={leagueId} disabled={pending} />
      </div>
    </div>
  );
}

function ApplicationCard({ application }: { application: Application }) {
  return (
    <li className="panel p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold">Application sent</p>
          <p className="text-[0.8125rem] text-muted tabular-nums">{formatDate(application.createdAt)}</p>
        </div>
        <Badge tone={STATUS_TONE[application.status]}>{APPLICATION_STATUS_LABEL[application.status]}</Badge>
      </div>
      {application.note && (
        <p className="mt-3 rounded-control bg-surface-hover px-3 py-2 text-[0.8125rem] text-muted">{application.note}</p>
      )}
      {application.status === "REJECTED" && application.decisionNote && (
        <p className="mt-3 rounded-control bg-danger/[0.06] px-3 py-2 text-[0.8125rem] text-danger">
          <span className="font-semibold">Admin:</span> {application.decisionNote}
        </p>
      )}
    </li>
  );
}

function ApplyForm({ leagueId, disabled }: { leagueId: string; disabled: boolean }) {
  const apply = useApplyToJoin(leagueId);
  const [note, setNote] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    apply.mutate(note, { onSuccess: () => setNote("") });
  };

  return (
    <Card>
      <CardHeader eyebrow="Apply" title="Not on the sheet yet?" />
      <p className="text-sm text-muted">Tell the admin who you are and where you play. They&rsquo;ll add you as a player once they approve.</p>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-note" className="text-sm font-medium text-fg">
            Note (optional)
          </label>
          <textarea
            id="apply-note"
            rows={4}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. I'm a left-back — played with Omar last season."
            className={cn(fieldStyles, "h-auto resize-none py-3")}
          />
        </div>
        <Button type="submit" className="w-full" loading={apply.isPending} disabled={disabled}>
          <UserRoundPlus aria-hidden className="size-4" />
          Send application
        </Button>
        {disabled && <p className="text-[0.8125rem] text-muted">You already have an application in review.</p>}
      </form>
    </Card>
  );
}
