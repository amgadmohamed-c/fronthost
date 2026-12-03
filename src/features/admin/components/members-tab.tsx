"use client";

import { ShieldCheck, UserMinus, Users } from "lucide-react";
import { useState } from "react";
import { displayName, initials } from "@/shared/lib/format";
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, LoadingRegion, Skeleton, Table, Td, Th, Tr } from "@/shared/ui";
import type { AdminMember } from "../domain/types";
import { useAdminMembers, useRemoveMember, useSetMemberRole } from "../hooks/use-admin";
import { ConfirmSheet, PanelTitle, formatDay } from "./admin-parts";

export function MembersTab({ leagueId }: { leagueId: string }) {
  const { data, isPending, isError, error, refetch } = useAdminMembers(leagueId);
  const setRole = useSetMemberRole(leagueId);
  const remove = useRemoveMember(leagueId);
  const [pendingRemove, setPendingRemove] = useState<AdminMember | null>(null);

  if (isPending)
    return (
      <LoadingRegion label="Loading members" className="space-y-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-panel" />
        ))}
      </LoadingRegion>
    );
  if (isError) return <ErrorState title="Members didn't load" message={error.message} onRetry={() => refetch()} />;
  if (data.length === 0)
    return <EmptyState className="py-16" icon={<Users />} title="No members yet" body="Share the invite code and the first applications will land here." />;

  return (
    <>
      <Card className="overflow-hidden p-0">
        <div className="p-5 pb-0 sm:p-6 sm:pb-0">
          <PanelTitle title={`${data.length} in the league`} description="Admins can run the console. Members play." />
        </div>
        <Table caption="League members and roles">
          <thead>
            <tr>
              <Th>Member</Th>
              <Th>Role</Th>
              <Th className="hidden sm:table-cell">Joined</Th>
              <Th className="text-right">Manage</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((member) => {
              const name = member.displayName ?? "No profile yet";
              const owner = member.role === "OWNER";
              return (
                <Tr key={member.userId}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar initials={member.displayName ? initials(member.displayName) : "··"} className="size-9" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{member.displayName ? displayName(member.displayName) : name}</p>
                        <p className="truncate text-[0.75rem] text-subtle">
                          {owner ? "League owner" : "Player account"}
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    {owner ? (
                      <Badge tone="accent" icon={<ShieldCheck aria-hidden />}>
                        Owner
                      </Badge>
                    ) : (
                      <select
                        aria-label={`Role for ${name}`}
                        value={member.role}
                        disabled={setRole.isPending}
                        onChange={(e) => setRole.mutate({ userId: member.userId, role: e.target.value as AdminMember["role"] })}
                        className="h-9 rounded-control border border-line bg-surface px-2.5 text-sm font-medium"
                      >
                        <option value="MEMBER">Member</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                    )}
                  </Td>
                  <Td className="hidden text-muted sm:table-cell">{formatDay(member.joinedAt)}</Td>
                  <Td className="text-right">
                    {owner ? (
                      <span className="text-[0.75rem] text-subtle">Protected</span>
                    ) : (
                      <Button variant="ghost" size="sm" className="text-danger hover:bg-danger/[0.06] hover:text-danger" onClick={() => setPendingRemove(member)}>
                        <UserMinus aria-hidden className="size-4" />
                        Remove
                      </Button>
                    )}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
      </Card>

      <ConfirmSheet
        open={pendingRemove !== null}
        onClose={() => setPendingRemove(null)}
        title="Remove this member?"
        body={
          <>
            <span className="font-semibold text-fg">{pendingRemove?.displayName ?? "This member"}</span> loses access to the league and its picks. Their team
            stays in the table. You can&rsquo;t undo this from the console.
          </>
        }
        confirmLabel="Remove member"
        loading={remove.isPending}
        onConfirm={() => {
          if (!pendingRemove) return;
          remove.mutate(pendingRemove.userId, { onSuccess: () => setPendingRemove(null) });
        }}
      />
    </>
  );
}
