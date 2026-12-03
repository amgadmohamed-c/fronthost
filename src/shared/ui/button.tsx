import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/shared/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "inverse" | "inverse-outline";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-ink hover:bg-primary-pressed active:bg-primary-pressed",
  secondary: "bg-elevated text-fg border border-line hover:bg-surface-hover hover:border-line-strong",
  ghost: "text-muted hover:text-fg hover:bg-surface-hover",
  /** On the night (stadium) surface only. */
  inverse: "bg-white text-night hover:bg-accent-soft active:bg-accent-soft",
  "inverse-outline": "border border-white/25 text-white hover:bg-white/10 hover:border-white/40",
  danger: "bg-danger/[0.06] text-danger border border-danger/30 hover:bg-danger/10",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-11 px-4 text-[0.9375rem] gap-2",
  lg: "h-13 px-6 text-base gap-2.5",
  icon: "size-11 justify-center",
};

/** Use for <Link> styled as a button. */
export function buttonStyles({ variant = "primary", size = "md", className }: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    "inline-flex shrink-0 select-none items-center justify-center rounded-control font-semibold whitespace-nowrap",
    "transition-[background-color,border-color,color,transform] duration-(--dur-instant) ease-out-expo active:scale-[0.97]",
    "disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45",
    variants[variant],
    sizes[size],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

export function Button({ variant, size, loading, className, children, disabled, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <Loader2 aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  );
}
