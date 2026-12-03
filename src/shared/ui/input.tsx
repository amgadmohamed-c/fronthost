"use client";

import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  hint?: ReactNode;
  error?: string;
  leadingIcon?: ReactNode;
  hideLabel?: boolean;
  /** Fires when the password show/hide toggle flips (e.g. to drive a mascot). */
  onRevealChange?: (revealed: boolean) => void;
}

export const fieldStyles =
  "h-12 w-full rounded-control border border-line bg-surface px-3.5 text-fg placeholder:text-subtle " +
  "transition-[border-color,box-shadow,background-color] duration-(--dur-quick) ease-out-expo " +
  "hover:border-line-strong focus:border-primary focus:bg-elevated focus:shadow-[0_0_0_3px_rgb(31_122_77/0.14)] focus:outline-none " +
  "aria-invalid:border-danger aria-invalid:focus:shadow-[0_0_0_3px_rgb(200_66_59/0.14)]";

export function TextField({ label, hint, error, leadingIcon, hideLabel, onRevealChange, type = "text", className, id, ...props }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const [reveal, setReveal] = useState(false);
  const isPassword = type === "password";

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={inputId} className={cn("text-sm font-medium text-fg", hideLabel && "sr-only")}>
        {label}
      </label>
      <div className="relative">
        {leadingIcon && (
          <span aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle [&_svg]:size-4">
            {leadingIcon}
          </span>
        )}
        <input
          id={inputId}
          type={isPassword && reveal ? "text" : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={cn(hint && hintId, error && errorId) || undefined}
          className={cn(fieldStyles, leadingIcon && "pl-10", isPassword && "pr-12")}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => {
              const next = !reveal;
              setReveal(next);
              onRevealChange?.(next);
            }}
            aria-label={reveal ? "Hide password" : "Show password"}
            aria-pressed={reveal}
            className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-fg"
          >
            {reveal ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        )}
      </div>
      {hint && !error && (
        <div id={hintId} className="text-[0.8125rem] text-muted">
          {hint}
        </div>
      )}
      {error && (
        <p id={errorId} role="alert" className="flex items-center gap-1.5 text-[0.8125rem] font-medium text-danger">
          <AlertCircle aria-hidden className="size-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
