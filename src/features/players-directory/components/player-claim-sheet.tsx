"use client";

import { Info, UserRoundPlus } from "lucide-react";
import { initialsOf } from "@/shared/api";
import { PositionTag } from "@/features/players";
import { formatPrice } from "@/shared/lib/format";
import { Avatar, Button, Sheet } from "@/shared/ui";
import type { DirectoryPlayer } from "../domain/types";
import { useRequestLink } from "../hooks/use-directory";

/** Confirms a claim ("this is me") before asking the admin to link the player record. */
export function PlayerClaimSheet({ leagueId, player, onClose }: { leagueId: string; player: DirectoryPlayer | null; onClose: () => void }) {
  const claim = useRequestLink(leagueId);

  return (
    <Sheet
      open={!!player}
      onClose={onClose}
      side="right"
      title={player?.name ?? "Claim player"}
      description={player ? "Claim this player record" : undefined}
    >
      {player && (
        <div className="space-y-5 pt-1">
          <div className="flex items-center gap-3">
            <Avatar initials={initialsOf(player.name)} className="size-12 text-sm" />
            <div className="flex flex-wrap items-center gap-2">
              <PositionTag position={player.position} />
              <span className="text-sm text-muted tabular-nums">
                Rating {player.rating.toFixed(1)} · {formatPrice(player.price)}
              </span>
            </div>
          </div>

          <p className="text-sm text-pretty text-muted">
            If <strong className="text-fg">{player.name}</strong> is you, ask an admin to link this player record to your account. You&rsquo;ll then show
            as claimed on the roster.
          </p>

          <p className="flex items-start gap-2 rounded-control bg-bg p-3 text-[0.8125rem] text-muted">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
            Claiming doesn&rsquo;t change your fantasy squad — it only tells the league who&rsquo;s who.
          </p>

          <Button
            className="w-full"
            size="lg"
            loading={claim.isPending}
            onClick={() => claim.mutate(player.id, { onSuccess: onClose })}
          >
            <UserRoundPlus aria-hidden className="size-4" />
            Ask to claim
          </Button>
        </div>
      )}
    </Sheet>
  );
}
