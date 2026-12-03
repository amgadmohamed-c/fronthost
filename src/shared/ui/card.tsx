import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn("panel relative p-5 sm:p-6", className)} {...props} />;
}

export function CardHeader({
  eyebrow,
  title,
  action,
  className,
  as: Heading = "h2",
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  action?: ReactNode;
  className?: string;
  as?: "h2" | "h3";
}) {
  return (
    <header className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[0.75rem] font-medium tracking-[0.08em] text-muted uppercase">{eyebrow}</p>
        )}
        <Heading className="text-lg font-semibold sm:text-xl">{title}</Heading>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

/** Small label/value pair for summary strips. Values use tabular numerals. */
export function Stat({ label, value, hint, className }: { label: string; value: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[0.75rem] font-medium tracking-[0.06em] text-muted uppercase">{label}</dt>
      <dd className="mt-1 font-display text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
      {hint && <dd className="mt-0.5 text-[0.8125rem] text-muted">{hint}</dd>}
    </div>
  );
}
