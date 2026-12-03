"use client";

import { Plus, Ticket } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Card, TextField } from "@/shared/ui";
import { useCreateLeague, useJoinLeague } from "../hooks/use-leagues";

/** Matches the server's code shape (spec: up to 32 chars, opaque; the register form shows `HSL-4K2P`). */
const CODE = /^[A-Za-z0-9-]{4,32}$/;
const NAME_MIN = 3;
const NAME_MAX = 60;

/**
 * The two ways in: paste an invite code, or start your own league (you become OWNER and get a code
 * to share). Both hand the new league straight to the router; the switcher list refetches behind.
 */
export function LeagueOnboarding({ className }: { className?: string }) {
  const router = useRouter();
  const join = useJoinLeague();
  const create = useCreateLeague();
  const [joinError, setJoinError] = useState<string>();
  const [createError, setCreateError] = useState<string>();

  const onJoin = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get("code") ?? "").trim();
    if (!CODE.test(code)) return setJoinError("That doesn't look like an invite code (they look like HSL-4K2P).");
    setJoinError(undefined);
    join.mutate(code, {
      onSuccess: (league) => router.replace(`/leagues/${league.id}`),
      onError: (err) => setJoinError(err instanceof Error && err.message ? err.message : "We couldn't join that league."),
    });
  };

  const onCreate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    if (name.length < NAME_MIN) return setCreateError(`League names need at least ${NAME_MIN} characters.`);
    if (name.length > NAME_MAX) return setCreateError(`Keep the name under ${NAME_MAX + 1} characters.`);
    setCreateError(undefined);
    create.mutate(
      { name, description: description || undefined },
      {
        onSuccess: (league) => router.replace(`/leagues/${league.id}`),
        onError: (err) => setCreateError(err instanceof Error && err.message ? err.message : "We couldn't create the league."),
      },
    );
  };

  return (
    <div className={className}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">Already invited?</p>
          <h2 className="mt-1 text-xl font-semibold">Join with an invite code</h2>
          <p className="mt-1.5 text-sm text-muted">Your league&apos;s admin can share the code (or rotate it from the league screen).</p>
          <form onSubmit={onJoin} noValidate className="mt-5 space-y-4">
            <TextField
              name="code"
              label="Invite code"
              placeholder="HSL-4K2P"
              leadingIcon={<Ticket />}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              maxLength={32}
              error={joinError}
            />
            <Button type="submit" className="w-full" loading={join.isPending}>
              {join.isPending ? "Joining…" : "Join league"}
            </Button>
          </form>
        </Card>

        <Card>
          <p className="text-[0.75rem] font-semibold tracking-[0.1em] text-muted uppercase">Nothing to join?</p>
          <h2 className="mt-1 text-xl font-semibold">Create my league</h2>
          <p className="mt-1.5 text-sm text-muted">You&apos;ll be the owner, with an invite code to bring your crew in.</p>
          <form onSubmit={onCreate} noValidate className="mt-5 space-y-4">
            <TextField
              name="name"
              label="League name"
              placeholder="e.g. Friday Night Five"
              leadingIcon={<Plus />}
              autoComplete="off"
              maxLength={NAME_MAX}
              error={createError}
            />
            <TextField name="description" label="Description" placeholder="Optional — one line about your league" autoComplete="off" maxLength={500} />
            <Button type="submit" className="w-full" loading={create.isPending}>
              {create.isPending ? "Creating…" : "Create my league"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
