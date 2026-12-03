import type { ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export type Tone = "neutral" | "accent" | "amber" | "danger" | "success";

const tones: Record<Tone, string> = {
  neutral: "bg-surface-hover text-muted border-transparent",
  accent: "bg-accent-soft text-primary border-transparent",
  amber: "bg-amber/10 text-amber-ink border-transparent",
  danger: "bg-danger/[0.08] text-danger border-transparent",
  success: "bg-success/10 text-success-ink border-transparent",
};

/** Status chip: always pair tone with a text label (and ideally an icon) — never color alone. */
export function Badge({ tone = "neutral", icon, children, className }: { tone?: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-[0.75rem] font-semibold whitespace-nowrap [&_svg]:size-3.5",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
