import { ArrowDownRight, ArrowUpRight, Ban, CircleAlert, Minus, ShieldAlert, Archive } from "lucide-react";
import { formatSigned } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui";
import type { PlayerStatus, Position } from "../domain/types";

/** Price movement: arrow + signed text + sr label. Never colour alone. */
export function PriceChange({ value, className }: { value: number; className?: string }) {
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : Minus;
  const label = value > 0 ? `Price up ${value.toFixed(2)}m` : value < 0 ? `Price down ${Math.abs(value).toFixed(2)}m` : "Price unchanged";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[0.8125rem] font-semibold tabular-nums",
        value > 0 ? "text-primary" : value < 0 ? "text-danger" : "text-muted",
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      <span aria-hidden>{value === 0 ? "0.00" : formatSigned(value, 2)}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function PositionTag({ position, className }: { position: Position; className?: string }) {
  return (
    <span className={cn("inline-flex h-5 w-9 shrink-0 items-center justify-center rounded-md bg-surface-hover text-[0.6875rem] font-bold tracking-wide text-muted", className)}>
      {position}
    </span>
  );
}

const statusMeta: Record<Exclude<PlayerStatus, "AVAILABLE">, { tone: "amber" | "danger" | "neutral"; label: string; Icon: typeof Ban }> = {
  DOUBTFUL: { tone: "amber", label: "Doubtful", Icon: CircleAlert },
  INJURED: { tone: "danger", label: "Injured", Icon: ShieldAlert },
  SUSPENDED: { tone: "danger", label: "Suspended", Icon: Ban },
  INELIGIBLE: { tone: "amber", label: "Ineligible", Icon: ShieldAlert },
  ARCHIVED: { tone: "neutral", label: "Archived", Icon: Archive },
};

export function PlayerStatusBadge({ status }: { status: PlayerStatus }) {
  if (status === "AVAILABLE") return null;
  const { tone, label, Icon } = statusMeta[status];
  return (
    <Badge tone={tone} icon={<Icon aria-hidden />}>
      {label}
    </Badge>
  );
}
