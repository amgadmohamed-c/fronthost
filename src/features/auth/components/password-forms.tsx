"use client";

import { CheckCircle2, KeyRound, MailCheck, ShieldCheck, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useSession } from "@/shared/api/session-hooks";
import { Button, TextField } from "@/shared/ui";
import { useForgotPassword, useResendVerification, useResetPassword, useVerifyEmail } from "../hooks/use-auth";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function FormError({ children }: { children: string }) {
  return (
    <p role="alert" className="rounded-control bg-danger/[0.07] px-3.5 py-3 text-sm font-medium text-danger">
      {children}
    </p>
  );
}

function Done({ icon, title, body, children }: { icon: ReactNode; title: string; body: string; children?: ReactNode }) {
  return (
    <div className="text-center">
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full border border-line bg-accent-soft text-primary [&_svg]:size-6">{icon}</div>
      <h1 className="text-[1.5rem] font-bold tracking-[-0.03em] sm:text-[1.75rem]">{title}</h1>
      <p className="mt-2 text-sm text-muted">{body}</p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

export function ForgotPasswordForm() {
  const forgot = useForgotPassword();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL.test(email)) {
      setError("Enter the email you signed up with.");
      return;
    }
    setError(undefined);
    forgot.mutate(email, { onSuccess: () => setSent(true) });
  };

  if (sent)
    return (
      <Done icon={<MailCheck />} title="Check your inbox" body={`If ${email} is on the league sheet, a reset link is on its way. The link expires in an hour.`}>
        <div className="space-y-3">
          <Button variant="secondary" className="w-full" onClick={() => setSent(false)}>
            Use another email
          </Button>
          <Link href="/login" className="block text-sm font-semibold text-primary underline-offset-4 hover:underline">
            Back to log in
          </Link>
        </div>
      </Done>
    );

  return (
    <>
      <h1 className="text-[1.75rem] font-bold tracking-[-0.03em] sm:text-[2.25rem]">Forgot the way in?</h1>
      <p className="mt-2 text-muted">Enter your email and we&rsquo;ll send a link to set a new password.</p>
      <form onSubmit={submit} noValidate className="mt-7 space-y-5">
        {error && <FormError>{error}</FormError>}
        {forgot.isError && <FormError>{(forgot.error as Error).message}</FormError>}
        <TextField
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
          required
        />
        <Button type="submit" size="lg" className="w-full" loading={forgot.isPending}>
          Send reset link
        </Button>
      </form>
      <p className="mt-7 text-sm text-muted">
        Remembered it?{" "}
        <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const reset = useResetPassword();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("Those two passwords don't match.");
    setError(undefined);
    reset.mutate({ token, newPassword: password }, { onSuccess: () => setDone(true) });
  };

  if (!token)
    return (
      <Done icon={<TriangleAlert />} title="This link is incomplete" body="Reset links expire and can only be used once. Request a fresh one and try again.">
        <Link href="/forgot-password" className="font-semibold text-primary underline-offset-4 hover:underline">
          Request a new link
        </Link>
      </Done>
    );

  if (done)
    return (
      <Done icon={<CheckCircle2 />} title="Password changed" body="Every other device has been signed out. Log in with your new password.">
        <Link href="/login" className="inline-flex h-11 items-center justify-center rounded-control bg-primary px-5 font-semibold text-primary-ink">
          Log in
        </Link>
      </Done>
    );

  return (
    <>
      <h1 className="text-[1.75rem] font-bold tracking-[-0.03em] sm:text-[2.25rem]">Set a new password</h1>
      <p className="mt-2 text-muted">Pick something strong. This signs you out everywhere else.</p>
      <form onSubmit={submit} noValidate className="mt-7 space-y-5">
        {(error || reset.isError) && <FormError>{error ?? (reset.error as Error).message}</FormError>}
        <TextField
          name="password"
          type="password"
          label="New password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint="At least 8 characters."
          required
        />
        <TextField
          name="confirm"
          type="password"
          label="Confirm new password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={confirm && password !== confirm ? "Those two passwords don't match." : undefined}
          required
        />
        <Button type="submit" size="lg" className="w-full" loading={reset.isPending}>
          <KeyRound aria-hidden className="size-4" />
          Change password
        </Button>
      </form>
      <p className="mt-7 text-sm text-muted">
        Need a new link?{" "}
        <Link href="/forgot-password" className="font-semibold text-primary underline-offset-4 hover:underline">
          Request another
        </Link>
      </p>
    </>
  );
}

export function VerifyEmailView({ token }: { token: string }) {
  const verify = useVerifyEmail();
  const resend = useResendVerification();
  const session = useSession();
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    verify.mutate(token);
  }, [token, verify]);

  if (!token)
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full border border-line bg-accent-soft text-primary">
          <MailCheck aria-hidden className="size-6" />
        </div>
        <h1 className="text-[1.5rem] font-bold tracking-[-0.03em] sm:text-[1.75rem]">Verify your email</h1>
        <p className="mt-2 text-sm text-muted">
          {session ? `We sent a link to ${session.user.email}. Open it on this device to finish setting up.` : "Open the verification link from your inbox. Sign in first if you need a fresh one."}
        </p>
        <div className="mt-6 space-y-3">
          {session && (
            <Button variant="secondary" className="w-full" loading={resend.isPending} onClick={() => resend.mutate()}>
              Resend the email
            </Button>
          )}
          <Link href="/login" className="block text-sm font-semibold text-primary underline-offset-4 hover:underline">
            Back to log in
          </Link>
        </div>
        {resend.isSuccess && <p className="mt-4 text-sm text-success-ink">A fresh link is on its way.</p>}
      </div>
    );

  if (verify.isError)
    return (
      <Done icon={<TriangleAlert />} title="That link didn't work" body={verify.error.message}>
        <div className="space-y-3">
          {session && (
            <Button variant="secondary" className="w-full" loading={resend.isPending} onClick={() => resend.mutate()}>
              Send a new link
            </Button>
          )}
          <Link href="/login" className="block text-sm font-semibold text-primary underline-offset-4 hover:underline">
            Back to log in
          </Link>
        </div>
      </Done>
    );

  if (verify.isSuccess)
    return (
      <Done icon={<ShieldCheck />} title="Email verified" body="You're all set. Head to your league and pick your five.">
        <Link href="/leagues" className="inline-flex h-11 items-center justify-center rounded-control bg-primary px-5 font-semibold text-primary-ink">
          Go to my league
        </Link>
      </Done>
    );

  return (
    <div className="text-center" aria-live="polite">
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full border border-line bg-surface-hover text-muted">
        <MailCheck aria-hidden className="size-6" />
      </div>
      <h1 className="text-[1.5rem] font-bold tracking-[-0.03em] sm:text-[1.75rem]">Verifying your email…</h1>
      <p className="mt-2 text-sm text-muted">Hold on while we check that link.</p>
    </div>
  );
}
