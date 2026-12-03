"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

/**
 * Native <dialog>-based sheet: focus trap, Escape and inert background for free.
 * side="bottom" on mobile-style menus; side="right" becomes a bottom sheet below sm.
 */
export function Sheet({
  open,
  onClose,
  title,
  description,
  side = "bottom",
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  side?: "bottom" | "right";
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        "fixed m-0 max-h-none max-w-none border-line bg-elevated p-0 text-fg backdrop:backdrop-blur-[2px]",
        "open:animate-rise",
        side === "bottom" && "inset-x-0 top-auto bottom-0 max-h-[85dvh] w-full rounded-t-[24px] border-t",
        side === "right" &&
          "inset-x-0 top-auto bottom-0 max-h-[90dvh] w-full rounded-t-[24px] border-t sm:inset-y-0 sm:right-0 sm:left-auto sm:h-dvh sm:max-h-none sm:w-[440px] sm:rounded-none sm:rounded-l-[24px] sm:border-t-0 sm:border-l",
        className,
      )}
    >
      {/* Content only mounts while open so focus lands inside */}
      {open && (
        <div className="flex max-h-[inherit] flex-col sm:h-full">
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line sm:hidden" aria-hidden />
          <header className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
            <div>
              <h2 className="text-lg font-semibold">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-1.5 flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-fg"
            >
              <X className="size-5" aria-hidden />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
        </div>
      )}
    </dialog>
  );
}
