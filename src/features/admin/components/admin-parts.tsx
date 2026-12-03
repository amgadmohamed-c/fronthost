"use client";

import type { ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/shared/lib/cn";
import { Button, Sheet, fieldStyles } from "@/shared/ui";

/** ISO instant -> value for an <input type="datetime-local"> in the viewer's zone. */
export function toLocalInput(iso?: string | null) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> -> ISO instant ("" when the field is empty). */
export const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : "");

export const formatDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** A labelled control. Use for selects, textareas and the rare input the TextField can't express. */
export function FormField({ label, hint, htmlFor, children, className }: { label: string; hint?: ReactNode; htmlFor?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-fg">
        {label}
      </label>
      {children}
      {hint && <p className="text-[0.8125rem] text-muted">{hint}</p>}
    </div>
  );
}

export function SelectField({
  label,
  hint,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: ReactNode }) {
  return (
    <FormField label={label} hint={hint} htmlFor={props.id}>
      <select className={cn(fieldStyles, "appearance-none bg-surface pr-9", className)} {...props}>
        {children}
      </select>
    </FormField>
  );
}

export function TextAreaField({
  label,
  hint,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: ReactNode }) {
  return (
    <FormField label={label} hint={hint} htmlFor={props.id}>
      <textarea rows={3} className={cn(fieldStyles, "h-auto resize-y py-3", className)} {...props} />
    </FormField>
  );
}

/** Destructive confirmation in the shared sheet, so nothing irreversible happens on a single tap. */
export function ConfirmSheet({
  open,
  onClose,
  title,
  body,
  confirmLabel,
  loading,
  onConfirm,
  tone = "danger",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  loading?: boolean;
  onConfirm: () => void;
  tone?: "danger" | "primary";
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="space-y-5 pb-2">
        <div className="text-sm text-muted">{body}</div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Keep it
          </Button>
          <Button variant={tone} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

/** The one place admin statuses map onto badge tones (text always says the status). */
export const STATUS_TONE = {
  PENDING: "amber",
  APPROVED: "success",
  REJECTED: "danger",
  UPCOMING: "neutral",
  OPEN: "accent",
  LOCKED: "amber",
  FINALIZED: "success",
  SCHEDULED: "neutral",
  LINEUP_FINALIZED: "amber",
  IN_PROGRESS: "accent",
  COMPLETED: "success",
  SCORED: "success",
  CANCELLED: "danger",
  DRAFT: "neutral",
  PUBLISHED: "success",
  CLOSED: "neutral",
  PREVIEW: "amber",
  SUPERSEDED: "neutral",
  OWNER: "accent",
  ADMIN: "accent",
  MEMBER: "neutral",
  ELIGIBLE: "success",
  INELIGIBLE: "amber",
  ARCHIVED: "neutral",
} as const;

export const statusTone = (status: string) => (STATUS_TONE as Record<string, "neutral" | "accent" | "amber" | "danger" | "success">)[status] ?? "neutral";

/** Enum -> display copy: "LINEUP_FINALIZED" -> "Lineup finalized". */
export const humanise = (value: string) => {
  const words = value.replaceAll("_", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** Small heading used inside panels. */
export function PanelTitle({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
