import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0 animate-rise">
        {eyebrow && <div className="mb-2 text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">{eyebrow}</div>}
        <h1 className="text-[1.75rem] font-bold tracking-[-0.03em] sm:text-[2.25rem]">{title}</h1>
        {description && <p className="mt-2 max-w-[60ch] text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
