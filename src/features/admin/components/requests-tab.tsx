"use client";

import { Check, ClipboardList, Link2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge, Button, Card, EmptyState, ErrorState, LoadingRegion, Sheet, Skeleton, TextField } from "@/shared/ui";
import { REQUEST_STATUS_LABEL, type AdminApplication } from "../domain/types";
import {
  useAdminApplications,
  useAdminLinkRequests,
  useApproveApplication,
  useApproveLinkRequest,
  useRejectApplication,
  useRejectLinkRequest,
} from "../hooks/use-admin";
import { PanelTitle, SelectField, TextAreaField, formatDay, statusTone } from "./admin-parts";

const POSITIONS = ["GK", "DEF", "MID", "ATT"] as const;

export function RequestsTab({ leagueId }: { leagueId: string }) {
  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2 xl:items-start">
      <ApplicationsPanel leagueId={leagueId} />
      <LinkRequestsPanel leagueId={leagueId} />
    </div>
  );
}

function ApplicationsPanel({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useAdminApplications(leagueId);
  const [approving, setApproving] = useState<AdminApplication | null>(null);
  const [rejecting, setRejecting] = useState<AdminApplication | null>(null);

  return (
    <Card>
      <PanelTitle title="Applications" description="People who want in. Approving also adds them to the roster." />
      {isPending ? (
        <LoadingRegion label="Loading applications" className="space-y-3">
          {Array.from({ length: 2 }, (_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-panel" />
          ))}
        </LoadingRegion>
      ) : isError ? (
        <ErrorState title="Applications didn't load" message={error.message} onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <EmptyState className="py-12" icon={<ClipboardList />} title="No applications" body="New requests to join show up here." />
      ) : (
        <ul className="divide-y divide-line">
          {data.map((app) => (
            <li key={app.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold">{app.applicantName ?? "No profile name"}</p>
                  <p className="text-[0.75rem] text-subtle">
                    Applied {formatDay(app.createdAt)}
                    {app.decidedAt ? ` · decided ${formatDay(app.decidedAt)}` : ""}
                  </p>
                </div>
                <Badge tone={statusTone(app.status)}>{REQUEST_STATUS_LABEL[app.status]}</Badge>
              </div>
              {app.note && <p className="mt-2 rounded-control bg-surface-hover px-3 py-2 text-[0.8125rem] text-muted">{app.note}</p>}
              {app.decisionNote && <p className="mt-2 text-[0.8125rem] text-muted">Decision note: {app.decisionNote}</p>}
              {app.status === "PENDING" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => setApproving(app)}>
                    <Check aria-hidden className="size-4" />
                    Approve
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setRejecting(app)}>
                    <X aria-hidden className="size-4" />
                    Reject
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {approving && (
        <ApproveSheet
          key={approving.id}
          leagueId={leagueId}
          application={approving}
          open
          onClose={() => setApproving(null)}
        />
      )}
      {rejecting && (
        <RejectSheet
          key={rejecting.id}
          leagueId={leagueId}
          application={rejecting}
          open
          onClose={() => setRejecting(null)}
        />
      )}
    </Card>
  );
}

function ApproveSheet({ leagueId, application, open, onClose }: { leagueId: string; application: AdminApplication; open: boolean; onClose: () => void }) {
  const approve = useApproveApplication(leagueId);
  const [name, setName] = useState(application.applicantName ?? "");
  const [position, setPosition] = useState<(typeof POSITIONS)[number]>("MID");
  const [rating, setRating] = useState("6.0");
  const [price, setPrice] = useState("6.00");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    approve.mutate(
      {
        applicationId: application.id,
        input: {
          name: name.trim() || undefined,
          position,
          rating: Number(rating),
          price: Number(price),
        },
      },
      { onSuccess: onClose },
    );
  };

  return (
    <Sheet open={open} onClose={onClose} title="Approve application" description={`Add ${application.applicantName ?? "this applicant"} to the roster.`}>
      <form onSubmit={submit} className="space-y-4 pb-2">
        <TextField label="Player name" value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={60} hint="Defaults to the applicant's display name." />
        <SelectField label="Position" value={position} onChange={(e) => setPosition(e.target.value as (typeof POSITIONS)[number])}>
          {POSITIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </SelectField>
        <div className="grid grid-cols-2 gap-4">
          <TextField label="Rating" type="number" min={0} max={10} step={0.1} value={rating} onChange={(e) => setRating(e.target.value)} required />
          <TextField label="Price" type="number" min={0} step={0.01} value={price} onChange={(e) => setPrice(e.target.value)} required />
        </div>
        <Button type="submit" className="w-full" loading={approve.isPending}>
          Approve and add player
        </Button>
      </form>
    </Sheet>
  );
}

function RejectSheet({ leagueId, application, open, onClose }: { leagueId: string; application: AdminApplication; open: boolean; onClose: () => void }) {
  const reject = useRejectApplication(leagueId);
  const [note, setNote] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    reject.mutate({ applicationId: application.id, decisionNote: note }, { onSuccess: onClose });
  };

  return (
    <Sheet open={open} onClose={onClose} title="Reject application" description="They see your note on the application.">
      <form onSubmit={submit} className="space-y-4 pb-2">
        <TextAreaField label="Decision note (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
        <Button type="submit" variant="danger" className="w-full" loading={reject.isPending}>
          Reject application
        </Button>
      </form>
    </Sheet>
  );
}

function LinkRequestsPanel({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useAdminLinkRequests(leagueId);
  const approve = useApproveLinkRequest(leagueId);
  const reject = useRejectLinkRequest(leagueId);

  return (
    <Card>
      <PanelTitle title="Player claims" description="Members claiming an existing player record. One claim per player." />
      {isPending ? (
        <LoadingRegion label="Loading claims" className="space-y-3">
          {Array.from({ length: 2 }, (_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-panel" />
          ))}
        </LoadingRegion>
      ) : isError ? (
        <ErrorState title="Claims didn't load" message={error.message} onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <EmptyState className="py-12" icon={<Link2 />} title="No claims" body="Members can claim their player record from the Players screen." />
      ) : (
        <ul className="divide-y divide-line">
          {data.map((request) => (
            <li key={request.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold">{request.playerName}</p>
                  <p className="text-[0.8125rem] text-muted">
                    Claimed by {request.requesterName ?? "a member"} · {formatDay(request.createdAt)}
                  </p>
                </div>
                <Badge tone={statusTone(request.status)}>{REQUEST_STATUS_LABEL[request.status]}</Badge>
              </div>
              {request.status === "PENDING" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    loading={approve.isPending && approve.variables === request.id}
                    onClick={() => approve.mutate(request.id)}
                  >
                    <Check aria-hidden className="size-4" />
                    Approve claim
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={reject.isPending && reject.variables === request.id}
                    onClick={() => reject.mutate(request.id)}
                  >
                    <X aria-hidden className="size-4" />
                    Reject
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
