import { RotateCcw, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Button } from "./button";

/** Empty state: on-concept pitch geometry + one clear action. */
export function EmptyState({
  title,
  body,
  action,
  icon,
  className,
}: {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative isolate flex flex-col items-center overflow-hidden rounded-panel border border-dashed border-line px-6 py-10 text-center", className)}>
      <svg aria-hidden viewBox="0 0 200 100" className="absolute inset-x-0 top-0 -z-10 h-full w-full text-pitch-line" preserveAspectRatio="xMidYMin meet">
        <g fill="none" stroke="currentColor" strokeWidth="0.6">
          <circle cx="100" cy="0" r="38" />
          <line x1="0" y1="0" x2="200" y2="0" />
          <circle cx="100" cy="0" r="2" fill="currentColor" />
        </g>
      </svg>
      {icon && (
        <div className="mb-4 flex size-12 items-center justify-center rounded-full border border-line bg-accent-soft text-primary [&_svg]:size-5">{icon}</div>
      )}
      <h3 className="text-lg font-semibold">{title}</h3>
      {body && <p className="mt-1.5 max-w-sm text-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "We couldn't load this",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("flex flex-col items-start gap-3 rounded-panel border border-danger/30 bg-danger/[0.06] p-5", className)}>
      <div className="flex items-center gap-2 font-semibold text-danger">
        <TriangleAlert aria-hidden className="size-4.5" />
        {title}
      </div>
      {message && <p className="text-sm text-muted">{message}</p>}
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RotateCcw aria-hidden className="size-4" />
          Try again
        </Button>
      )}
    </div>
  );
}
