import { CalendarClock, CircleCheck, Lock, Unlock } from "lucide-react";
import { Badge, type Tone } from "@/shared/ui";
import type { GameweekStatus } from "../domain/types";

const meta: Record<GameweekStatus, { tone: Tone; label: string; Icon: typeof Lock }> = {
  UPCOMING: { tone: "neutral", label: "Upcoming", Icon: CalendarClock },
  OPEN: { tone: "accent", label: "Open", Icon: Unlock },
  LOCKED: { tone: "amber", label: "Locked", Icon: Lock },
  FINALIZED: { tone: "success", label: "Finalized", Icon: CircleCheck },
};

export function GameweekStatusBadge({ status, number }: { status: GameweekStatus; number?: number }) {
  const { tone, label, Icon } = meta[status];
  return (
    <Badge tone={tone} icon={<Icon aria-hidden />}>
      {number !== undefined && <span className="tabular-nums">GW{number} ·</span>} {label}
    </Badge>
  );
}
