"use client";

import { cn } from "@/shared/lib/cn";
import { formatPrice } from "@/shared/lib/format";
import { Badge, Table, Td, Th, Tr } from "@/shared/ui";
import type { MyTeam } from "../domain/types";

const ppg = (v: number | null | undefined) => (v === null || v === undefined ? "—" : v.toFixed(2));

/** Accessible list alternative to the pitch. Same selection model. Starters first, then the bench. */
export function SquadList({ team, selectedSlotId, onSelect }: { team: MyTeam; selectedSlotId: string | null; onSelect: (slotId: string) => void }) {
  return (
    <div className="panel overflow-hidden">
      <Table caption={`Squad: ${team.rules.starters} starters and ${team.rules.subs} substitute`}>
        <thead>
          <tr>
            <Th className="w-14">Pos</Th>
            <Th>Player</Th>
            <Th className="text-right">Price</Th>
            <Th className="hidden text-right sm:table-cell">Games</Th>
            <Th className="text-right">
              <abbr title="Points per game" className="no-underline">Pts/G</abbr>
            </Th>
          </tr>
        </thead>
        <tbody>
          {team.slots.map((slot) => {
            const p = slot.player;
            const selected = selectedSlotId === slot.id;
            const sub = slot.role === "SUB";
            return (
              <Tr key={slot.id} className={cn(selected && "bg-accent-soft", sub && "border-t-2 border-line")}>
                <Td className="text-[0.75rem] font-bold text-muted">{sub ? "SUB" : slot.position}</Td>
                <Td>
                  <button type="button" aria-pressed={selected} onClick={() => onSelect(slot.id)} className="flex min-h-10 items-center gap-2 rounded-md text-left font-semibold hover:text-primary">
                    {p ? p.name : <span className="font-normal text-muted italic">Empty slot</span>}
                    {p && p.id === team.captainId && <Badge tone="accent">C</Badge>}
                    {p && sub && <span className="text-[0.75rem] font-medium text-muted">{p.position} · bench</span>}
                  </button>
                </Td>
                <Td className="text-right tabular-nums">{p ? formatPrice(p.price) : "—"}</Td>
                <Td className="hidden text-right tabular-nums sm:table-cell">{p?.games ?? "—"}</Td>
                <Td className="text-right font-semibold tabular-nums">{ppg(p?.pointsPerGame)}</Td>
              </Tr>
            );
          })}
        </tbody>
      </Table>
    </div>
  );
}
