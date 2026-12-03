"use client";

import { Check, Copy, KeyRound, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLogout } from "@/features/auth";
import { useLeague } from "@/features/leagues";
import { Button, Card, CardHeader, ErrorState, LoadingRegion, PageHeader, Skeleton, TextField } from "@/shared/ui";
import type { Profile } from "../domain/types";
import { useChangePassword, useProfile, useRotateInviteCode, useUpdateProfile } from "../hooks/use-settings";

export function SettingsView({ leagueId }: { leagueId: string }) {
  const profile = useProfile();

  return (
    <>
      <PageHeader
        eyebrow="Settings"
        title="Your account, your league."
        description="Update how you show up in the league, change your password, and manage the invite code."
      />
      {profile.isPending ? (
        <LoadingRegion label="Loading settings" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 w-full rounded-panel" />
          <Skeleton className="h-56 w-full rounded-panel" />
        </LoadingRegion>
      ) : profile.isError ? (
        <ErrorState title="Settings didn't load" message={profile.error.message} onRetry={() => profile.refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
          <ProfileForm profile={profile.data} />
          <div className="space-y-6">
            <PasswordForm />
            <LeagueCard leagueId={leagueId} />
            <SessionCard />
          </div>
        </div>
      )}
    </>
  );
}

function ProfileForm({ profile }: { profile: Profile }) {
  const update = useUpdateProfile();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    update.mutate({ displayName, username: username || null, bio: bio || null });
  };

  return (
    <Card>
      <CardHeader eyebrow="Profile" title="How the league sees you" />
      <form onSubmit={submit} className="space-y-4">
        <TextField label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required minLength={2} maxLength={50} autoComplete="nickname" />
        <TextField label="Username" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={50} placeholder="Optional handle" autoComplete="username" />
        <TextField label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={300} placeholder="A line of trash talk" />
        <Button type="submit" loading={update.isPending}>
          Save profile
        </Button>
      </form>
    </Card>
  );
}

function PasswordForm() {
  const change = useChangePassword();
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    change.mutate(
      { currentPassword, newPassword },
      { onSuccess: () => { setCurrent(""); setNew(""); } },
    );
  };

  return (
    <Card>
      <CardHeader eyebrow="Security" title="Change password" />
      <form onSubmit={submit} className="space-y-4">
        <TextField label="Current password" type="password" value={currentPassword} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" />
        <TextField label="New password" type="password" value={newPassword} onChange={(e) => setNew(e.target.value)} required minLength={8} autoComplete="new-password" hint="At least 8 characters." />
        <Button type="submit" variant="secondary" loading={change.isPending}>
          <KeyRound aria-hidden className="size-4" />
          Change password
        </Button>
      </form>
    </Card>
  );
}

function LeagueCard({ leagueId }: { leagueId: string }) {
  const { data: league, isPending } = useLeague(leagueId);
  const rotate = useRotateInviteCode(leagueId);
  const [copied, setCopied] = useState(false);

  if (isPending) return <Skeleton className="h-40 w-full rounded-panel" />;
  if (!league || (league.role !== "OWNER" && league.role !== "ADMIN")) return null;

  const code = rotate.data ?? league.inviteCode;

  const copy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the code is visible anyway */
    }
  };

  return (
    <Card>
      <CardHeader eyebrow="Invite" title="Grow the league" action={<ShieldCheck aria-hidden className="size-4 text-primary" />} />
      <p className="text-sm text-muted">Share this code with mates. Rotating it instantly invalidates the old one.</p>
      <div className="mt-3 flex items-center gap-2">
        <code className="flex-1 truncate rounded-control border border-line bg-surface-hover px-3.5 py-2.5 font-mono text-sm tracking-[0.12em]">{code ?? "—"}</code>
        <Button variant="secondary" size="icon" aria-label="Copy invite code" onClick={copy} disabled={!code}>
          {copied ? <Check aria-hidden className="size-4 text-primary" /> : <Copy aria-hidden className="size-4" />}
        </Button>
      </div>
      <Button variant="ghost" size="sm" className="mt-3" loading={rotate.isPending} onClick={() => rotate.mutate()}>
        <RefreshCw aria-hidden className="size-4" />
        Generate a new code
      </Button>
    </Card>
  );
}

function SessionCard() {
  const logout = useLogout();
  const router = useRouter();
  return (
    <Card>
      <CardHeader eyebrow="Session" title="Signed in on this device" />
      <p className="text-sm text-muted">Signing out ends this session. Other devices stay signed in unless you change your password.</p>
      <Button variant="danger" className="mt-4" loading={logout.isPending} onClick={() => logout.mutate(undefined, { onSuccess: () => router.push("/login") })}>
        <LogOut aria-hidden className="size-4" />
        Sign out
      </Button>
    </Card>
  );
}
